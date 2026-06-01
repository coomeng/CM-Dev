<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 联动规则编辑器
 * 编辑单条联动规则的条件
 */
import { ref, computed, watch } from 'vue'
import { IconifyIcon } from '@vben/icons'
import type { LinkageRule, FieldSchema } from '../../../shared/types/form'

defineOptions({ name: 'CmRuleEditor' })

const props = defineProps<{
  rule: LinkageRule
  fields: FieldSchema[]
}>()

const emit = defineEmits<{
  (e: 'update:rule', rule: LinkageRule): void
}>()

// 编辑中的规则
const editingRule = ref<LinkageRule>({ ...props.rule })

// 同步外部值
watch(() => props.rule, (val) => {
  editingRule.value = { ...val }
}, { deep: true })

// 字段选项
const fieldOptions = computed(() =>
  props.fields.map(f => ({ value: f.field, label: f.label }))
)

// 运算符选项
const operatorOptions = [
  { value: '===', label: '等于' },
  { value: '!==', label: '不等于' },
  { value: '>', label: '大于' },
  { value: '>=', label: '大于等于' },
  { value: '<', label: '小于' },
  { value: '<=', label: '小于等于' },
  { value: 'includes', label: '包含' },
  { value: '!includes', label: '不包含' },
  { value: 'empty', label: '为空' },
  { value: '!empty', label: '不为空' },
]

// 逻辑运算符
const logicOptions = [
  { value: '&&', label: '并且 (AND)' },
  { value: '||', label: '或者 (OR)' },
]

// 条件项
interface ConditionItem {
  field: string
  operator: string
  value: any
  logic?: string
}

const conditions = ref<ConditionItem[]>([])

// 解析条件表达式
function parseCondition(expression?: string): ConditionItem[] {
  if (!expression) return [{ field: '', operator: '===', value: '' }]

  // 简单解析,实际项目中可使用更复杂的解析器
  const items: ConditionItem[] = []

  // 支持简单的 field === value 格式
  const match = expression.match(/(\w+)\s*(===|!==|>=|<=|>|<)\s*['"]?([^'"&|]+)['"]?/)
  if (match) {
    items.push({
      field: match[1],
      operator: match[2],
      value: match[3].trim(),
    })
  }

  return items.length > 0 ? items : [{ field: '', operator: '===', value: '' }]
}

// 生成条件表达式
function generateCondition(): string {
  const parts = conditions.value
    .filter(c => c.field && c.operator)
    .map((c, index) => {
      let expr = ''

      if (c.operator === 'empty') {
        expr = `!${c.field}`
      } else if (c.operator === '!empty') {
        expr = `!!${c.field}`
      } else if (c.operator === 'includes') {
        expr = `${c.field}?.includes('${c.value}')`
      } else if (c.operator === '!includes') {
        expr = `!${c.field}?.includes('${c.value}')`
      } else {
        const value = typeof c.value === 'string' ? `'${c.value}'` : c.value
        expr = `${c.field} ${c.operator} ${value}`
      }

      if (index > 0 && c.logic) {
        return ` ${c.logic} ${expr}`
      }
      return expr
    })

  return parts.join('')
}

// 初始化条件
watch(() => editingRule.value.condition, (val) => {
  conditions.value = parseCondition(val)
}, { immediate: true })

// 添加条件
function addCondition() {
  conditions.value.push({
    field: '',
    operator: '===',
    value: '',
    logic: '&&',
  })
}

// 删除条件
function removeCondition(index: number) {
  if (conditions.value.length > 1) {
    conditions.value.splice(index, 1)
  }
}

// 更新规则
function updateRule(key: string, value: any) {
  editingRule.value = { ...editingRule.value, [key]: value }
  emitUpdate()
}

// 更新条件
function updateCondition() {
  editingRule.value.condition = generateCondition()
  emitUpdate()
}

// 触发更新
function emitUpdate() {
  emit('update:rule', { ...editingRule.value })
}

// 获取字段的值选项
function getFieldValueOptions(fieldName: string) {
  const field = props.fields.find(f => f.field === fieldName)
  if (field?.options) {
    return field.options
  }
  return []
}
</script>

<template>
  <div class="rule-editor">
    <!-- 基本信息 -->
    <a-row :gutter="16" class="rule-header">
      <a-col :span="8">
        <a-form-item label="规则名称">
          <a-input
            :value="editingRule.name"
            placeholder="规则名称"
            @change="(e: any) => updateRule('name', e.target.value)"
          />
        </a-form-item>
      </a-col>
      <a-col :span="8">
        <a-form-item label="触发字段">
          <a-select
            :value="editingRule.trigger"
            placeholder="选择触发字段"
            :options="fieldOptions"
            mode="multiple"
            @change="(v: any) => updateRule('trigger', v)"
          />
        </a-form-item>
      </a-col>
      <a-col :span="8">
        <a-form-item label="启用状态">
          <a-switch
            :checked="editingRule.enabled !== false"
            @change="(v: boolean) => updateRule('enabled', v)"
          />
        </a-form-item>
      </a-col>
    </a-row>

    <!-- 条件配置 -->
    <div class="condition-section">
      <div class="section-header">
        <span class="section-title">触发条件</span>
        <a-button type="link" size="small" @click="addCondition">
          <template #icon><IconifyIcon icon="lucide:plus" /></template>
          添加条件
        </a-button>
      </div>

      <div class="condition-list">
        <div
          v-for="(cond, index) in conditions"
          :key="index"
          class="condition-item"
        >
          <!-- 逻辑运算符 -->
          <a-select
            v-if="index > 0"
            v-model:value="cond.logic"
            :options="logicOptions"
            style="width: 100px"
            @change="updateCondition"
          />

          <!-- 字段 -->
          <a-select
            v-model:value="cond.field"
            placeholder="选择字段"
            :options="fieldOptions"
            style="width: 150px"
            @change="updateCondition"
          />

          <!-- 运算符 -->
          <a-select
            v-model:value="cond.operator"
            :options="operatorOptions"
            style="width: 120px"
            @change="updateCondition"
          />

          <!-- 值 -->
          <template v-if="!['empty', '!empty'].includes(cond.operator)">
            <a-select
              v-if="getFieldValueOptions(cond.field).length > 0"
              v-model:value="cond.value"
              placeholder="选择值"
              :options="getFieldValueOptions(cond.field)"
              style="width: 150px"
              @change="updateCondition"
            />
            <a-input
              v-else
              v-model:value="cond.value"
              placeholder="输入值"
              style="width: 150px"
              @change="updateCondition"
            />
          </template>

          <!-- 删除按钮 -->
          <a-button
            type="text"
            danger
            :disabled="conditions.length <= 1"
            @click="removeCondition(index)"
          >
            <IconifyIcon icon="lucide:x" />
          </a-button>
        </div>
      </div>

      <!-- 表达式预览 -->
      <div class="expression-preview">
        <span class="preview-label">表达式:</span>
        <code class="preview-code">{{ editingRule.condition || '(无条件,始终触发)' }}</code>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.rule-editor {
  padding: 16px;
  background: #fafafa;
  border-radius: 6px;
}

.rule-header {
  margin-bottom: 16px;
}

.condition-section {
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  padding: 12px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;

  .section-title {
    font-weight: 500;
    color: #333;
  }
}

.condition-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.condition-item {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.expression-preview {
  margin-top: 12px;
  padding: 8px 12px;
  background: #f5f5f5;
  border-radius: 4px;
  font-size: 12px;

  .preview-label {
    color: #666;
    margin-right: 8px;
  }

  .preview-code {
    color: #1890ff;
    font-family: monospace;
  }
}
</style>
