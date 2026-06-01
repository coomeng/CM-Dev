<script lang="ts" setup>
/**
 * 公式计算字段组件
 * 支持字段间的数学计算和表达式求值
 */
import { ref, computed, watch } from 'vue'
import { IconifyIcon } from '@vben/icons'

const props = defineProps<{
  modelValue?: {
    enabled: boolean
    formula: string
    precision?: number
    triggerFields?: string[]
  }
  fields?: Array<{ field: string; label: string; type?: string }>
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: any): void
}>()

// 公式配置
const enabled = ref(props.modelValue?.enabled || false)
const formula = ref(props.modelValue?.formula || '')
const precision = ref(props.modelValue?.precision ?? 2)
const triggerFields = ref<string[]>(props.modelValue?.triggerFields || [])

// 运算符
const operators = [
  { label: '+', value: '+', desc: '加' },
  { label: '-', value: '-', desc: '减' },
  { label: '×', value: '*', desc: '乘' },
  { label: '÷', value: '/', desc: '除' },
  { label: '(', value: '(', desc: '左括号' },
  { label: ')', value: ')', desc: '右括号' },
]

// 内置函数
const builtinFunctions = [
  { name: 'SUM', desc: '求和', example: 'SUM({a}, {b}, {c})' },
  { name: 'AVG', desc: '平均值', example: 'AVG({a}, {b}, {c})' },
  { name: 'MAX', desc: '最大值', example: 'MAX({a}, {b})' },
  { name: 'MIN', desc: '最小值', example: 'MIN({a}, {b})' },
  { name: 'ROUND', desc: '四舍五入', example: 'ROUND({a}, 2)' },
  { name: 'FLOOR', desc: '向下取整', example: 'FLOOR({a})' },
  { name: 'CEIL', desc: '向上取整', example: 'CEIL({a})' },
  { name: 'ABS', desc: '绝对值', example: 'ABS({a})' },
  { name: 'IF', desc: '条件判断', example: 'IF({a} > 0, {a}, 0)' },
]

// 公式示例
const formulaExamples = [
  { label: '金额计算', formula: '{price} * {quantity}' },
  { label: '含税金额', formula: '{amount} * (1 + {taxRate} / 100)' },
  { label: '折扣价', formula: '{price} * (1 - {discount} / 100)' },
  { label: '利润率', formula: '({sellPrice} - {costPrice}) / {costPrice} * 100' },
  { label: '合计', formula: 'SUM({item1}, {item2}, {item3})' },
]

// 数字类型字段
const numberFields = computed(() => {
  return (props.fields || []).filter(f =>
    f.type === 'number' || f.type === 'money' || f.type === 'percent'
  )
})

// 所有字段
const allFields = computed(() => props.fields || [])

// 监听变化
watch([enabled, formula, precision, triggerFields], () => {
  emit('update:modelValue', {
    enabled: enabled.value,
    formula: formula.value,
    precision: precision.value,
    triggerFields: triggerFields.value
  })
}, { deep: true })

// 插入字段
function insertField(field: string) {
  formula.value += `{${field}}`
}

// 插入运算符
function insertOperator(op: string) {
  formula.value += ` ${op} `
}

// 插入函数
function insertFunction(fn: string) {
  formula.value += `${fn}()`
}

// 使用示例
function useExample(f: string) {
  formula.value = f
}

// 清空公式
function clearFormula() {
  formula.value = ''
}

// 验证公式
const formulaError = computed(() => {
  if (!formula.value) return null

  // 检查括号匹配
  let brackets = 0
  for (const char of formula.value) {
    if (char === '(') brackets++
    if (char === ')') brackets--
    if (brackets < 0) return '括号不匹配'
  }
  if (brackets !== 0) return '括号不匹配'

  // 检查字段引用格式
  const fieldRefs = formula.value.match(/\{([^}]+)\}/g) || []
  for (const ref of fieldRefs) {
    const fieldName = ref.slice(1, -1)
    if (!allFields.value.find(f => f.field === fieldName)) {
      return `字段 ${fieldName} 不存在`
    }
  }

  return null
})

// 自动提取触发字段
function autoExtractTriggerFields() {
  const refs = formula.value.match(/\{([^}]+)\}/g) || []
  triggerFields.value = refs.map(r => r.slice(1, -1))
}
</script>

<template>
  <div class="formula-field">
    <a-form-item label="启用公式">
      <div class="switch-row">
        <a-switch v-model:checked="enabled" />
        <span class="switch-hint">开启后，该字段值将由公式自动计算</span>
      </div>
    </a-form-item>

    <template v-if="enabled">
      <!-- 公式输入 -->
      <a-form-item
        label="计算公式"
        :label-col="{ span: 6 }"
        :validate-status="formulaError ? 'error' : ''"
        :help="formulaError"
      >
        <a-textarea
          v-model:value="formula"
          :rows="2"
          placeholder="使用 {字段名} 引用字段，如: {price} * {quantity}"
        />
      </a-form-item>

      <!-- 工具栏 -->
      <div class="formula-toolbar">
        <div class="toolbar-section">
          <span class="section-title">运算符：</span>
          <a-button
            v-for="op in operators"
            :key="op.value"
            size="small"
            @click="insertOperator(op.value)"
          >
            {{ op.label }}
          </a-button>
        </div>
      </div>

      <!-- 可用字段 -->
      <div v-if="allFields.length" class="field-panel">
        <div class="panel-title">
          <IconifyIcon icon="lucide:database" />
          可用字段（点击插入）
        </div>
        <div class="field-list">
          <a-tag
            v-for="f in allFields"
            :key="f.field"
            :color="numberFields.some(nf => nf.field === f.field) ? 'blue' : 'default'"
            class="field-tag"
            @click="insertField(f.field)"
          >
            {{ f.label || f.field }}
            <span v-if="f.type" class="field-type">({{ f.type }})</span>
          </a-tag>
        </div>
      </div>

      <!-- 内置函数 -->
      <a-collapse :bordered="false" class="function-collapse">
        <a-collapse-panel key="functions" header="内置函数">
          <div class="function-list">
            <div
              v-for="fn in builtinFunctions"
              :key="fn.name"
              class="function-item"
              @click="insertFunction(fn.name)"
            >
              <span class="fn-name">{{ fn.name }}</span>
              <span class="fn-desc">{{ fn.desc }}</span>
              <code class="fn-example">{{ fn.example }}</code>
            </div>
          </div>
        </a-collapse-panel>
      </a-collapse>

      <!-- 示例公式 -->
      <a-collapse :bordered="false" class="example-collapse">
        <a-collapse-panel key="examples" header="公式示例">
          <div class="example-list">
            <div
              v-for="ex in formulaExamples"
              :key="ex.label"
              class="example-item"
              @click="useExample(ex.formula)"
            >
              <span class="ex-label">{{ ex.label }}</span>
              <code class="ex-formula">{{ ex.formula }}</code>
            </div>
          </div>
        </a-collapse-panel>
      </a-collapse>

      <!-- 高级设置 -->
      <a-divider>高级设置</a-divider>

      <a-form-item label="小数位数">
        <a-input-number v-model:value="precision" :min="0" :max="10" style="width: 100%" size="small" />
      </a-form-item>

      <a-form-item label="触发字段">
        <a-select
          v-model:value="triggerFields"
          mode="multiple"
          placeholder="选择触发重新计算的字段"
          style="width: 100%"
          size="small"
        >
          <a-select-option v-for="f in allFields" :key="f.field" :value="f.field">
            {{ f.label || f.field }}
          </a-select-option>
        </a-select>
        <a-button type="link" size="small" @click="autoExtractTriggerFields">
          自动提取
        </a-button>
      </a-form-item>

      <!-- 操作按钮 -->
      <div class="formula-actions">
        <a-button size="small" @click="clearFormula">
          <IconifyIcon icon="lucide:trash-2" /> 清空
        </a-button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.formula-field {
  :deep(.ant-form-item) {
    margin-bottom: 12px;
  }

  :deep(.ant-form-item-label > label) {
    font-size: 12px;
  }

  :deep(.ant-input::placeholder),
  :deep(.ant-select-selection-placeholder) {
    font-size: 12px;
  }
}

.switch-row {
  display: flex;
  align-items: center;
  gap: 8px;

  :deep(.ant-switch) {
    min-width: 36px;
  }
}

.switch-hint {
  font-size: 11px;
  color: #999;
  line-height: 1.4;
  flex: 1;
}

.formula-toolbar {
  margin-bottom: 12px;
  padding: 8px;
  background: #fafafa;
  border-radius: 4px;
}

.toolbar-section {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.section-title {
  font-size: 12px;
  color: #666;
  margin-right: 8px;
}

.field-panel {
  margin-bottom: 12px;
  padding: 8px;
  background: #f0f5ff;
  border-radius: 4px;
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #1890ff;
  margin-bottom: 8px;
}

.field-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.field-tag {
  cursor: pointer;
}

.field-tag:hover {
  opacity: 0.8;
}

.field-type {
  font-size: 10px;
  opacity: 0.7;
}

.function-collapse,
.example-collapse {
  margin-bottom: 8px;
  background: transparent;
}

.function-list,
.example-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.function-item,
.example-item {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 6px 8px;
  background: #fafafa;
  border-radius: 4px;
  cursor: pointer;
  font-size: 11px;
  flex-wrap: wrap;
}

.function-item:hover,
.example-item:hover {
  background: #e6f7ff;
}

.fn-name {
  font-weight: 500;
  color: #1890ff;
  min-width: 40px;
}

.fn-desc {
  color: #666;
  flex: 1;
}

.fn-example,
.ex-formula {
  font-family: monospace;
  color: #52c41a;
  font-size: 10px;
  word-break: break-all;
  width: 100%;
  margin-top: 2px;
}

.ex-label {
  color: #666;
  min-width: 50px;
}

.formula-actions {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}
</style>
