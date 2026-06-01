/**
 * CooMeng Low-Code Platform - 联动引擎 Hook
 * 处理字段间的联动逻辑
 */
import { ref, reactive, type Ref } from 'vue'
import { requestClient } from '#/api/request'

// 联动规则类型
export interface LinkageRule {
  id: string
  name?: string
  trigger: string | string[]  // 触发字段
  condition?: string          // 条件表达式
  actions: LinkageAction[]    // 联动动作
  enabled?: boolean           // 是否启用
}

// 联动动作类型
export interface LinkageAction {
  type: 'show' | 'hide' | 'enable' | 'disable' | 'setValue' | 'setOptions' | 'setRequired' | 'validate' | 'api'
  target: string              // 目标字段
  value?: any                 // 值(用于setValue)
  expression?: string         // 表达式(用于动态计算)
  options?: any[]             // 选项(用于setOptions)
  apiConfig?: {               // API配置(用于api类型)
    url: string
    method?: string
    params?: Record<string, any>
    resultField?: string
  }
}

// 字段状态
export interface FieldState {
  visible: boolean
  disabled: boolean
  required: boolean
  options?: any[]
}

// 联动引擎配置
export interface LinkageEngineConfig {
  rules: LinkageRule[]
  formData: Ref<Record<string, any>> | Record<string, any>
  onStateChange?: (field: string, state: Partial<FieldState>) => void
  onValueChange?: (field: string, value: any) => void
  debug?: boolean
}

/**
 * 联动引擎 Hook
 */
export function useLinkage(config: LinkageEngineConfig) {
  const { rules, formData, onStateChange, onValueChange, debug = false } = config

  // 字段状态映射
  const fieldStates = reactive<Record<string, FieldState>>({})

  // 执行中的规则(防止循环)
  const executingRules = ref<Set<string>>(new Set())

  // 初始化字段状态
  function initFieldStates(fields: string[]) {
    fields.forEach(field => {
      if (!fieldStates[field]) {
        fieldStates[field] = {
          visible: true,
          disabled: false,
          required: false,
        }
      }
    })
  }

  // 获取表单数据(支持ref和普通对象)
  function getFormData(): Record<string, any> {
    return 'value' in formData ? formData.value : formData
  }

  // 处理字段变化
  function handleFieldChange(field: string, value: any) {
    if (debug) {
      console.log(`[Linkage] Field changed: ${field} =`, value)
    }

    // 查找触发此字段的规则
    const triggeredRules = rules.filter(rule => {
      if (rule.enabled === false) return false
      const triggers = Array.isArray(rule.trigger) ? rule.trigger : [rule.trigger]
      return triggers.includes(field)
    })

    // 执行规则
    triggeredRules.forEach(rule => executeRule(rule))
  }

  // 执行单条规则
  function executeRule(rule: LinkageRule) {
    // 防止循环执行
    if (executingRules.value.has(rule.id)) {
      if (debug) {
        console.warn(`[Linkage] Rule ${rule.id} is already executing, skip to prevent loop`)
      }
      return
    }

    executingRules.value.add(rule.id)

    try {
      const data = getFormData()

      // 条件判断
      if (rule.condition) {
        const conditionMet = evalExpression(rule.condition, data)
        if (debug) {
          console.log(`[Linkage] Rule ${rule.id} condition "${rule.condition}" = ${conditionMet}`)
        }
        if (!conditionMet) return
      }

      // 执行所有动作
      rule.actions.forEach(action => executeAction(action, data))

    } finally {
      executingRules.value.delete(rule.id)
    }
  }

  // 执行联动动作
  function executeAction(action: LinkageAction, data: Record<string, any>) {
    const { type, target, value, expression, options, apiConfig } = action

    if (debug) {
      console.log(`[Linkage] Execute action: ${type} on ${target}`)
    }

    switch (type) {
      case 'show':
        updateFieldState(target, { visible: true })
        break

      case 'hide':
        updateFieldState(target, { visible: false })
        break

      case 'enable':
        updateFieldState(target, { disabled: false })
        break

      case 'disable':
        updateFieldState(target, { disabled: true })
        break

      case 'setRequired':
        updateFieldState(target, { required: !!value })
        break

      case 'setValue':
        let newValue = value
        if (expression) {
          newValue = evalExpression(expression, data)
        }
        updateFieldValue(target, newValue)
        break

      case 'setOptions':
        if (options) {
          updateFieldState(target, { options })
        } else if (expression) {
          const computedOptions = evalExpression(expression, data)
          updateFieldState(target, { options: computedOptions })
        }
        break

      case 'api':
        if (apiConfig) {
          executeApiAction(target, apiConfig, data)
        }
        break

      case 'validate':
        // 触发字段校验
        break
    }
  }

  // 更新字段状态
  function updateFieldState(field: string, state: Partial<FieldState>) {
    if (!fieldStates[field]) {
      fieldStates[field] = { visible: true, disabled: false, required: false }
    }
    Object.assign(fieldStates[field], state)
    onStateChange?.(field, state)
  }

  // 更新字段值
  function updateFieldValue(field: string, value: any) {
    const data = getFormData()
    data[field] = value
    onValueChange?.(field, value)
  }

  // 执行API动作
  async function executeApiAction(
    target: string,
    apiConfig: NonNullable<LinkageAction['apiConfig']>,
    data: Record<string, any>
  ) {
    try {
      // 替换参数中的表达式
      const params: Record<string, any> = {}
      if (apiConfig.params) {
        Object.entries(apiConfig.params).forEach(([key, val]) => {
          if (typeof val === 'string' && val.startsWith('${') && val.endsWith('}')) {
            const expr = val.slice(2, -1)
            params[key] = evalExpression(expr, data)
          } else {
            params[key] = val
          }
        })
      }

      const method = (apiConfig.method || 'get').toLowerCase()
      let result: any
      if (method === 'post') {
        result = await requestClient.post(apiConfig.url, params)
      } else {
        result = await requestClient.get(apiConfig.url, { params })
      }
      const finalValue = apiConfig.resultField ? result[apiConfig.resultField] : result
      if (Array.isArray(finalValue)) {
        updateFieldState(target, { options: finalValue })
      } else {
        updateFieldValue(target, finalValue)
      }

    } catch (e) {
      console.error('[Linkage] API action failed:', e)
    }
  }

  // 表达式求值
  function evalExpression(expression: string, data: Record<string, any>): any {
    try {
      // 安全的表达式求值
      const fn = new Function('$', 'data', `with(data) { return ${expression} }`)
      return fn(data, data)
    } catch (e) {
      console.warn('[Linkage] Expression eval failed:', expression, e)
      return undefined
    }
  }

  // 批量执行所有规则(用于初始化)
  function executeAllRules() {
    rules.filter(r => r.enabled !== false).forEach(rule => executeRule(rule))
  }

  // 获取字段状态
  function getFieldState(field: string): FieldState {
    return fieldStates[field] || { visible: true, disabled: false, required: false }
  }

  // 判断字段是否可见
  function isFieldVisible(field: string): boolean {
    return fieldStates[field]?.visible !== false
  }

  // 判断字段是否禁用
  function isFieldDisabled(field: string): boolean {
    return fieldStates[field]?.disabled === true
  }

  // 判断字段是否必填
  function isFieldRequired(field: string): boolean {
    return fieldStates[field]?.required === true
  }

  // 获取字段选项
  function getFieldOptions(field: string): any[] | undefined {
    return fieldStates[field]?.options
  }

  return {
    fieldStates,
    initFieldStates,
    handleFieldChange,
    executeRule,
    executeAllRules,
    getFieldState,
    isFieldVisible,
    isFieldDisabled,
    isFieldRequired,
    getFieldOptions,
  }
}

/**
 * 联动规则构建器
 */
export class LinkageRuleBuilder {
  private rule: Partial<LinkageRule> = {
    id: `rule_${Date.now()}`,
    enabled: true,
    actions: [],
  }

  static create(id?: string): LinkageRuleBuilder {
    const builder = new LinkageRuleBuilder()
    if (id) builder.rule.id = id
    return builder
  }

  name(name: string): this {
    this.rule.name = name
    return this
  }

  trigger(field: string | string[]): this {
    this.rule.trigger = field
    return this
  }

  when(condition: string): this {
    this.rule.condition = condition
    return this
  }

  show(target: string): this {
    this.rule.actions!.push({ type: 'show', target })
    return this
  }

  hide(target: string): this {
    this.rule.actions!.push({ type: 'hide', target })
    return this
  }

  enable(target: string): this {
    this.rule.actions!.push({ type: 'enable', target })
    return this
  }

  disable(target: string): this {
    this.rule.actions!.push({ type: 'disable', target })
    return this
  }

  setValue(target: string, value: any): this {
    this.rule.actions!.push({ type: 'setValue', target, value })
    return this
  }

  setValueExpr(target: string, expression: string): this {
    this.rule.actions!.push({ type: 'setValue', target, expression })
    return this
  }

  setOptions(target: string, options: any[]): this {
    this.rule.actions!.push({ type: 'setOptions', target, options })
    return this
  }

  setRequired(target: string, required: boolean = true): this {
    this.rule.actions!.push({ type: 'setRequired', target, value: required })
    return this
  }

  build(): LinkageRule {
    if (!this.rule.trigger) {
      throw new Error('Linkage rule must have a trigger')
    }
    return this.rule as LinkageRule
  }
}

export default useLinkage
