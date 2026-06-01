<script lang="ts" setup>
/**
 * 联动规则设计器组件
 * 支持: visibility/value/formula/cascade/disabled 五种规则类型
 */
import { ref, computed } from 'vue'
import { IconifyIcon } from '@vben/icons'

interface LinkageRule {
  id: string
  name: string
  type: 'visibility' | 'value' | 'formula' | 'cascade' | 'disabled'
  enabled: boolean
  sourceField: string
  condition: {
    operator: 'eq' | 'ne' | 'gt' | 'lt' | 'gte' | 'lte' | 'contains' | 'empty' | 'notEmpty'
    value: any
  }
  targetField: string
  action: {
    type: string
    value?: any
    property?: string
    apiUrl?: string
    formula?: string
  }
}

const props = defineProps<{
  fields: Array<{ field: string; label: string; type: string }>
  rules: LinkageRule[]
}>()

const emit = defineEmits<{
  (e: 'update:rules', rules: LinkageRule[]): void
}>()

const showModal = ref(false)
const editingRule = ref<LinkageRule | null>(null)
const editingIndex = ref(-1)

const ruleTypes = [
  { value: 'visibility', label: '显隐控制', icon: 'lucide:eye', color: '#1890ff' },
  { value: 'value', label: '值联动', icon: 'lucide:link', color: '#52c41a' },
  { value: 'formula', label: '计算公式', icon: 'lucide:calculator', color: '#faad14' },
  { value: 'cascade', label: '级联选择', icon: 'lucide:git-branch', color: '#722ed1' },
  { value: 'disabled', label: '禁用控制', icon: 'lucide:lock', color: '#ff4d4f' },
]

const operators = [
  { value: 'eq', label: '等于' },
  { value: 'ne', label: '不等于' },
  { value: 'gt', label: '大于' },
  { value: 'lt', label: '小于' },
  { value: 'gte', label: '大于等于' },
  { value: 'lte', label: '小于等于' },
  { value: 'contains', label: '包含' },
  { value: 'empty', label: '为空' },
  { value: 'notEmpty', label: '不为空' },
]

const visibilityActions = [
  { value: 'show', label: '显示' },
  { value: 'hide', label: '隐藏' },
]

const valueSourceTypes = [
  { value: 'fixed', label: '固定值' },
  { value: 'property', label: '选项属性' },
  { value: 'api', label: '接口获取' },
]

const fieldOptions = computed(() =>
  props.fields.map(f => ({ label: `${f.label} (${f.field})`, value: f.field }))
)

function createRule() {
  editingRule.value = {
    id: `rule_${Date.now()}`,
    name: '新规则',
    type: 'visibility',
    enabled: true,
    sourceField: '',
    condition: { operator: 'eq', value: '' },
    targetField: '',
    action: { type: 'show' }
  }
  editingIndex.value = -1
  showModal.value = true
}

function editRule(rule: LinkageRule, index: number) {
  editingRule.value = JSON.parse(JSON.stringify(rule))
  editingIndex.value = index
  showModal.value = true
}

function deleteRule(index: number) {
  const newRules = [...props.rules]
  newRules.splice(index, 1)
  emit('update:rules', newRules)
}

function toggleRule(index: number) {
  const newRules = [...props.rules]
  newRules[index].enabled = !newRules[index].enabled
  emit('update:rules', newRules)
}

function saveRule() {
  if (!editingRule.value) return
  const newRules = [...props.rules]
  if (editingIndex.value >= 0) {
    newRules[editingIndex.value] = editingRule.value
  } else {
    newRules.push(editingRule.value)
  }
  emit('update:rules', newRules)
  showModal.value = false
}

function onTypeChange(type: string) {
  if (!editingRule.value) return
  editingRule.value.type = type as LinkageRule['type']
  // 重置 action
  switch (type) {
    case 'visibility':
      editingRule.value.action = { type: 'show' }
      break
    case 'value':
      editingRule.value.action = { type: 'fixed', value: '' }
      break
    case 'formula':
      editingRule.value.action = { type: 'formula', formula: '' }
      break
    case 'cascade':
      editingRule.value.action = { type: 'cascade', apiUrl: '' }
      break
    case 'disabled':
      editingRule.value.action = { type: 'disable' }
      break
  }
}

function getRuleTypeInfo(type: string) {
  return ruleTypes.find(t => t.value === type) || ruleTypes[0]
}
</script>

<template>
  <div class="linkage-rule-designer">
    <div class="rule-header">
      <span class="title">联动规则配置</span>
      <a-button type="primary" size="small" @click="createRule">
        <IconifyIcon icon="lucide:plus" /> 添加规则
      </a-button>
    </div>

    <div v-if="!rules.length" class="empty-rules">
      <a-empty description="暂无联动规则，点击上方按钮添加" />
    </div>

    <div v-else class="rule-list">
      <div v-for="(rule, index) in rules" :key="rule.id" class="rule-item" :class="{ disabled: !rule.enabled }">
        <div class="rule-icon" :style="{ backgroundColor: getRuleTypeInfo(rule.type).color }">
          <IconifyIcon :icon="getRuleTypeInfo(rule.type).icon" />
        </div>
        <div class="rule-content">
          <div class="rule-name">{{ rule.name }}</div>
          <div class="rule-desc">
            当 <b>{{ rule.sourceField }}</b> {{ operators.find(o => o.value === rule.condition.operator)?.label }}
            <template v-if="!['empty', 'notEmpty'].includes(rule.condition.operator)">
              <b>{{ rule.condition.value }}</b>
            </template>
            → {{ getRuleTypeInfo(rule.type).label }} <b>{{ rule.targetField }}</b>
          </div>
        </div>
        <div class="rule-actions">
          <a-switch v-model:checked="rule.enabled" size="small" @click.stop="toggleRule(index)" />
          <a-button type="text" size="small" @click="editRule(rule, index)">
            <IconifyIcon icon="lucide:edit" />
          </a-button>
          <a-popconfirm title="确定删除此规则？" @confirm="deleteRule(index)">
            <a-button type="text" size="small" danger>
              <IconifyIcon icon="lucide:trash-2" />
            </a-button>
          </a-popconfirm>
        </div>
      </div>
    </div>

    <!-- 规则编辑弹窗 -->
    <a-modal v-model:open="showModal" title="编辑联动规则" width="600px" @ok="saveRule">
      <a-form v-if="editingRule" layout="vertical" size="small">
        <a-form-item label="规则名称">
          <a-input v-model:value="editingRule.name" placeholder="输入规则名称" />
        </a-form-item>

        <a-form-item label="规则类型">
          <a-radio-group :value="editingRule.type" button-style="solid" @change="(e: any) => onTypeChange(e.target.value)">
            <a-radio-button v-for="t in ruleTypes" :key="t.value" :value="t.value">
              <IconifyIcon :icon="t.icon" /> {{ t.label }}
            </a-radio-button>
          </a-radio-group>
        </a-form-item>

        <a-divider>触发条件</a-divider>

        <a-row :gutter="12">
          <a-col :span="8">
            <a-form-item label="源字段">
              <a-select v-model:value="editingRule.sourceField" :options="fieldOptions" placeholder="选择字段" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="条件">
              <a-select v-model:value="editingRule.condition.operator" :options="operators" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item v-if="!['empty', 'notEmpty'].includes(editingRule.condition.operator)" label="值">
              <a-input v-model:value="editingRule.condition.value" placeholder="条件值" />
            </a-form-item>
          </a-col>
        </a-row>

        <a-divider>执行动作</a-divider>

        <a-form-item label="目标字段">
          <a-select v-model:value="editingRule.targetField" :options="fieldOptions" placeholder="选择目标字段" />
        </a-form-item>

        <!-- 显隐控制 -->
        <template v-if="editingRule.type === 'visibility'">
          <a-form-item label="动作">
            <a-radio-group v-model:value="editingRule.action.type" :options="visibilityActions" />
          </a-form-item>
        </template>

        <!-- 值联动 -->
        <template v-else-if="editingRule.type === 'value'">
          <a-form-item label="值来源">
            <a-radio-group v-model:value="editingRule.action.type" :options="valueSourceTypes" />
          </a-form-item>
          <a-form-item v-if="editingRule.action.type === 'fixed'" label="固定值">
            <a-input v-model:value="editingRule.action.value" placeholder="填写固定值" />
          </a-form-item>
          <a-form-item v-else-if="editingRule.action.type === 'property'" label="属性名">
            <a-input v-model:value="editingRule.action.property" placeholder="如: name, code" />
          </a-form-item>
          <a-form-item v-else-if="editingRule.action.type === 'api'" label="接口地址">
            <a-input v-model:value="editingRule.action.apiUrl" placeholder="/api/xxx?id={value}" />
          </a-form-item>
        </template>

        <!-- 计算公式 -->
        <template v-else-if="editingRule.type === 'formula'">
          <a-form-item label="计算公式">
            <a-input v-model:value="editingRule.action.formula" placeholder="如: {price} * {quantity}" />
            <div class="form-tip">使用 {字段名} 引用其他字段值</div>
          </a-form-item>
        </template>

        <!-- 级联选择 -->
        <template v-else-if="editingRule.type === 'cascade'">
          <a-form-item label="级联接口">
            <a-input v-model:value="editingRule.action.apiUrl" placeholder="/api/options?parentId={value}" />
            <div class="form-tip">使用 {value} 引用源字段的值</div>
          </a-form-item>
        </template>

        <!-- 禁用控制 -->
        <template v-else-if="editingRule.type === 'disabled'">
          <a-form-item label="动作">
            <a-radio-group v-model:value="editingRule.action.type">
              <a-radio value="disable">禁用</a-radio>
              <a-radio value="enable">启用</a-radio>
            </a-radio-group>
          </a-form-item>
        </template>
      </a-form>
    </a-modal>
  </div>
</template>

<style scoped>
.linkage-rule-designer {
  padding: 12px;
}

.rule-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.title {
  font-weight: 500;
  font-size: 14px;
}

.empty-rules {
  padding: 24px 0;
}

.rule-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.rule-item {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  background: #fafafa;
  transition: all 0.2s;
}

.rule-item:hover {
  border-color: #1890ff;
  box-shadow: 0 2px 8px rgba(24, 144, 255, 0.1);
}

.rule-item.disabled {
  opacity: 0.5;
}

.rule-icon {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  margin-right: 12px;
  flex-shrink: 0;
}

.rule-content {
  flex: 1;
  min-width: 0;
}

.rule-name {
  font-weight: 500;
  margin-bottom: 2px;
}

.rule-desc {
  font-size: 12px;
  color: #666;
}

.rule-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.form-tip {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

:deep(.ant-divider) {
  margin: 12px 0;
}

:deep(.ant-radio-group) {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

:deep(.ant-radio-button-wrapper) {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}
</style>
