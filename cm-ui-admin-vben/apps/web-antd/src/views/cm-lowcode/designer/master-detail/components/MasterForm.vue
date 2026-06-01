<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 主表设计组件
 * 配置主从表的主表字段
 */
import { ref, computed } from 'vue'
import { IconifyIcon } from '@vben/icons'
import type { FieldSchema, FormLayout } from '../../../shared/types/form'

defineOptions({ name: 'CmMasterForm' })

const props = defineProps<{
  title?: string
  fields: FieldSchema[]
  layout?: FormLayout
}>()

const emit = defineEmits<{
  (e: 'update:title', title: string): void
  (e: 'update:fields', fields: FieldSchema[]): void
  (e: 'update:layout', layout: FormLayout): void
  (e: 'add-field'): void
  (e: 'edit-field', field: FieldSchema, index: number): void
  (e: 'remove-field', index: number): void
}>()

// 布局类型选项
const layoutTypes = [
  { value: 'horizontal', label: '水平' },
  { value: 'vertical', label: '垂直' },
  { value: 'inline', label: '行内' },
]

// 栅格列数选项
const columnOptions = [
  { value: 1, label: '1列' },
  { value: 2, label: '2列' },
  { value: 3, label: '3列' },
  { value: 4, label: '4列' },
]

// 更新布局
function updateLayout(key: string, value: any) {
  const newLayout = { ...(props.layout || { type: 'horizontal', labelWidth: 100, columns: 2 }) }
  ;(newLayout as any)[key] = value
  emit('update:layout', newLayout)
}

// 移动字段
function moveField(fromIndex: number, direction: 'up' | 'down') {
  const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1
  if (toIndex < 0 || toIndex >= props.fields.length) return

  const newFields = [...props.fields]
  const [removed] = newFields.splice(fromIndex, 1)
  newFields.splice(toIndex, 0, removed)
  emit('update:fields', newFields)
}
</script>

<template>
  <div class="master-form">
    <div class="panel-header">
      <span class="panel-title">主表配置</span>
    </div>

    <div class="panel-content">
      <!-- 基本设置 -->
      <a-form layout="vertical" size="small">
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item label="主表标题">
              <a-input
                :value="title"
                placeholder="主表信息"
                @change="(e: any) => emit('update:title', e.target.value)"
              />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="布局类型">
              <a-select
                :value="layout?.type || 'horizontal'"
                :options="layoutTypes"
                @change="(v: any) => updateLayout('type', v)"
              />
            </a-form-item>
          </a-col>
          <a-col :span="4">
            <a-form-item label="标签宽度">
              <a-input-number
                :value="layout?.labelWidth || 100"
                :min="60"
                :max="200"
                style="width: 100%"
                @change="(v: any) => updateLayout('labelWidth', v)"
              />
            </a-form-item>
          </a-col>
          <a-col :span="4">
            <a-form-item label="列数">
              <a-select
                :value="layout?.columns || 2"
                :options="columnOptions"
                @change="(v: any) => updateLayout('columns', v)"
              />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>

      <!-- 字段列表 -->
      <div class="field-list-header">
        <span>字段列表 ({{ fields.length }})</span>
        <a-button type="primary" size="small" @click="emit('add-field')">
          <template #icon><IconifyIcon icon="lucide:plus" /></template>
          添加字段
        </a-button>
      </div>

      <a-table
        :data-source="fields"
        :pagination="false"
        size="small"
        :row-key="(r: any) => r.field"
      >
        <a-table-column title="字段名" dataIndex="field" width="120" />
        <a-table-column title="标签" dataIndex="label" width="100" />
        <a-table-column title="类型" dataIndex="type" width="80" />
        <a-table-column title="必填" dataIndex="required" width="60">
          <template #default="{ record }">
            <a-tag v-if="record.required" color="red">是</a-tag>
            <span v-else>-</span>
          </template>
        </a-table-column>
        <a-table-column title="栅格" dataIndex="span" width="60">
          <template #default="{ record }">
            {{ record.span || 24 }}
          </template>
        </a-table-column>
        <a-table-column title="操作" width="120">
          <template #default="{ record, index }">
            <a-space>
              <a-button
                type="text"
                size="small"
                @click="emit('edit-field', record, index)"
              >
                <IconifyIcon icon="lucide:edit" />
              </a-button>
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
                @click="emit('remove-field', index)"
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
.master-form {
  background: #fff;
  border-radius: 6px;
  border: 1px solid #e8e8e8;
}

.panel-header {
  padding: 12px 16px;
  border-bottom: 1px solid #e8e8e8;
}

.panel-title {
  font-weight: 500;
}

.panel-content {
  padding: 16px;
}

.field-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 16px 0 12px;
  padding-top: 16px;
  border-top: 1px dashed #e8e8e8;
}
</style>
