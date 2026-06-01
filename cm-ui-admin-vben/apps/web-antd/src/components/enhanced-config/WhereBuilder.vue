<script lang="ts" setup>
/**
 * WhereBuilder WHERE条件构建器
 * 从 MG-A 系统迁移，适配 Ant Design Vue
 */
import { ref, computed, watch } from 'vue'
import { Card, Button, Space, Select, Input, Empty, Row, Col, Tag, Modal, message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import { generateWhere } from './utils/sql-generator'
import type { WhereCondition } from './utils/sql-generator'

defineOptions({ name: 'WhereBuilder' })

interface FieldOption {
  label: string
  value: string
  field?: string
  fieldLabel?: string
  fieldCode?: string
}

const props = defineProps({
  modelValue: {
    type: Array as () => WhereCondition[],
    default: () => []
  },
  fields: {
    type: Array as () => FieldOption[],
    default: () => []
  },
  showPreview: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['update:modelValue', 'change'])

// 响应式数据
const conditions = ref<WhereCondition[]>(props.modelValue || [])
let conditionIdCounter = 0

// 字段选项
const fieldOptions = computed(() => {
  return props.fields.map(f => {
    const label = f.label || f.fieldLabel || f.field || ''
    const value = f.value || f.fieldCode || f.field || ''
    const displayLabel = (label !== value) ? `${label}（${value}）` : label
    return { label: displayLabel, value }
  })
})

// 逻辑操作符选项
const logicOptions = [
  { label: 'AND', value: 'AND' },
  { label: 'OR', value: 'OR' }
]

// 比较操作符选项
const operatorOptions = [
  { label: '等于 (=)', value: '=' },
  { label: '不等于 (!=)', value: '!=' },
  { label: '大于 (>)', value: '>' },
  { label: '大于等于 (>=)', value: '>=' },
  { label: '小于 (<)', value: '<' },
  { label: '小于等于 (<=)', value: '<=' },
  { label: '包含 (LIKE)', value: 'LIKE' },
  { label: '不包含 (NOT LIKE)', value: 'NOT LIKE' },
  { label: '在列表中 (IN)', value: 'IN' },
  { label: '不在列表中 (NOT IN)', value: 'NOT IN' },
  { label: '在范围内 (BETWEEN)', value: 'BETWEEN' },
  { label: '为空 (IS NULL)', value: 'IS NULL' },
  { label: '不为空 (IS NOT NULL)', value: 'IS NOT NULL' }
]

// 值类型选项
const valueTypeOptions = [
  { label: '字符串', value: 'string' },
  { label: '数字', value: 'number' },
  { label: '日期', value: 'date' },
  { label: '日期时间', value: 'datetime' },
  { label: '布尔', value: 'boolean' }
]

// 生成的 SQL
const generatedSQL = computed(() => {
  return generateWhere(conditions.value) || '-- 暂无条件'
})

// 判断是否为 NULL 操作符
function isNullOperator(operator: string | undefined): boolean {
  return operator === 'IS NULL' || operator === 'IS NOT NULL'
}

// 添加条件
function addCondition() {
  conditions.value.push({
    type: 'condition',
    field: '',
    operator: '=',
    value: '',
    valueType: 'string',
    logic: 'AND'
  })
  emitChange()
}

// 添加分组
function addGroup() {
  conditions.value.push({
    type: 'group',
    logic: 'AND',
    conditions: [{
      field: '',
      operator: '=',
      value: '',
      valueType: 'string',
      logic: 'AND'
    }]
  })
  emitChange()
}

// 添加条件到分组
function addConditionToGroup(group: WhereCondition) {
  if (!group.conditions) {
    group.conditions = []
  }
  group.conditions.push({
    field: '',
    operator: '=',
    value: '',
    valueType: 'string',
    logic: 'AND'
  })
  emitChange()
}

// 移除条件
function removeCondition(index: number) {
  conditions.value.splice(index, 1)
  emitChange()
}

// 移除分组内的条件
function removeGroupCondition(group: WhereCondition, subIndex: number) {
  if (group.conditions) {
    group.conditions.splice(subIndex, 1)
    emitChange()
  }
}

// 清空所有条件
function clearAll() {
  Modal.confirm({
    title: '确认清空',
    content: '确定要清空所有条件吗？',
    onOk: () => {
      conditions.value = []
      emitChange()
    }
  })
}

// 复制 SQL
function copySQL() {
  navigator.clipboard.writeText(generatedSQL.value)
  message.success('SQL 已复制到剪贴板')
}

// 触发变更
function emitChange() {
  emit('update:modelValue', conditions.value)
  emit('change', conditions.value)
}

// 监听外部变化
watch(() => props.modelValue, (newValue) => {
  if (newValue && JSON.stringify(newValue) !== JSON.stringify(conditions.value)) {
    conditions.value = [...newValue]
  }
}, { deep: true })

// 监听内部变化
watch(conditions, () => {
  emitChange()
}, { deep: true })
</script>

<template>
  <div class="where-builder">
    <Card size="small">
      <template #title>
        <Space :size="8" style="width: 100%; justify-content: space-between">
          <span>WHERE 条件</span>
          <Space :size="8">
            <Button size="small" @click="addCondition">
              <template #icon><IconifyIcon icon="ant-design:plus-outlined" /></template>
              添加条件
            </Button>
            <Button size="small" @click="addGroup">
              添加分组
            </Button>
            <Button size="small" danger @click="clearAll">
              <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
              清空
            </Button>
          </Space>
        </Space>
      </template>

      <!-- 条件列表 -->
      <Space v-if="conditions.length > 0" direction="vertical" style="width: 100%">
        <div
          v-for="(condition, index) in conditions"
          :key="index"
          class="condition-item"
        >
          <!-- 逻辑连接符（非第一条显示） -->
          <div v-if="index > 0" class="logic-selector">
            <Button
              :type="condition.logic === 'AND' ? 'primary' : 'default'"
              size="small"
              @click="condition.logic = 'AND'"
            >
              AND
            </Button>
            <Button
              :type="condition.logic === 'OR' ? 'primary' : 'default'"
              size="small"
              style="margin-left: 4px"
              @click="condition.logic = 'OR'"
            >
              OR
            </Button>
          </div>

          <!-- 分组条件 -->
          <Card v-if="condition.type === 'group'" size="small" class="group-card">
            <template #title>
              <Space :size="8">
                <Tag color="blue">条件分组</Tag>
                <Button
                  :type="condition.logic === 'AND' ? 'primary' : 'default'"
                  size="small"
                  @click="condition.logic = 'AND'"
                >
                  AND
                </Button>
                <Button
                  :type="condition.logic === 'OR' ? 'primary' : 'default'"
                  size="small"
                  @click="condition.logic = 'OR'"
                >
                  OR
                </Button>
              </Space>
            </template>
            <template #extra>
              <Button
                size="small"
                danger
                shape="circle"
                @click="removeCondition(index)"
              >
                <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
              </Button>
            </template>

            <!-- 分组内的条件 -->
            <Space direction="vertical" style="width: 100%">
              <Row
                v-for="(subCondition, subIndex) in condition.conditions"
                :key="subIndex"
                :gutter="8"
                align="middle"
              >
                <!-- 逻辑符 -->
                <Col :span="2">
                  <Select
                    v-if="subIndex > 0"
                    v-model:value="subCondition.logic"
                    :options="logicOptions"
                    size="small"
                    style="width: 100%"
                  />
                </Col>

                <!-- 字段 -->
                <Col :span="6">
                  <Select
                    v-model:value="subCondition.field"
                    :options="fieldOptions"
                    placeholder="选择字段"
                    show-search
                    size="small"
                    style="width: 100%"
                  />
                </Col>

                <!-- 操作符 -->
                <Col :span="5">
                  <Select
                    v-model:value="subCondition.operator"
                    :options="operatorOptions"
                    placeholder="操作符"
                    size="small"
                    style="width: 100%"
                  />
                </Col>

                <!-- 值 -->
                <Col :span="6">
                  <Input
                    v-model:value="subCondition.value"
                    :placeholder="isNullOperator(subCondition.operator) ? '无需输入' : '输入值'"
                    :disabled="isNullOperator(subCondition.operator)"
                    size="small"
                  />
                </Col>

                <!-- 值类型 -->
                <Col :span="3">
                  <Select
                    v-model:value="subCondition.valueType"
                    :options="valueTypeOptions"
                    size="small"
                    style="width: 100%"
                  />
                </Col>

                <!-- 删除 -->
                <Col :span="2" style="text-align: center">
                  <Button
                    size="small"
                    danger
                    shape="circle"
                    @click="removeGroupCondition(condition, subIndex)"
                  >
                    <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
                  </Button>
                </Col>
              </Row>

              <Button
                size="small"
                type="dashed"
                block
                @click="addConditionToGroup(condition)"
              >
                <template #icon><IconifyIcon icon="ant-design:plus-outlined" /></template>
                添加条件到分组
              </Button>
            </Space>
          </Card>

          <!-- 普通条件 -->
          <Row v-else :gutter="8" align="middle" class="condition-grid">
            <!-- 逻辑符（第一个条件不显示） -->
            <Col :span="2">
              <Select
                v-if="index > 0"
                v-model:value="condition.logic"
                :options="logicOptions"
                size="small"
                style="width: 100%"
              />
            </Col>

            <!-- 字段 -->
            <Col :span="5">
              <Select
                v-model:value="condition.field"
                :options="fieldOptions"
                placeholder="选择字段"
                show-search
                size="small"
                style="width: 100%"
              />
            </Col>

            <!-- 操作符 -->
            <Col :span="5">
              <Select
                v-model:value="condition.operator"
                :options="operatorOptions"
                placeholder="操作符"
                size="small"
                style="width: 100%"
              />
            </Col>

            <!-- 值 -->
            <Col :span="7">
              <Input
                v-model:value="condition.value"
                :placeholder="isNullOperator(condition.operator) ? '无需输入' : '输入值'"
                :disabled="isNullOperator(condition.operator)"
                size="small"
              />
            </Col>

            <!-- 值类型 -->
            <Col :span="3">
              <Select
                v-model:value="condition.valueType"
                :options="valueTypeOptions"
                size="small"
                style="width: 100%"
              />
            </Col>

            <!-- 删除 -->
            <Col :span="2" style="text-align: center">
              <Button
                size="small"
                danger
                shape="circle"
                @click="removeCondition(index)"
              >
                <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
              </Button>
            </Col>
          </Row>
        </div>
      </Space>

      <!-- 空状态 -->
      <Empty
        v-else
        description="暂无 WHERE 条件，点击上方按钮添加"
      />
    </Card>

    <!-- SQL 预览 -->
    <Card v-if="showPreview" size="small" style="margin-top: 16px">
      <template #title>
        <Space :size="8" style="width: 100%; justify-content: space-between">
          <span>SQL 预览</span>
          <Button size="small" type="text" @click="copySQL">
            <template #icon><IconifyIcon icon="ant-design:copy-outlined" /></template>
            复制
          </Button>
        </Space>
      </template>
      <div style="border: 1px solid #d9d9d9; border-radius: 4px; overflow: hidden;">
        <pre style="background: #f5f5f5; padding: 12px; overflow-x: auto; margin: 0; font-family: 'Courier New', Consolas, monospace; font-size: 13px; line-height: 1.6; color: #333;">{{ generatedSQL }}</pre>
      </div>
    </Card>
  </div>
</template>

<style scoped>
.where-builder {
  width: 100%;
}

.condition-item {
  margin-bottom: 12px;
}

.logic-selector {
  margin-bottom: 8px;
}

.group-card {
  margin-left: 24px;
  border-left: 3px solid #1890ff;
}

.condition-grid {
  padding: 8px;
  background: #fafafa;
  border-radius: 4px;
}
</style>
