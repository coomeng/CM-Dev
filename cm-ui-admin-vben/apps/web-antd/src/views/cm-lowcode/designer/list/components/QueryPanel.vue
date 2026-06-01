<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 查询条件面板
 * 配置列表查询条件
 */
import { ref, computed } from 'vue'
import { IconifyIcon } from '@vben/icons'
import type { QueryFieldSchema } from '../../../shared/types/list'

defineOptions({ name: 'CmQueryPanel' })

const props = defineProps<{
  fields: QueryFieldSchema[]
}>()

const emit = defineEmits<{
  (e: 'update:fields', fields: QueryFieldSchema[]): void
  (e: 'add'): void
  (e: 'edit', field: QueryFieldSchema, index: number): void
  (e: 'remove', index: number): void
}>()

// 字段类型选项
const fieldTypes = [
  { value: 'input', label: '文本输入' },
  { value: 'select', label: '下拉选择' },
  { value: 'date', label: '日期' },
  { value: 'dateRange', label: '日期范围' },
  { value: 'number', label: '数字' },
]

// 查询类型选项
const queryTypes = [
  { value: 'eq', label: '等于' },
  { value: 'like', label: '包含' },
  { value: 'gt', label: '大于' },
  { value: 'gte', label: '大于等于' },
  { value: 'lt', label: '小于' },
  { value: 'lte', label: '小于等于' },
  { value: 'in', label: '在...中' },
  { value: 'between', label: '区间' },
]

// 移动字段
function moveField(fromIndex: number, direction: 'up' | 'down') {
  const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1
  if (toIndex < 0 || toIndex >= props.fields.length) return

  const newFields = [...props.fields]
  const [removed] = newFields.splice(fromIndex, 1)
  newFields.splice(toIndex, 0, removed)
  emit('update:fields', newFields)
}

// 更新字段
function updateField(index: number, key: string, value: any) {
  const newFields = [...props.fields]
  ;(newFields[index] as any)[key] = value
  emit('update:fields', newFields)
}
</script>

<template>
  <div class="query-panel">
    <div class="panel-header">
      <span class="panel-title">查询条件</span>
      <a-button type="primary" size="small" @click="emit('add')">
        <template #icon><IconifyIcon icon="lucide:plus" /></template>
        添加
      </a-button>
    </div>

    <div class="panel-content">
      <a-table
        :data-source="fields"
        :pagination="false"
        size="small"
        :row-key="(r: any) => r.field"
      >
        <a-table-column title="字段名" dataIndex="field" width="120">
          <template #default="{ record, index }">
            <a-input
              :value="record.field"
              size="small"
              @change="(e: any) => updateField(index, 'field', e.target.value)"
            />
          </template>
        </a-table-column>
        <a-table-column title="标签" dataIndex="label" width="100">
          <template #default="{ record, index }">
            <a-input
              :value="record.label"
              size="small"
              @change="(e: any) => updateField(index, 'label', e.target.value)"
            />
          </template>
        </a-table-column>
        <a-table-column title="类型" dataIndex="type" width="100">
          <template #default="{ record, index }">
            <a-select
              :value="record.type"
              size="small"
              style="width: 100%"
              :options="fieldTypes"
              @change="(v: any) => updateField(index, 'type', v)"
            />
          </template>
        </a-table-column>
        <a-table-column title="查询方式" dataIndex="queryType" width="100">
          <template #default="{ record, index }">
            <a-select
              :value="record.queryType || 'eq'"
              size="small"
              style="width: 100%"
              :options="queryTypes"
              @change="(v: any) => updateField(index, 'queryType', v)"
            />
          </template>
        </a-table-column>
        <a-table-column title="操作" width="100">
          <template #default="{ index }">
            <a-space>
              <a-button
                type="text"
                size="small"
                :disabled="index === 0"
                @click="moveField(index, 'up')"
              >
                <IconifyIcon icon="lucide:arrow-up" />
              </a-button>
              <a-button
                type="text"
                size="small"
                :disabled="index === fields.length - 1"
                @click="moveField(index, 'down')"
              >
                <IconifyIcon icon="lucide:arrow-down" />
              </a-button>
              <a-button
                type="text"
                size="small"
                danger
                @click="emit('remove', index)"
              >
                <IconifyIcon icon="lucide:trash-2" />
              </a-button>
            </a-space>
          </template>
        </a-table-column>
      </a-table>
    </div>
  </div>
</template>

<style scoped>
.query-panel {
  background: #fff;
  border-radius: 6px;
  border: 1px solid #e8e8e8;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #e8e8e8;
}

.panel-title {
  font-weight: 500;
}

.panel-content {
  padding: 12px;
}
</style>
