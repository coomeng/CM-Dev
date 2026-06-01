<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 联动配置器
 * 可视化配置字段联动规则
 */
import { ref, reactive, computed } from 'vue'
import { message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import type { LinkageRule, LinkageAction } from '../../shared/hooks/useLinkage'

defineOptions({ name: 'CmLowcodeLinkageDesigner' })

const props = defineProps<{
  fields: Array<{ field: string; label: string; type: string }>
  rules?: LinkageRule[]
}>()

const emit = defineEmits<{
  (e: 'update:rules', rules: LinkageRule[]): void
}>()

// 规则列表
const ruleList = ref<LinkageRule[]>(props.rules || [])

// 当前编辑的规则
const currentRule = ref<LinkageRule | null>(null)

// 编辑弹窗
const editModalVisible = ref(false)

// 动作类型选项
const actionTypes = [
  { value: 'show', label: '显示字段' },
  { value: 'hide', label: '隐藏字段' },
  { value: 'enable', label: '启用字段' },
  { value: 'disable', label: '禁用字段' },
  { value: 'setValue', label: '设置值' },
  { value: 'setOptions', label: '设置选项' },
  { value: 'setRequired', label: '设置必填' },
]

// 条件运算符
const operators = [
  { value: '==', label: '等于' },
  { value: '!=', label: '不等于' },
  { value: '>', label: '大于' },
  { value: '<', label: '小于' },
  { value: '>=', label: '大于等于' },
  { value: '<=', label: '小于等于' },
  { value: 'includes', label: '包含' },
  { value: '!includes', label: '不包含' },
]

// 新建规则
function handleAddRule() {
  currentRule.value = {
    id: `rule_${Date.now()}`,
    name: '新规则',
    trigger: '',
    condition: '',
    actions: [],
    enabled: true,
  }
  editModalVisible.value = true
}

// 编辑规则
function handleEditRule(rule: LinkageRule) {
  currentRule.value = JSON.parse(JSON.stringify(rule))
  editModalVisible.value = true
}

// 删除规则
function handleDeleteRule(index: number) {
  ruleList.value.splice(index, 1)
  emit('update:rules', ruleList.value)
}

// 复制规则
function handleCopyRule(rule: LinkageRule) {
  const newRule = {
    ...JSON.parse(JSON.stringify(rule)),
    id: `rule_${Date.now()}`,
    name: `${rule.name}(复制)`,
  }
  ruleList.value.push(newRule)
  emit('update:rules', ruleList.value)
  message.success('复制成功')
}

// 切换规则启用状态
function handleToggleRule(rule: LinkageRule) {
  rule.enabled = !rule.enabled
  emit('update:rules', ruleList.value)
}

// 添加动作
function handleAddAction() {
  if (!currentRule.value) return
  currentRule.value.actions.push({
    type: 'show',
    target: '',
  })
}

// 删除动作
function handleRemoveAction(index: number) {
  if (!currentRule.value) return
  currentRule.value.actions.splice(index, 1)
}

// 保存规则
function handleSaveRule() {
  if (!currentRule.value) return

  if (!currentRule.value.trigger) {
    message.warning('请选择触发字段')
    return
  }
  if (!currentRule.value.actions.length) {
    message.warning('请添加至少一个动作')
    return
  }

  const index = ruleList.value.findIndex(r => r.id === currentRule.value!.id)
  if (index >= 0) {
    ruleList.value[index] = currentRule.value
  } else {
    ruleList.value.push(currentRule.value)
  }

  emit('update:rules', ruleList.value)
  editModalVisible.value = false
  message.success('保存成功')
}

// 生成条件表达式
function buildConditionExpr(field: string, operator: string, value: any): string {
  if (operator === 'includes') {
    return `${field} && ${field}.includes('${value}')`
  }
  if (operator === '!includes') {
    return `!${field} || !${field}.includes('${value}')`
  }
  if (typeof value === 'string') {
    return `${field} ${operator} '${value}'`
  }
  return `${field} ${operator} ${value}`
}

// 条件编辑器数据
const conditionEditor = reactive({
  field: '',
  operator: '==',
  value: '',
})

// 应用条件
function applyCondition() {
  if (!currentRule.value || !conditionEditor.field) return
  currentRule.value.condition = buildConditionExpr(
    conditionEditor.field,
    conditionEditor.operator,
    conditionEditor.value
  )
}

// 获取字段标签
function getFieldLabel(fieldName: string): string {
  const field = props.fields.find(f => f.field === fieldName)
  return field ? field.label : fieldName
}
</script>

<template>
  <div class="linkage-designer">
    <!-- 规则列表 -->
    <div class="rule-list">
      <div class="list-header">
        <span class="title">联动规则</span>
        <a-button type="primary" size="small" @click="handleAddRule">
          <template #icon><IconifyIcon icon="lucide:plus" /></template>
          添加规则
        </a-button>
      </div>

      <a-empty v-if="!ruleList.length" description="暂无联动规则" />

      <div v-else class="rule-items">
        <div
          v-for="(rule, index) in ruleList"
          :key="rule.id"
          class="rule-item"
          :class="{ disabled: !rule.enabled }"
        >
          <div class="rule-info">
            <a-switch
              :checked="rule.enabled"
              size="small"
              @change="handleToggleRule(rule)"
            />
            <span class="rule-name">{{ rule.name }}</span>
            <a-tag size="small">{{ getFieldLabel(rule.trigger as string) }}</a-tag>
            <span class="rule-actions-count">{{ rule.actions.length }}个动作</span>
          </div>
          <div class="rule-ops">
            <a-button type="text" size="small" @click="handleEditRule(rule)">
              <IconifyIcon icon="lucide:edit" />
            </a-button>
            <a-button type="text" size="small" @click="handleCopyRule(rule)">
              <IconifyIcon icon="lucide:copy" />
            </a-button>
            <a-button type="text" size="small" danger @click="handleDeleteRule(index)">
              <IconifyIcon icon="lucide:trash-2" />
            </a-button>
          </div>
        </div>
      </div>
    </div>

    <!-- 编辑弹窗 -->
    <a-modal
      v-model:open="editModalVisible"
      :title="currentRule?.id?.startsWith('rule_') ? '编辑规则' : '新建规则'"
      width="700px"
      @ok="handleSaveRule"
    >
      <div v-if="currentRule" class="rule-editor">
        <!-- 基本信息 -->
        <a-form layout="vertical" size="small">
          <a-row :gutter="16">
            <a-col :span="12">
              <a-form-item label="规则名称">
                <a-input v-model:value="currentRule.name" placeholder="输入规则名称" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="触发字段">
                <a-select
                  v-model:value="currentRule.trigger"
                  placeholder="选择触发字段"
                  :options="fields.map(f => ({ value: f.field, label: f.label }))"
                />
              </a-form-item>
            </a-col>
          </a-row>

          <!-- 条件配置 -->
          <a-form-item label="触发条件(可选)">
            <a-input-group compact>
              <a-select
                v-model:value="conditionEditor.field"
                style="width: 35%"
                placeholder="字段"
                :options="fields.map(f => ({ value: f.field, label: f.label }))"
              />
              <a-select
                v-model:value="conditionEditor.operator"
                style="width: 25%"
                :options="operators"
              />
              <a-input
                v-model:value="conditionEditor.value"
                style="width: 30%"
                placeholder="值"
              />
              <a-button type="primary" @click="applyCondition">应用</a-button>
            </a-input-group>
            <div class="condition-preview">
              表达式: <code>{{ currentRule.condition || '(无条件)' }}</code>
            </div>
          </a-form-item>

          <!-- 动作列表 -->
          <a-form-item label="联动动作">
            <div class="action-list">
              <div
                v-for="(action, index) in currentRule.actions"
                :key="index"
                class="action-item"
              >
                <a-select
                  v-model:value="action.type"
                  style="width: 120px"
                  :options="actionTypes"
                />
                <a-select
                  v-model:value="action.target"
                  style="width: 150px"
                  placeholder="目标字段"
                  :options="fields.map(f => ({ value: f.field, label: f.label }))"
                />
                <a-input
                  v-if="action.type === 'setValue'"
                  v-model:value="action.value"
                  style="width: 150px"
                  placeholder="设置的值"
                />
                <a-button type="text" danger @click="handleRemoveAction(index)">
                  <IconifyIcon icon="lucide:x" />
                </a-button>
              </div>
              <a-button type="dashed" block @click="handleAddAction">
                <template #icon><IconifyIcon icon="lucide:plus" /></template>
                添加动作
              </a-button>
            </div>
          </a-form-item>
        </a-form>
      </div>
    </a-modal>
  </div>
</template>

<style scoped lang="scss">
.linkage-designer {
  padding: 16px;
}

.rule-list {
  .list-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;

    .title {
      font-weight: 500;
      font-size: 15px;
    }
  }
}

.rule-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.rule-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  background: #fafafa;

  &.disabled {
    opacity: 0.6;
    background: #f5f5f5;
  }

  .rule-info {
    display: flex;
    align-items: center;
    gap: 12px;

    .rule-name {
      font-weight: 500;
    }

    .rule-actions-count {
      color: #888;
      font-size: 12px;
    }
  }

  .rule-ops {
    display: flex;
    gap: 4px;
  }
}

.rule-editor {
  .condition-preview {
    margin-top: 8px;
    padding: 8px 12px;
    background: #f5f5f5;
    border-radius: 4px;
    font-size: 12px;

    code {
      color: #1890ff;
    }
  }
}

.action-list {
  display: flex;
  flex-direction: column;
  gap: 8px;

  .action-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px;
    background: #fafafa;
    border-radius: 4px;
  }
}
</style>
