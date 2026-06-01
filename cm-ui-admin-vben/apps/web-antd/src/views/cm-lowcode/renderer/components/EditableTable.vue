<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 可编辑子表组件
 * 在表单中嵌入可增删改的表格
 */
import { ref, computed, watch } from 'vue'
import { message, Space } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import DynamicField from './DynamicField.vue'
import type { FormFieldSchema } from '../../shared/types/form'

defineOptions({ name: 'CmLowcodeEditableTable' })

export interface SubTableColumn {
  field: string
  label: string
  type: string
  width?: number | string
  required?: boolean
  options?: any[]
  dataSource?: any
  props?: Record<string, any>
  formula?: string
}

export interface SubTableSchema {
  field: string
  label?: string
  columns: SubTableColumn[]
  maxRows?: number
  minRows?: number
  showIndex?: boolean
  summaryFields?: string[]
}

const props = withDefaults(defineProps<{
  schema: SubTableSchema
  value?: any[]
  disabled?: boolean
  formData?: Record<string, any>
}>(), {
  value: () => [],
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:value', value: any[]): void
}>()

const rows = ref<any[]>([])

watch(() => props.value, (val) => {
  rows.value = Array.isArray(val) && val.length > 0 ? [...val] : [createEmptyRow()]
}, { immediate: true, deep: true })

function createEmptyRow(): Record<string, any> {
  const row: Record<string, any> = { _key: Date.now() + Math.random() }
  props.schema.columns.forEach(col => {
    row[col.field] = undefined
  })
  return row
}

function addRow() {
  if (props.schema.maxRows && rows.value.length >= props.schema.maxRows) {
    message.warning(`最多添加 ${props.schema.maxRows} 行`)
    return
  }
  rows.value.push(createEmptyRow())
  emitChange()
}

function removeRow(index: number) {
  if (props.schema.minRows && rows.value.length <= props.schema.minRows) {
    message.warning(`至少保留 ${props.schema.minRows} 行`)
    return
  }
  rows.value.splice(index, 1)
  emitChange()
}

function handleCellChange(rowIndex: number, field: string, value: any) {
  rows.value[rowIndex][field] = value
  // 执行行内公式
  evalRowFormulas(rowIndex)
  emitChange()
}

function evalRowFormulas(rowIndex: number) {
  const row = rows.value[rowIndex]
  props.schema.columns.forEach(col => {
    if (col.formula) {
      try {
        const fn = new Function('row', 'formData', `with(row) { return ${col.formula} }`)
        row[col.field] = fn(row, props.formData || {})
      } catch (_) { /* 公式计算失败忽略 */ }
    }
  })
}

function emitChange() {
  const cleaned = rows.value.map(row => {
    const r: Record<string, any> = {}
    props.schema.columns.forEach(col => {
      r[col.field] = row[col.field]
    })
    return r
  })
  emit('update:value', cleaned)
}

// 汇总行
const summaryRow = computed(() => {
  if (!props.schema.summaryFields?.length) return null
  const summary: Record<string, any> = {}
  props.schema.summaryFields.forEach(field => {
    summary[field] = rows.value.reduce((sum, row) => {
      const val = Number(row[field])
      return sum + (isNaN(val) ? 0 : val)
    }, 0)
  })
  return summary
})

// 将 SubTableColumn 转为 DynamicField 需要的 FormFieldSchema
function toFieldSchema(col: SubTableColumn): FormFieldSchema {
  return {
    field: col.field,
    label: col.label,
    type: col.type || 'input',
    required: col.required,
    options: col.options,
    dataSource: col.dataSource,
    props: col.props,
  } as FormFieldSchema
}
</script>

<template>
  <div class="editable-table">
    <div class="editable-table-header">
      <span v-if="schema.label" class="editable-table-title">{{ schema.label }}</span>
      <a-button
        v-if="!disabled"
        type="dashed"
        size="small"
        @click="addRow"
      >
        <template #icon><IconifyIcon icon="lucide:plus" /></template>
        添加行
      </a-button>
    </div>

    <a-table
      :data-source="rows"
      :pagination="false"
      :row-key="(r: any) => r._key || Math.random()"
      size="small"
      bordered
      :scroll="{ x: 'max-content' }"
    >
      <!-- 序号列 -->
      <a-table-column v-if="schema.showIndex" title="#" :width="50" align="center">
        <template #default="{ index }">{{ index + 1 }}</template>
      </a-table-column>

      <!-- 数据列 -->
      <a-table-column
        v-for="col in schema.columns"
        :key="col.field"
        :title="col.label"
        :width="col.width || 150"
        :data-index="col.field"
      >
        <template #default="{ record, index }">
          <template v-if="col.formula">
            <span>{{ record[col.field] ?? '-' }}</span>
          </template>
          <template v-else>
            <DynamicField
              :schema="toFieldSchema(col)"
              :value="record[col.field]"
              :disabled="disabled"
              :form-data="record"
              @update:value="handleCellChange(index, col.field, $event)"
            />
          </template>
        </template>
      </a-table-column>

      <!-- 操作列 -->
      <a-table-column v-if="!disabled" title="操作" :width="60" align="center" fixed="right">
        <template #default="{ index }">
          <a-button type="link" danger size="small" @click="removeRow(index)">
            <IconifyIcon icon="lucide:trash-2" />
          </a-button>
        </template>
      </a-table-column>

      <!-- 汇总行 -->
      <template v-if="summaryRow" #summary>
        <a-table-summary-row>
          <a-table-summary-cell v-if="schema.showIndex" :index="0">合计</a-table-summary-cell>
          <a-table-summary-cell
            v-for="(col, ci) in schema.columns"
            :key="col.field"
            :index="schema.showIndex ? ci + 1 : ci"
          >
            <strong v-if="summaryRow[col.field] !== undefined">
              {{ summaryRow[col.field] }}
            </strong>
          </a-table-summary-cell>
          <a-table-summary-cell v-if="!disabled" />
        </a-table-summary-row>
      </template>
    </a-table>
  </div>
</template>

<style scoped>
.editable-table {
  width: 100%;
}

.editable-table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.editable-table-title {
  font-weight: 500;
  font-size: 14px;
}

:deep(.ant-table-cell) {
  padding: 4px 8px !important;

  .ant-input,
  .ant-input-number,
  .ant-select .ant-select-selector,
  .ant-picker {
    border: none !important;
    box-shadow: none !important;
    background: transparent !important;
  }
  .ant-input-number {
    background: transparent !important;
  }
  .ant-input:focus,
  .ant-input-number-focused,
  .ant-select-focused .ant-select-selector {
    border: none !important;
    box-shadow: none !important;
  }
}

:deep(.dynamic-field) {
  margin: 0;
}
</style>
