<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 设计画布
 * 拖拽布局画布
 */
import { ref, computed } from 'vue'
import { IconifyIcon } from '@vben/icons'
import type { FieldSchema } from '../../../shared/types/form'

defineOptions({ name: 'CmDesignCanvas' })

const props = defineProps<{
  fields: FieldSchema[]
  selectedField?: FieldSchema
  columns?: number
}>()

const emit = defineEmits<{
  (e: 'update:fields', fields: FieldSchema[]): void
  (e: 'select', field: FieldSchema): void
  (e: 'drop', field: any, index: number): void
}>()

// 拖拽相关
const dragOverIndex = ref(-1)

// 处理拖拽放置
function handleDrop(e: DragEvent, index: number) {
  e.preventDefault()
  dragOverIndex.value = -1

  const fieldData = e.dataTransfer?.getData('field')
  if (fieldData) {
    const field = JSON.parse(fieldData)
    emit('drop', field, index)
  }
}

// 拖拽进入
function handleDragOver(e: DragEvent, index: number) {
  e.preventDefault()
  dragOverIndex.value = index
}

// 拖拽离开
function handleDragLeave() {
  dragOverIndex.value = -1
}

// 选择字段
function selectField(field: FieldSchema) {
  emit('select', field)
}

// 移动字段
function moveField(fromIndex: number, toIndex: number) {
  if (fromIndex === toIndex) return
  const newFields = [...props.fields]
  const [removed] = newFields.splice(fromIndex, 1)
  newFields.splice(toIndex, 0, removed)
  emit('update:fields', newFields)
}

// 删除字段
function removeField(index: number) {
  const newFields = [...props.fields]
  newFields.splice(index, 1)
  emit('update:fields', newFields)
}

// 计算栅格样式
function getFieldStyle(field: FieldSchema) {
  const span = field.span || 24
  const cols = props.columns || 1
  const width = (span / 24) * 100
  return {
    width: `${width}%`,
  }
}

// 是否选中
function isSelected(field: FieldSchema) {
  return props.selectedField?.field === field.field
}
</script>

<template>
  <div class="design-canvas">
    <div class="canvas-header">
      <span class="canvas-title">设计区域</span>
      <span class="field-count">{{ fields.length }} 个字段</span>
    </div>

    <div
      class="canvas-content"
      @dragover.prevent
      @drop="handleDrop($event, fields.length)"
    >
      <div v-if="fields.length === 0" class="empty-canvas">
        <IconifyIcon icon="lucide:mouse-pointer-click" class="empty-icon" />
        <p>从左侧拖拽字段到此处</p>
      </div>

      <div v-else class="field-container">
        <div
          v-for="(field, index) in fields"
          :key="field.field"
          class="field-wrapper"
          :class="{
            selected: isSelected(field),
            'drag-over': dragOverIndex === index
          }"
          :style="getFieldStyle(field)"
          draggable="true"
          @click="selectField(field)"
          @dragover="handleDragOver($event, index)"
          @dragleave="handleDragLeave"
          @drop.stop="handleDrop($event, index)"
        >
          <div class="field-content">
            <div class="field-label">
              <span v-if="field.required" class="required-mark">*</span>
              {{ field.label }}
            </div>
            <div class="field-preview">
              <a-input
                v-if="field.type === 'input'"
                :placeholder="field.placeholder"
                disabled
              />
              <a-textarea
                v-else-if="field.type === 'textarea'"
                :placeholder="field.placeholder"
                :rows="2"
                disabled
              />
              <a-input-number
                v-else-if="field.type === 'number'"
                :placeholder="field.placeholder"
                disabled
                style="width: 100%"
              />
              <a-select
                v-else-if="field.type === 'select' || field.type === 'multiSelect'"
                :placeholder="field.placeholder"
                disabled
                style="width: 100%"
              />
              <a-radio-group
                v-else-if="field.type === 'radio'"
                disabled
              >
                <a-radio :value="1">选项1</a-radio>
                <a-radio :value="2">选项2</a-radio>
              </a-radio-group>
              <a-checkbox-group
                v-else-if="field.type === 'checkbox'"
                disabled
              >
                <a-checkbox :value="1">选项1</a-checkbox>
                <a-checkbox :value="2">选项2</a-checkbox>
              </a-checkbox-group>
              <a-switch
                v-else-if="field.type === 'switch'"
                disabled
              />
              <a-date-picker
                v-else-if="field.type === 'date'"
                :placeholder="field.placeholder"
                disabled
                style="width: 100%"
              />
              <a-input
                v-else
                :placeholder="field.placeholder || field.type"
                disabled
              />
            </div>
          </div>

          <div class="field-actions">
            <a-button type="text" size="small" @click.stop="removeField(index)">
              <IconifyIcon icon="lucide:x" />
            </a-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.design-canvas {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

.canvas-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #e8e8e8;

  .canvas-title {
    font-weight: 500;
    font-size: 14px;
  }

  .field-count {
    color: #999;
    font-size: 12px;
  }
}

.canvas-content {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
}

.empty-canvas {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #999;
  border: 2px dashed #d9d9d9;
  border-radius: 8px;
  background: #fff;

  .empty-icon {
    font-size: 48px;
    margin-bottom: 16px;
    opacity: 0.5;
  }
}

.field-container {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.field-wrapper {
  position: relative;
  padding: 12px;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: #1890ff;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

    .field-actions {
      opacity: 1;
    }
  }

  &.selected {
    border-color: #1890ff;
    box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
  }

  &.drag-over {
    border-color: #52c41a;
    background: #f6ffed;
  }
}

.field-content {
  .field-label {
    margin-bottom: 8px;
    font-size: 13px;
    color: #333;

    .required-mark {
      color: #ff4d4f;
      margin-right: 4px;
    }
  }
}

.field-actions {
  position: absolute;
  top: 4px;
  right: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}
</style>
