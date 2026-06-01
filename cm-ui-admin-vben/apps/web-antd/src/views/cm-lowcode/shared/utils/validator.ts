/**
 * CooMeng Low-Code Platform - 校验规则工具
 * 提供表单校验规则生成和校验功能
 */

import type { ValidationRule, FieldSchema } from '../types/form'
import type { AsyncValidatorFn } from '../types/common'

/**
 * 预置校验规则
 */
export const PresetRules = {
  // 必填
  required: (message?: string): ValidationRule => ({
    required: true,
    message: message || '此项为必填项',
  }),

  // 邮箱
  email: (message?: string): ValidationRule => ({
    type: 'email',
    message: message || '请输入有效的邮箱地址',
  }),

  // URL
  url: (message?: string): ValidationRule => ({
    type: 'url',
    message: message || '请输入有效的URL地址',
  }),

  // 手机号
  mobile: (message?: string): ValidationRule => ({
    pattern: '^1[3-9]\\d{9}$',
    message: message || '请输入有效的手机号',
  }),

  // 身份证
  idCard: (message?: string): ValidationRule => ({
    pattern: '^[1-9]\\d{5}(18|19|20)\\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\\d|3[01])\\d{3}[\\dXx]$',
    message: message || '请输入有效的身份证号',
  }),

  // 中文
  chinese: (message?: string): ValidationRule => ({
    pattern: '^[\\u4e00-\\u9fa5]+$',
    message: message || '请输入中文字符',
  }),

  // 英文
  english: (message?: string): ValidationRule => ({
    pattern: '^[a-zA-Z]+$',
    message: message || '请输入英文字符',
  }),

  // 数字
  number: (message?: string): ValidationRule => ({
    pattern: '^\\d+$',
    message: message || '请输入数字',
  }),

  // 字母数字
  alphanumeric: (message?: string): ValidationRule => ({
    pattern: '^[a-zA-Z0-9]+$',
    message: message || '请输入字母或数字',
  }),

  // 最小长度
  minLength: (min: number, message?: string): ValidationRule => ({
    min,
    message: message || `长度不能少于${min}个字符`,
  }),

  // 最大长度
  maxLength: (max: number, message?: string): ValidationRule => ({
    max,
    message: message || `长度不能超过${max}个字符`,
  }),

  // 长度范围
  lengthRange: (min: number, max: number, message?: string): ValidationRule => ({
    min,
    max,
    message: message || `长度需在${min}-${max}个字符之间`,
  }),

  // 固定长度
  fixedLength: (len: number, message?: string): ValidationRule => ({
    len,
    message: message || `长度必须为${len}个字符`,
  }),

  // 最小值
  minValue: (min: number, message?: string): ValidationRule => ({
    type: 'number',
    min,
    message: message || `不能小于${min}`,
  }),

  // 最大值
  maxValue: (max: number, message?: string): ValidationRule => ({
    type: 'number',
    max,
    message: message || `不能大于${max}`,
  }),

  // 数值范围
  valueRange: (min: number, max: number, message?: string): ValidationRule => ({
    type: 'number',
    min,
    max,
    message: message || `数值需在${min}-${max}之间`,
  }),

  // 自定义正则
  pattern: (pattern: string, message: string): ValidationRule => ({
    pattern,
    message,
  }),
}

/**
 * 校验器类
 */
export class Validator {
  /**
   * 校验单个值
   */
  static validateValue(value: any, rules: ValidationRule[], label = '此项'): string[] {
    const errors: string[] = []

    for (const rule of rules) {
      const error = this.checkRule(value, rule, label)
      if (error) {
        errors.push(error)
      }
    }

    return errors
  }

  /**
   * 检查单条规则
   */
  static checkRule(value: any, rule: ValidationRule, label: string): string | null {
    // 必填检查
    if (rule.required && this.isEmpty(value)) {
      return rule.message || `${label}不能为空`
    }

    // 如果值为空且非必填，跳过其他校验
    if (this.isEmpty(value)) {
      return null
    }

    // 类型检查
    if (rule.type) {
      const typeError = this.checkType(value, rule.type)
      if (typeError) {
        return rule.message || typeError
      }
    }

    // 长度检查
    if (typeof value === 'string') {
      if (rule.min !== undefined && value.length < rule.min) {
        return rule.message || `${label}长度不能少于${rule.min}个字符`
      }
      if (rule.max !== undefined && value.length > rule.max) {
        return rule.message || `${label}长度不能超过${rule.max}个字符`
      }
      if (rule.len !== undefined && value.length !== rule.len) {
        return rule.message || `${label}长度必须为${rule.len}个字符`
      }
    }

    // 数值范围检查
    if (typeof value === 'number') {
      if (rule.min !== undefined && value < rule.min) {
        return rule.message || `${label}不能小于${rule.min}`
      }
      if (rule.max !== undefined && value > rule.max) {
        return rule.message || `${label}不能大于${rule.max}`
      }
    }

    // 正则检查
    if (rule.pattern) {
      const regex = new RegExp(rule.pattern)
      if (!regex.test(String(value))) {
        return rule.message || `${label}格式不正确`
      }
    }

    return null
  }

  /**
   * 类型检查
   */
  static checkType(value: any, type: string): string | null {
    switch (type) {
      case 'email':
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          return '请输入有效的邮箱地址'
        }
        break
      case 'url':
        try {
          new URL(value)
        } catch {
          return '请输入有效的URL地址'
        }
        break
      case 'number':
        if (isNaN(Number(value))) {
          return '请输入有效的数字'
        }
        break
    }
    return null
  }

  /**
   * 判断是否为空
   */
  static isEmpty(value: any): boolean {
    if (value === null || value === undefined) return true
    if (typeof value === 'string' && value.trim() === '') return true
    if (Array.isArray(value) && value.length === 0) return true
    return false
  }

  /**
   * 校验表单数据
   */
  static validateForm(
    data: Record<string, any>,
    fields: FieldSchema[]
  ): Record<string, string[]> {
    const errors: Record<string, string[]> = {}

    for (const field of fields) {
      const value = data[field.field]
      const rules: ValidationRule[] = []

      // 必填规则
      if (field.required) {
        rules.push(PresetRules.required())
      }

      // 字段自定义规则
      if (field.rules) {
        rules.push(...field.rules)
      }

      const fieldErrors = this.validateValue(value, rules, field.label)
      if (fieldErrors.length > 0) {
        errors[field.field] = fieldErrors
      }
    }

    return errors
  }

  /**
   * 异步校验(支持远程校验)
   */
  static async validateAsync(
    value: any,
    rules: ValidationRule[],
    label = '此项',
    formData?: Record<string, any>
  ): Promise<string[]> {
    const errors: string[] = []

    // 同步校验
    const syncErrors = this.validateValue(value, rules, label)
    errors.push(...syncErrors)

    // 如果同步校验已失败且值为空，跳过异步校验
    if (this.isEmpty(value)) return errors

    // 执行异步校验器
    const asyncRules = rules.filter(r => typeof r.asyncValidator === 'function')
    const asyncResults = await Promise.allSettled(
      asyncRules.map(rule => rule.asyncValidator!(value, formData))
    )

    asyncResults.forEach((result, idx) => {
      if (result.status === 'fulfilled' && result.value) {
        errors.push(result.value)
      } else if (result.status === 'rejected') {
        errors.push(asyncRules[idx]?.message || `${label}校验失败`)
      }
    })

    return errors
  }

  /**
   * 异步校验表单数据
   */
  static async validateFormAsync(
    data: Record<string, any>,
    fields: FieldSchema[]
  ): Promise<Record<string, string[]>> {
    const errors: Record<string, string[]> = {}

    for (const field of fields) {
      const value = data[field.field]
      const rules: ValidationRule[] = []

      if (field.required) {
        rules.push(PresetRules.required())
      }
      if (field.rules) {
        rules.push(...field.rules)
      }

      const fieldErrors = await this.validateAsync(value, rules, field.label, data)
      if (fieldErrors.length > 0) {
        errors[field.field] = fieldErrors
      }
    }

    return errors
  }
}

/**
 * 规则构建器
 */
export class RuleBuilder {
  private rules: ValidationRule[] = []

  required(message?: string): this {
    this.rules.push(PresetRules.required(message))
    return this
  }

  email(message?: string): this {
    this.rules.push(PresetRules.email(message))
    return this
  }

  url(message?: string): this {
    this.rules.push(PresetRules.url(message))
    return this
  }

  mobile(message?: string): this {
    this.rules.push(PresetRules.mobile(message))
    return this
  }

  idCard(message?: string): this {
    this.rules.push(PresetRules.idCard(message))
    return this
  }

  minLength(min: number, message?: string): this {
    this.rules.push(PresetRules.minLength(min, message))
    return this
  }

  maxLength(max: number, message?: string): this {
    this.rules.push(PresetRules.maxLength(max, message))
    return this
  }

  lengthRange(min: number, max: number, message?: string): this {
    this.rules.push(PresetRules.lengthRange(min, max, message))
    return this
  }

  minValue(min: number, message?: string): this {
    this.rules.push(PresetRules.minValue(min, message))
    return this
  }

  maxValue(max: number, message?: string): this {
    this.rules.push(PresetRules.maxValue(max, message))
    return this
  }

  valueRange(min: number, max: number, message?: string): this {
    this.rules.push(PresetRules.valueRange(min, max, message))
    return this
  }

  pattern(pattern: string, message: string): this {
    this.rules.push(PresetRules.pattern(pattern, message))
    return this
  }

  custom(rule: ValidationRule): this {
    this.rules.push(rule)
    return this
  }

  asyncValidator(fn: AsyncValidatorFn, message?: string): this {
    this.rules.push({ asyncValidator: fn, message })
    return this
  }

  build(): ValidationRule[] {
    return [...this.rules]
  }

  static create(): RuleBuilder {
    return new RuleBuilder()
  }
}

export default Validator
