<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 动态表格组件
 * 根据Schema动态渲染表格
 */
import { ref, computed, watch } from 'vue'
import { IconifyIcon } from '@vben/icons'
import type { TableColumnSchema } from '../../shared/types/list'
import { getDictLabelSync } from '../../shared/utils/dictUtil'

defineOptions({ name: 'CmDynamicTable' })

const props = withDefaults(defineProps<{
  columns: TableColumnSchema[]
  dataSource: any[]
  rowKey?: string
  loading?: boolean
  pagination?: false | { current: number; pageSize: number; total: number }
  selection?: boolean
  bordered?: boolean
  size?: 'small' | 'middle' | 'large'
  scroll?: { x?: number | string; y?: number | string }
}>(), {
  rowKey: 'id',
  loading: false,
  selection: false,
  bordered: false,
  size: 'middle',
})

const emit = defineEmits<{
  (e: 'change', pagination: any, filters: any, sorter: any): void
  (e: 'selectionChange', keys: any[], rows: any[]): void
  (e: 'rowClick', record: any, index: number): void
}>()

// 选中的行
const selectedRowKeys = ref<any[]>([])
const selectedRows = ref<any[]>([])

// 计算表格列
const tableColumns = computed(() => {
  return props.columns.map(col => ({
    title: col.title,
    dataIndex: col.field,
    key: col.field,
    width: col.width,
    minWidth: col.minWidth,
    fixed: col.fixed,
    align: col.align || 'left',
    sorter: col.sortable,
    ellipsis: col.ellipsis,
    resizable: col.resizable,
    customRender: ({ text, record }: any) => renderCell(col, text, record),
  }))
})

// 渲染单元格
function renderCell(col: TableColumnSchema, value: any, record: any) {
  if (value === null || value === undefined) return '-'

  switch (col.type) {
    case 'number':
      return formatNumber(value)
    case 'date':
      return formatDate(value)
    case 'datetime':
      return formatDateTime(value)
    case 'time':
      return formatTime(value)
    case 'dict':
      return renderDict(value, col.dictType)
    case 'tag':
      return value
    case 'switch':
      return value ? '是' : '否'
    case 'image':
      return value
    case 'link':
      return value
    case 'progress':
      return `${value}%`
    default:
      return value
  }
}

// 格式化数字
function formatNumber(value: any): string {
  if (typeof value !== 'number') return String(value)
  return value.toLocaleString()
}

// 格式化日期
function formatDate(value: any): string {
  if (!value) return '-'
  const d = new Date(value)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// 格式化日期时间
function formatDateTime(value: any): string {
  if (!value) return '-'
  const d = new Date(value)
  return `${formatDate(value)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// 格式化时间
function formatTime(value: any): string {
  if (!value) return '-'
  const d = new Date(value)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
}

// 渲染字典
function renderDict(value: any, dictType?: string): string {
  if (!dictType) return String(value ?? '')
  return getDictLabelSync(dictType, value)
}

// 表格变化
function handleTableChange(pagination: any, filters: any, sorter: any) {
  emit('change', pagination, filters, sorter)
}

// 选择变化
function handleSelectionChange(keys: any[], rows: any[]) {
  selectedRowKeys.value = keys
  selectedRows.value = rows
  emit('selectionChange', keys, rows)
}

// 行点击
function handleRowClick(record: any, index: number) {
  emit('rowClick', record, index)
}

// 行选择配置
const rowSelection = computed(() => {
  if (!props.selection) return undefined
  return {
    selectedRowKeys: selectedRowKeys.value,
    onChange: handleSelectionChange,
  }
})

// 暴露方法
defineExpose({
  selectedRowKeys,
  selectedRows,
  clearSelection: () => {
    selectedRowKeys.value = []
    selectedRows.value = []
  },
})
</script>

<template>
  <a-table
    :columns="tableColumns"
    :data-source="dataSource"
    :row-key="rowKey"
    :loading="loading"
    :pagination="pagination"
    :row-selection="rowSelection"
    :bordered="bordered"
    :size="size"
    :scroll="scroll || { x: 'max-content' }"
    @change="handleTableChange"
  >
    <template #bodyCell="{ column, record, index }">
      <template v-if="column.type === 'image' && record[column.dataIndex]">
        <a-image
          :src="record[column.dataIndex]"
          :width="60"
          :height="60"
          style="object-fit: cover"
        />
      </template>
      <template v-else-if="column.type === 'link' && record[column.dataIndex]">
        <a :href="record[column.dataIndex]" target="_blank">
          {{ record[column.dataIndex] }}
        </a>
      </template>
      <template v-else-if="column.type === 'switch'">
        <a-tag :color="record[column.dataIndex] ? 'green' : 'red'">
          {{ record[column.dataIndex] ? '是' : '否' }}
        </a-tag>
      </template>
      <template v-else-if="column.type === 'tag'">
        <a-tag>{{ record[column.dataIndex] }}</a-tag>
      </template>
      <template v-else-if="column.type === 'progress'">
        <a-progress
          :percent="record[column.dataIndex]"
          size="small"
          :status="record[column.dataIndex] >= 100 ? 'success' : 'active'"
        />
      </template>
    </template>

    <template #emptyText>
      <a-empty description="暂无数据" />
    </template>
  </a-table>
</template>
