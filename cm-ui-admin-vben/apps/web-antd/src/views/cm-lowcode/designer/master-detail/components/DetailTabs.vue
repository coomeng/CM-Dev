<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 从表Tab设计组件
 * 配置主从表的从表
 */
import { ref } from 'vue'
import { IconifyIcon } from '@vben/icons'
import type { DetailConfig, DetailColumnSchema } from '../../../shared/types/master-detail'

defineOptions({ name: 'CmDetailTabs' })

const props = defineProps<{
  details: DetailConfig[]
}>()

const emit = defineEmits<{
  (e: 'update:details', details: DetailConfig[]): void
  (e: 'add-detail'): void
  (e: 'remove-detail', index: number): void
}>()

// 当前编辑的从表索引
const activeDetailIndex = ref(0)

// 列类型选项
const columnTypes = [
  { value: 'input', label: '文本输入' },
  { value: 'inputNumber', label: '数字输入' },
  { value: 'select', label: '下拉选择' },
  { value: 'date', label: '日期' },
  { value: 'datetime', label: '日期时间' },
  { value: 'text', label: '纯文本' },
  { value: 'number', label: '数字' },
]

// 更新从表属性
function updateDetail(index: number, key: string, value: any) {
  const newDetails = [...props.details]
  ;(newDetails[index] as any)[key] = value
  emit('update:details', newDetails)
}

// 添加列
function addColumn(detailIndex: number) {
  const newDetails = [...props.details]
  if (!newDetails[detailIndex].columns) {
    newDetails[detailIndex].columns = []
  }
  newDetails[detailIndex].columns.push({
    field: `field_${Date.now()}`,
    title: '新列',
    type: 'input',
    width: 120,
  })
  emit('update:details', newDetails)
}

// 更新列
function updateColumn(detailIndex: number, colIndex: number, key: string, value: any) {
  const newDetails = [...props.details]
  ;(newDetails[detailIndex].columns[colIndex] as any)[key] = value
  emit('update:details', newDetails)
}

// 删除列
function removeColumn(detailIndex: number, colIndex: number) {
  const newDetails = [...props.details]
  newDetails[detailIndex].columns.splice(colIndex, 1)
  emit('update:details', newDetails)
}

// 移动列
function moveColumn(detailIndex: number, colIndex: number, direction: 'up' | 'down') {
  const toIndex = direction === 'up' ? colIndex - 1 : colIndex + 1
  const columns = props.details[detailIndex].columns
  if (toIndex < 0 || toIndex >= columns.length) return

  const newDetails = [...props.details]
  const [removed] = newDetails[detailIndex].columns.splice(colIndex, 1)
  newDetails[detailIndex].columns.splice(toIndex, 0, removed)
  emit('update:details', newDetails)
}
</script>

<template>
  <div class="detail-tabs">
    <div class="panel-header">
      <span class="panel-title">从表配置</span>
      <a-button type="primary" size="small" @click="emit('add-detail')">
        <template #icon><IconifyIcon icon="lucide:plus" /></template>
        添加从表
      </a-button>
    </div>

    <div class="panel-content">
      <a-tabs v-if="details.length" v-model:activeKey="activeDetailIndex" type="editable-card" hide-add>
        <a-tab-pane
          v-for="(detail, index) in details"
          :key="index"
          :tab="detail.title || `从表${index + 1}`"
          :closable="details.length > 1"
        >
          <!-- 从表基本设置 -->
          <a-form layout="vertical" size="small">
            <a-row :gutter="16">
              <a-col :span="6">
                <a-form-item label="从表标识">
                  <a-input
                    :value="detail.key"
                    @change="(e: any) => updateDetail(index, 'key', e.target.value)"
                  />
                </a-form-item>
              </a-col>
              <a-col :span="6">
                <a-form-item label="从表标题">
                  <a-input
                    :value="detail.title"
                    @change="(e: any) => updateDetail(index, 'title', e.target.value)"
                  />
                </a-form-item>
              </a-col>
              <a-col :span="6">
                <a-form-item label="关联字段">
                  <a-input
                    :value="detail.relationField"
                    placeholder="如: orderId"
                    @change="(e: any) => updateDetail(index, 'relationField', e.target.value)"
                  />
                </a-form-item>
              </a-col>
              <a-col :span="6">
                <a-form-item label="可编辑">
                  <a-switch
                    :checked="detail.editable"
                    @change="(v: boolean) => updateDetail(index, 'editable', v)"
                  />
                </a-form-item>
              </a-col>
            </a-row>
          </a-form>

          <!-- 列配置 -->
          <div class="column-list-header">
            <span>列配置 ({{ detail.columns?.length || 0 }})</span>
            <a-button type="primary" size="small" @click="addColumn(index)">
              <template #icon><IconifyIcon icon="lucide:plus" /></template>
              添加列
            </a-button>
          </div>

          <a-table
            :data-source="detail.columns || []"
            :pagination="false"
            size="small"
            :row-key="(r: any) => r.field"
          >
            <a-table-column title="字段" dataIndex="field" width="100">
              <template #default="{ record, index: colIndex }">
                <a-input
                  :value="record.field"
                  size="small"
                  @change="(e: any) => updateColumn(index, colIndex, 'field', e.target.value)"
                />
              </template>
            </a-table-column>
            <a-table-column title="标题" dataIndex="title" width="100">
              <template #default="{ record, index: colIndex }">
                <a-input
                  :value="record.title"
                  size="small"
                  @change="(e: any) => updateColumn(index, colIndex, 'title', e.target.value)"
                />
              </template>
            </a-table-column>
            <a-table-column title="类型" dataIndex="type" width="100">
              <template #default="{ record, index: colIndex }">
                <a-select
                  :value="record.type"
                  size="small"
                  style="width: 100%"
                  :options="columnTypes"
                  @change="(v: any) => updateColumn(index, colIndex, 'type', v)"
                />
              </template>
            </a-table-column>
            <a-table-column title="宽度" dataIndex="width" width="70">
              <template #default="{ record, index: colIndex }">
                <a-input-number
                  :value="record.width"
                  size="small"
                  :min="50"
                  style="width: 100%"
                  @change="(v: any) => updateColumn(index, colIndex, 'width', v)"
                />
              </template>
            </a-table-column>
            <a-table-column title="必填" dataIndex="required" width="50">
              <template #default="{ record, index: colIndex }">
                <a-checkbox
                  :checked="record.required"
                  @change="(e: any) => updateColumn(index, colIndex, 'required', e.target.checked)"
                />
              </template>
            </a-table-column>
            <a-table-column title="操作" width="100">
              <template #default="{ index: colIndex }">
                <a-space>
                  <a-button
                    type="text"
                    size="small"
                    :disabled="colIndex === 0"
                    @click="moveColumn(index, colIndex, 'up')"
                  >
                    <IconifyIcon icon="lucide:arrow-up" />
                  </a-button>
                  <a-button
                    type="text"
                    size="small"
                    :disabled="colIndex === (detail.columns?.length || 0) - 1"
                    @click="moveColumn(index, colIndex, 'down')"
                  >
                    <IconifyIcon icon="lucide:arrow-down" />
                  </a-button>
                  <a-button
                    type="text"
                    size="small"
                    danger
                    @click="removeColumn(index, colIndex)"
                  >
                    <IconifyIcon icon="lucide:trash-2" />
                  </a-button>
                </a-space>
              </template>
            </a-table-column>
          </a-table>
        </a-tab-pane>

        <template #removeIcon>
          <IconifyIcon icon="lucide:x" @click.stop="emit('remove-detail', activeDetailIndex)" />
        </template>
      </a-tabs>

      <a-empty v-else description="暂无从表，请点击添加" />
    </div>
  </div>
</template>

<style scoped>
.detail-tabs {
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
  padding: 16px;
}

.column-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 16px 0 12px;
  padding-top: 16px;
  border-top: 1px dashed #e8e8e8;
}
</style>
