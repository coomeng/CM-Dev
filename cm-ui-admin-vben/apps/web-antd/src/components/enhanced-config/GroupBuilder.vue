<script lang="ts" setup>
/**
 * GroupBuilder GROUP BY分组构建器
 * 从 MG-A 系统迁移，适配 Ant Design Vue
 */
import { ref, computed, watch } from 'vue'
import { Card, Button, Space, Select, Input, Row, Col, Divider, Alert, message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import { generateGroupBy } from './utils/sql-generator'
import type { GroupByConfig, HavingCondition } from './utils/sql-generator'

defineOptions({ name: 'GroupBuilder' })

interface FieldOption {
  label: string
  value: string
  field?: string
  fieldLabel?: string
  fieldCode?: string
}

interface HavingItem extends HavingCondition {
  id?: string
}

const props = defineProps({
  modelValue: {
    type: Object as () => GroupByConfig,
    default: () => ({ fields: [], having: [] })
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
const groupConfig = ref<GroupByConfig & { having: HavingItem[] }>(
  props.modelValue || { fields: [], having: [] }
)
let havingIdCounter = 0

// 字段选项
const fieldOptions = computed(() => {
  return props.fields.map(f => {
    const label = f.label || f.fieldLabel || f.field || ''
    const value = f.value || f.fieldCode || f.field || ''
    const displayLabel = (label !== value) ? `${label}（${value}）` : label
    return { label: displayLabel, value }
  })
})

// HAVING 字段选项
const havingFieldOptions = computed(() => {
  return [
    { label: '* (所有记录)', value: '*' },
    ...fieldOptions.value
  ]
})

// 聚合函数选项
const aggregateOptions = [
  { label: 'COUNT - 计数', value: 'COUNT' },
  { label: 'SUM - 求和', value: 'SUM' },
  { label: 'AVG - 平均值', value: 'AVG' },
  { label: 'MAX - 最大值', value: 'MAX' },
  { label: 'MIN - 最小值', value: 'MIN' }
]

// 操作符选项
const operatorOptions = [
  { label: '=', value: '=' },
  { label: '!=', value: '!=' },
  { label: '>', value: '>' },
  { label: '>=', value: '>=' },
  { label: '<', value: '<' },
  { label: '<=', value: '<=' }
]

// 值类型选项
const valueTypeOptions = [
  { label: '数字', value: 'number' },
  { label: '字符', value: 'string' }
]

// 生成的 SQL
const generatedSQL = computed(() => {
  return generateGroupBy(groupConfig.value) || '-- 暂无分组'
})

// 添加 HAVING 条件
function addHaving() {
  if (!groupConfig.value.having) {
    groupConfig.value.having = []
  }
  groupConfig.value.having.push({
    id: `having_${havingIdCounter++}`,
    aggregate: 'COUNT',
    field: '',
    operator: '>',
    value: '',
    valueType: 'number'
  })
  emitChange()
}

// 移除 HAVING 条件
function removeHaving(index: number) {
  groupConfig.value.having.splice(index, 1)
  emitChange()
}

// 复制 SQL
function copySQL() {
  navigator.clipboard.writeText(generatedSQL.value)
  message.success('SQL 已复制到剪贴板')
}

// 触发变更
function emitChange() {
  emit('update:modelValue', groupConfig.value)
  emit('change', groupConfig.value)
}

// 监听变化
watch(groupConfig, () => {
  emitChange()
}, { deep: true })

// 监听 prop 变化
watch(() => props.modelValue, (newValue) => {
  if (newValue && JSON.stringify(newValue) !== JSON.stringify(groupConfig.value)) {
    groupConfig.value = { ...newValue, having: newValue.having || [] }
  }
}, { deep: true })

// 暴露方法
defineExpose({
  getConfig: () => groupConfig.value,
  setConfig: (value: GroupByConfig) => { groupConfig.value = { ...value, having: value.having || [] } },
  getSQL: () => generatedSQL.value,
  clear: () => {
    groupConfig.value = { fields: [], having: [] }
    emitChange()
  }
})
</script>

<template>
  <div class="group-builder">
    <Card size="small" title="GROUP BY 分组">
      <!-- 分组字段 -->
      <div style="margin-bottom: 16px">
        <div style="margin-bottom: 8px; font-weight: 500">分组字段</div>
        <Select
          v-model:value="groupConfig.fields"
          :options="fieldOptions"
          placeholder="选择分组字段"
          mode="multiple"
          show-search
          size="small"
          style="width: 100%"
        />
      </div>

      <!-- HAVING 条件 -->
      <Divider style="margin: 16px 0">HAVING 条件（可选）</Divider>

      <Space direction="vertical" style="width: 100%">
        <div
          v-for="(having, index) in groupConfig.having"
          :key="having.id || index"
          class="having-item"
        >
          <Row :gutter="12">
            <!-- 聚合函数 -->
            <Col :span="5">
              <Select
                v-model:value="having.aggregate"
                :options="aggregateOptions"
                placeholder="聚合函数"
                size="small"
                style="width: 100%"
              />
            </Col>

            <!-- 字段 -->
            <Col :span="6">
              <Select
                v-model:value="having.field"
                :options="havingFieldOptions"
                placeholder="字段（COUNT可选*）"
                show-search
                allow-clear
                size="small"
                style="width: 100%"
              />
            </Col>

            <!-- 操作符 -->
            <Col :span="4">
              <Select
                v-model:value="having.operator"
                :options="operatorOptions"
                placeholder="操作符"
                size="small"
                style="width: 100%"
              />
            </Col>

            <!-- 值 -->
            <Col :span="5">
              <Input
                v-model:value="having.value"
                placeholder="值"
                size="small"
              />
            </Col>

            <!-- 值类型 -->
            <Col :span="2">
              <Select
                v-model:value="having.valueType"
                :options="valueTypeOptions"
                size="small"
                style="width: 100%"
              />
            </Col>

            <!-- 删除按钮 -->
            <Col :span="2" style="text-align: center">
              <Button
                size="small"
                danger
                shape="circle"
                @click="removeHaving(index)"
              >
                <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
              </Button>
            </Col>
          </Row>
        </div>

        <Button
          size="small"
          type="dashed"
          block
          @click="addHaving"
        >
          <template #icon><IconifyIcon icon="ant-design:plus-outlined" /></template>
          添加 HAVING 条件
        </Button>
      </Space>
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

    <!-- 说明 -->
    <Alert type="info" show-icon style="margin-top: 16px">
      <template #message>
        GROUP BY 用于对查询结果进行分组统计，HAVING 用于过滤分组后的结果
      </template>
    </Alert>
  </div>
</template>

<style scoped>
.group-builder {
  width: 100%;
}

.having-item {
  padding: 8px;
  margin-bottom: 8px;
  background: #fafafa;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
}
</style>
