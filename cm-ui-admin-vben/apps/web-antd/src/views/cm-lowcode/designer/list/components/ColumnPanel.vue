<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 列配置面板
 * 配置表格列
 */
import { ref } from 'vue'
import { IconifyIcon } from '@vben/icons'
import type { TableColumnSchema } from '../../../shared/types/list'

defineOptions({ name: 'CmColumnPanel' })

const props = defineProps<{
  columns: TableColumnSchema[]
}>()

const emit = defineEmits<{
  (e: 'update:columns', columns: TableColumnSchema[]): void
  (e: 'add'): void
  (e: 'remove', index: number): void
}>()

// 列类型选项
const columnTypes = [
  { value: 'text', label: '文本' },
  { value: 'number', label: '数字' },
  { value: 'date', label: '日期' },
  { value: 'datetime', label: '日期时间' },
  { value: 'dict', label: '字典' },
  { value: 'tag', label: '标签' },
  { value: 'switch', label: '开关' },
  { value: 'image', label: '图片' },
  { value: 'link', label: '链接' },
]

// 对齐方式
const alignOptions = [
  { value: 'left', label: '左' },
  { value: 'center', label: '中' },
  { value: 'right', label: '右' },
]

// 固定位置
const fixedOptions = [
  { value: undefined, label: '不固定' },
  { value: 'left', label: '左侧' },
  { value: 'right', label: '右侧' },
]

// 更新列
function updateColumn(index: number, key: string, value: any) {
  const newColumns = [...props.columns]
  ;(newColumns[index] as any)[key] = value
  emit('update:columns', newColumns)
}

// 移动列
function moveColumn(fromIndex: number, direction: 'up' | 'down') {
  const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1
  if (toIndex < 0 || toIndex >= props.columns.length) return

  const newColumns = [...props.columns]
  const [removed] = newColumns.splice(fromIndex, 1)
  newColumns.splice(toIndex, 0, removed)
  emit('update:columns', newColumns)
}
</script>

<template>
  <div class="column-panel">
    <div class="panel-header">
      <span class="panel-title">表格列配置</span>
      <a-button type="primary" size="small" @click="emit('add')">
        <template #icon><IconifyIcon icon="lucide:plus" /></template>
        添加列
      </a-button>
    </div>

    <div class="panel-content">
      <a-table
        :data-source="columns"
        :pagination="false"
        size="small"
        :row-key="(r: any) => r.field"
        :scroll="{ x: 800 }"
      >
        <a-table-column title="字段" dataIndex="field" width="100" fixed="left">
          <template #default="{ record, index }">
            <a-input
              :value="record.field"
              size="small"
              @change="(e: any) => updateColumn(index, 'field', e.target.value)"
            />
          </template>
        </a-table-column>
        <a-table-column title="标题" dataIndex="title" width="100">
          <template #default="{ record, index }">
            <a-input
              :value="record.title"
              size="small"
              @change="(e: any) => updateColumn(index, 'title', e.target.value)"
            />
          </template>
        </a-table-column>
        <a-table-column title="类型" dataIndex="type" width="90">
          <template #default="{ record, index }">
            <a-select
              :value="record.type || 'text'"
              size="small"
              style="width: 100%"
              :options="columnTypes"
              @change="(v: any) => updateColumn(index, 'type', v)"
            />
          </template>
        </a-table-column>
        <a-table-column title="宽度" dataIndex="width" width="70">
          <template #default="{ record, index }">
            <a-input-number
              :value="record.width"
              size="small"
              :min="50"
              style="width: 100%"
              @change="(v: any) => updateColumn(index, 'width', v)"
            />
          </template>
        </a-table-column>
        <a-table-column title="对齐" dataIndex="align" width="70">
          <template #default="{ record, index }">
            <a-select
              :value="record.align || 'left'"
              size="small"
              style="width: 100%"
              :options="alignOptions"
              @change="(v: any) => updateColumn(index, 'align', v)"
            />
          </template>
        </a-table-column>
        <a-table-column title="固定" dataIndex="fixed" width="80">
          <template #default="{ record, index }">
            <a-select
              :value="record.fixed"
              size="small"
              style="width: 100%"
              :options="fixedOptions"
              allow-clear
              @change="(v: any) => updateColumn(index, 'fixed', v)"
            />
          </template>
        </a-table-column>
        <a-table-column title="排序" dataIndex="sortable" width="50">
          <template #default="{ record, index }">
            <a-checkbox
              :checked="record.sortable"
              @change="(e: any) => updateColumn(index, 'sortable', e.target.checked)"
            />
          </template>
        </a-table-column>
        <a-table-column title="操作" width="100" fixed="right">
          <template #default="{ index }">
            <a-space>
              <a-button
                type="text"
                size="small"
                :disabled="index === 0"
                @click="moveColumn(index, 'up')"
              >
                <IconifyIcon icon="lucide:arrow-up" />
              </a-button>
              <a-button
                type="text"
                size="small"
                :disabled="index === columns.length - 1"
                @click="moveColumn(index, 'down')"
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
.column-panel {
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
