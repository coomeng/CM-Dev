<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 字段面板
 * 可拖拽的字段列表
 */
import { ref } from 'vue'
import { IconifyIcon } from '@vben/icons'

defineOptions({ name: 'CmFieldPanel' })

const emit = defineEmits<{
  (e: 'drag-start', field: FieldConfig): void
  (e: 'add-field', field: FieldConfig): void
}>()

interface FieldConfig {
  type: string
  label: string
  icon: string
  defaultProps?: Record<string, any>
}

// 字段分组
const fieldGroups = ref([
  {
    title: '基础字段',
    fields: [
      { type: 'input', label: '单行文本', icon: 'lucide:type' },
      { type: 'textarea', label: '多行文本', icon: 'lucide:align-left' },
      { type: 'number', label: '数字输入', icon: 'lucide:hash' },
      { type: 'select', label: '下拉选择', icon: 'lucide:chevron-down' },
      { type: 'multiSelect', label: '多选下拉', icon: 'lucide:list' },
      { type: 'radio', label: '单选框', icon: 'lucide:circle-dot' },
      { type: 'checkbox', label: '多选框', icon: 'lucide:check-square' },
      { type: 'switch', label: '开关', icon: 'lucide:toggle-left' },
    ],
  },
  {
    title: '高级字段',
    fields: [
      { type: 'date', label: '日期选择', icon: 'lucide:calendar' },
      { type: 'datetime', label: '日期时间', icon: 'lucide:calendar-clock' },
      { type: 'dateRange', label: '日期范围', icon: 'lucide:calendar-range' },
      { type: 'time', label: '时间选择', icon: 'lucide:clock' },
      { type: 'upload', label: '文件上传', icon: 'lucide:upload' },
      { type: 'image', label: '图片上传', icon: 'lucide:image' },
      { type: 'treeSelect', label: '树形选择', icon: 'lucide:git-branch' },
      { type: 'cascader', label: '级联选择', icon: 'lucide:layers' },
    ],
  },
  {
    title: '其他字段',
    fields: [
      { type: 'rate', label: '评分', icon: 'lucide:star' },
      { type: 'slider', label: '滑块', icon: 'lucide:sliders' },
      { type: 'color', label: '颜色选择', icon: 'lucide:palette' },
      { type: 'richText', label: '富文本', icon: 'lucide:file-text' },
    ],
  },
])

// 搜索关键字
const searchKeyword = ref('')

// 过滤字段
function filterFields(fields: FieldConfig[]) {
  if (!searchKeyword.value) return fields
  const keyword = searchKeyword.value.toLowerCase()
  return fields.filter(f =>
    f.label.toLowerCase().includes(keyword) ||
    f.type.toLowerCase().includes(keyword)
  )
}

// 拖拽开始
function handleDragStart(e: DragEvent, field: FieldConfig) {
  e.dataTransfer?.setData('field', JSON.stringify(field))
  emit('drag-start', field)
}

// 点击添加
function handleAddField(field: FieldConfig) {
  emit('add-field', field)
}
</script>

<template>
  <div class="field-panel">
    <div class="panel-header">
      <span class="panel-title">字段组件</span>
    </div>

    <div class="search-box">
      <a-input
        v-model:value="searchKeyword"
        placeholder="搜索字段"
        allow-clear
        size="small"
      >
        <template #prefix>
          <IconifyIcon icon="lucide:search" />
        </template>
      </a-input>
    </div>

    <div class="field-groups">
      <a-collapse :bordered="false" expand-icon-position="end">
        <a-collapse-panel
          v-for="group in fieldGroups"
          :key="group.title"
          :header="group.title"
        >
          <div class="field-list">
            <div
              v-for="field in filterFields(group.fields)"
              :key="field.type"
              class="field-item"
              draggable="true"
              @dragstart="handleDragStart($event, field)"
              @click="handleAddField(field)"
            >
              <IconifyIcon :icon="field.icon" class="field-icon" />
              <span class="field-label">{{ field.label }}</span>
            </div>
          </div>
        </a-collapse-panel>
      </a-collapse>
    </div>
  </div>
</template>

<style scoped lang="scss">
.field-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-right: 1px solid #e8e8e8;
}

.panel-header {
  padding: 12px 16px;
  border-bottom: 1px solid #e8e8e8;

  .panel-title {
    font-weight: 500;
    font-size: 14px;
  }
}

.search-box {
  padding: 8px 12px;
}

.field-groups {
  flex: 1;
  overflow-y: auto;
}

.field-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.field-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  background: #f5f5f5;
  border-radius: 4px;
  cursor: move;
  transition: all 0.2s;

  &:hover {
    background: #e6f4ff;
    border-color: #1890ff;
  }

  .field-icon {
    color: #666;
    font-size: 14px;
  }

  .field-label {
    font-size: 12px;
    color: #333;
  }
}
</style>
