<script lang="ts" setup>
/**
 * FieldDesigner 字段拖拽设计器
 * 从 MG-A 系统迁移，适配 Ant Design Vue
 *
 * 功能：
 * - 字段库选择
 * - 拖拽排序
 * - 属性编辑
 * - 配置导入/导出
 * - 预览功能
 */
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { Card, Button, Space, Divider, Modal, Input, Tabs, TabPane, Form, FormItem, Select, InputNumber, Switch, Row, Col, Tag, Empty, message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'

defineOptions({ name: 'FieldDesigner' })

interface FieldConfig {
  id: string
  field: string
  label: string
  component: string
  span?: number
  required?: boolean
  readonly?: boolean
  hidden?: boolean
  defaultValue?: any
  componentProps?: Record<string, any>
  rules?: any[]
}

const props = defineProps({
  modelValue: {
    type: Array as () => FieldConfig[],
    default: () => []
  },
  tableName: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue', 'save', 'change'])

// 字段列表
const fields = ref<FieldConfig[]>(props.modelValue || [])

// 当前选中的字段
const activeFieldId = ref('')
const activeField = computed(() => fields.value.find(f => f.id === activeFieldId.value) || null)

// 全屏状态
const isFullscreen = ref(false)

// 对话框
const importModalVisible = ref(false)
const importText = ref('')
const previewModalVisible = ref(false)
const previewData = ref<Record<string, any>>({})
const editModalVisible = ref(false)
const editingField = ref<FieldConfig | null>(null)

// 字段模板库
const fieldTemplates = [
  { type: 'input', label: '文本输入', icon: 'A', component: 'a-input' },
  { type: 'number', label: '数字输入', icon: '#', component: 'a-input-number' },
  { type: 'select', label: '下拉选择', icon: '▼', component: 'a-select' },
  { type: 'date', label: '日期选择', icon: '📅', component: 'a-date-picker' },
  { type: 'switch', label: '开关', icon: '◐', component: 'a-switch' },
  { type: 'textarea', label: '多行文本', icon: '≡', component: 'a-textarea' },
  { type: 'radio', label: '单选框', icon: '○', component: 'a-radio-group' },
  { type: 'checkbox', label: '复选框', icon: '☑', component: 'a-checkbox' }
]

// 生成唯一ID
function generateId() {
  return `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

// 添加字段
function addField(template: typeof fieldTemplates[0]) {
  const newField: FieldConfig = {
    id: generateId(),
    field: `field_${fields.value.length + 1}`,
    label: `${template.label}${fields.value.length + 1}`,
    component: template.component,
    span: 12,
    required: false,
    readonly: false,
    hidden: false,
    componentProps: {}
  }
  fields.value.push(newField)
  activeFieldId.value = newField.id
  emitChange()
}

// 删除字段
function deleteField(field: FieldConfig) {
  const index = fields.value.findIndex(f => f.id === field.id)
  if (index !== -1) {
    fields.value.splice(index, 1)
    if (activeFieldId.value === field.id) {
      activeFieldId.value = ''
    }
    emitChange()
  }
}

// 编辑字段
function editField(field: FieldConfig) {
  editingField.value = { ...field }
  editModalVisible.value = true
}

// 保存字段编辑
function saveFieldEdit() {
  if (!editingField.value) return
  const index = fields.value.findIndex(f => f.id === editingField.value!.id)
  if (index !== -1) {
    fields.value[index] = { ...editingField.value }
    emitChange()
  }
  editModalVisible.value = false
}

// 复制字段
function copyField(field: FieldConfig) {
  const newField: FieldConfig = {
    ...JSON.parse(JSON.stringify(field)),
    id: generateId(),
    field: `${field.field}_copy`,
    label: `${field.label} (复制)`
  }
  const index = fields.value.findIndex(f => f.id === field.id)
  fields.value.splice(index + 1, 0, newField)
  emitChange()
}

// 移动字段
function moveField(index: number, direction: 'up' | 'down') {
  const newIndex = direction === 'up' ? index - 1 : index + 1
  if (newIndex < 0 || newIndex >= fields.value.length) return
  const temp = fields.value[index]
  fields.value[index] = fields.value[newIndex]
  fields.value[newIndex] = temp
  emitChange()
}

// 触发变更
function emitChange() {
  emit('update:modelValue', [...fields.value])
  emit('change')
}

// 导入配置
function importConfig() {
  importText.value = ''
  importModalVisible.value = true
}

function handleImport() {
  try {
    const parsed = JSON.parse(importText.value)
    if (!Array.isArray(parsed)) {
      message.error('配置格式错误，应为字段数组')
      return
    }
    fields.value = parsed.map(f => ({
      ...f,
      id: f.id || generateId()
    }))
    importModalVisible.value = false
    emitChange()
    message.success(`导入成功，共 ${fields.value.length} 个字段`)
  } catch (e) {
    message.error('JSON 格式错误')
  }
}

// 导出配置
function exportConfig() {
  if (fields.value.length === 0) {
    message.warning('没有字段可导出')
    return
  }
  const json = JSON.stringify(fields.value, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `form-config-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
  message.success('配置已导出')
}

// 预览
function preview() {
  previewData.value = fields.value.reduce((acc, field) => {
    acc[field.field] = field.defaultValue || ''
    return acc
  }, {} as Record<string, any>)
  previewModalVisible.value = true
}

// 保存配置
function saveConfig() {
  if (fields.value.length === 0) {
    message.warning('请至少添加一个字段')
    return
  }
  const invalidFields = fields.value.filter(f => !f.field || !f.label)
  if (invalidFields.length > 0) {
    message.error('存在未完成配置的字段')
    return
  }
  emit('save', fields.value)
}

// 全屏切换
function toggleFullscreen() {
  isFullscreen.value = !isFullscreen.value
}

// ESC 退出全屏
function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && isFullscreen.value) {
    toggleFullscreen()
  }
}

// 监听外部变化
watch(() => props.modelValue, (newVal) => {
  if (newVal && JSON.stringify(newVal) !== JSON.stringify(fields.value)) {
    fields.value = [...newVal]
  }
}, { deep: true })

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
})

// 暴露方法
defineExpose({
  getFields: () => fields.value,
  setFields: (newFields: FieldConfig[]) => { fields.value = newFields },
  clear: () => { fields.value = []; activeFieldId.value = '' },
  export: exportConfig,
  import: importConfig
})
</script>

<template>
  <div class="field-designer" :class="{ 'is-fullscreen': isFullscreen }">
    <Card title="字段拖拽设计器" size="small">
      <template #extra>
        <Space :size="8">
          <Button size="small" @click="importConfig">
            <template #icon><IconifyIcon icon="ant-design:download-outlined" /></template>
            导入
          </Button>
          <Button size="small" @click="exportConfig">
            <template #icon><IconifyIcon icon="ant-design:upload-outlined" /></template>
            导出
          </Button>
          <Button size="small" @click="preview">
            <template #icon><IconifyIcon icon="ant-design:eye-outlined" /></template>
            预览
          </Button>
          <Button size="small" type="primary" @click="saveConfig">
            <template #icon><IconifyIcon icon="ant-design:save-outlined" /></template>
            保存
          </Button>
          <Divider type="vertical" />
          <Button size="small" @click="toggleFullscreen">
            <template #icon>
              <IconifyIcon v-if="isFullscreen" icon="ant-design:fullscreen-exit-outlined" />
              <IconifyIcon v-else icon="ant-design:fullscreen-outlined" />
            </template>
            {{ isFullscreen ? '退出全屏' : '全屏' }}
          </Button>
        </Space>
      </template>

      <Row :gutter="16" class="designer-layout">
        <!-- 左侧：字段库 -->
        <Col :span="5">
          <Card size="small" title="字段库" class="panel">
            <div class="field-library">
              <div
                v-for="template in fieldTemplates"
                :key="template.type"
                class="field-template"
                @click="addField(template)"
              >
                <span class="template-icon">{{ template.icon }}</span>
                <span class="template-label">{{ template.label }}</span>
                <IconifyIcon icon="ant-design:plus-outlined" class="template-add" />
              </div>
            </div>
          </Card>
        </Col>

        <!-- 中间：设计画布 -->
        <Col :span="12">
          <Card size="small" title="设计画布" class="panel">
            <div class="form-canvas">
              <Empty v-if="fields.length === 0" description="点击左侧字段添加到画布" />
              <div v-else class="canvas-fields">
                <div
                  v-for="(field, index) in fields"
                  :key="field.id"
                  class="canvas-field"
                  :class="{ active: activeFieldId === field.id }"
                  @click="activeFieldId = field.id"
                >
                  <div class="field-header">
                    <IconifyIcon icon="ant-design:holder-outlined" class="drag-handle" />
                    <Tag :color="field.required ? 'red' : 'default'" size="small">
                      {{ field.component.replace('a-', '') }}
                    </Tag>
                    <span class="field-label">{{ field.label }}</span>
                    <span class="field-name">({{ field.field }})</span>
                  </div>
                  <div class="field-actions">
                    <Button size="small" type="text" :disabled="index === 0" @click.stop="moveField(index, 'up')">↑</Button>
                    <Button size="small" type="text" :disabled="index === fields.length - 1" @click.stop="moveField(index, 'down')">↓</Button>
                    <Button size="small" type="text" @click.stop="editField(field)">
                      <template #icon><IconifyIcon icon="ant-design:edit-outlined" /></template>
                    </Button>
                    <Button size="small" type="text" @click.stop="copyField(field)">
                      <template #icon><IconifyIcon icon="ant-design:copy-outlined" /></template>
                    </Button>
                    <Button size="small" type="text" danger @click.stop="deleteField(field)">
                      <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </Col>

        <!-- 右侧：属性面板 -->
        <Col :span="7">
          <Card size="small" title="属性配置" class="panel">
            <div v-if="activeField" class="field-properties">
              <Form :label-col="{ span: 8 }" :wrapper-col="{ span: 16 }" size="small">
                <FormItem label="字段名">
                  <Input v-model:value="activeField.field" @change="emitChange" />
                </FormItem>
                <FormItem label="标签">
                  <Input v-model:value="activeField.label" @change="emitChange" />
                </FormItem>
                <FormItem label="组件">
                  <Select v-model:value="activeField.component" @change="emitChange">
                    <Select.Option v-for="t in fieldTemplates" :key="t.component" :value="t.component">
                      {{ t.label }}
                    </Select.Option>
                  </Select>
                </FormItem>
                <FormItem label="栅格宽度">
                  <InputNumber v-model:value="activeField.span" :min="1" :max="24" @change="emitChange" />
                </FormItem>
                <FormItem label="必填">
                  <Switch v-model:checked="activeField.required" @change="emitChange" />
                </FormItem>
                <FormItem label="只读">
                  <Switch v-model:checked="activeField.readonly" @change="emitChange" />
                </FormItem>
                <FormItem label="隐藏">
                  <Switch v-model:checked="activeField.hidden" @change="emitChange" />
                </FormItem>
                <FormItem label="默认值">
                  <Input v-model:value="activeField.defaultValue" @change="emitChange" />
                </FormItem>
              </Form>
            </div>
            <Empty v-else description="请选择一个字段" />
          </Card>
        </Col>
      </Row>
    </Card>

    <!-- 导入对话框 -->
    <Modal v-model:open="importModalVisible" title="导入配置" @ok="handleImport">
      <Input.TextArea v-model:value="importText" :rows="15" placeholder="请粘贴 JSON 配置" />
    </Modal>

    <!-- 预览对话框 -->
    <Modal v-model:open="previewModalVisible" title="表单预览" width="800px" :footer="null">
      <Tabs>
        <TabPane key="form" tab="表单预览">
          <Form :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
            <Row :gutter="16">
              <Col v-for="field in fields" :key="field.id" :span="field.span || 12" v-show="!field.hidden">
                <FormItem :label="field.label" :required="field.required">
                  <Input v-if="field.component === 'a-input'" v-model:value="previewData[field.field]" :disabled="field.readonly" />
                  <InputNumber v-else-if="field.component === 'a-input-number'" v-model:value="previewData[field.field]" :disabled="field.readonly" style="width: 100%" />
                  <Select v-else-if="field.component === 'a-select'" v-model:value="previewData[field.field]" :disabled="field.readonly" style="width: 100%" />
                  <Switch v-else-if="field.component === 'a-switch'" v-model:checked="previewData[field.field]" :disabled="field.readonly" />
                  <Input.TextArea v-else-if="field.component === 'a-textarea'" v-model:value="previewData[field.field]" :disabled="field.readonly" />
                  <Input v-else v-model:value="previewData[field.field]" :disabled="field.readonly" />
                </FormItem>
              </Col>
            </Row>
          </Form>
        </TabPane>
        <TabPane key="json" tab="JSON 配置">
          <pre style="background: #f5f5f5; padding: 12px; border-radius: 4px; max-height: 400px; overflow: auto; font-size: 12px">{{ JSON.stringify(fields, null, 2) }}</pre>
        </TabPane>
      </Tabs>
    </Modal>

    <!-- 编辑字段对话框 -->
    <Modal v-model:open="editModalVisible" title="编辑字段" @ok="saveFieldEdit">
      <Form v-if="editingField" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
        <FormItem label="字段名" required>
          <Input v-model:value="editingField.field" />
        </FormItem>
        <FormItem label="标签" required>
          <Input v-model:value="editingField.label" />
        </FormItem>
        <FormItem label="组件类型">
          <Select v-model:value="editingField.component">
            <Select.Option v-for="t in fieldTemplates" :key="t.component" :value="t.component">
              {{ t.label }}
            </Select.Option>
          </Select>
        </FormItem>
        <FormItem label="栅格宽度">
          <InputNumber v-model:value="editingField.span" :min="1" :max="24" />
        </FormItem>
        <FormItem label="必填">
          <Switch v-model:checked="editingField.required" />
        </FormItem>
        <FormItem label="只读">
          <Switch v-model:checked="editingField.readonly" />
        </FormItem>
        <FormItem label="隐藏">
          <Switch v-model:checked="editingField.hidden" />
        </FormItem>
      </Form>
    </Modal>
  </div>
</template>

<style scoped>
.field-designer {
  width: 100%;
}

.field-designer.is-fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  background: #fff;
  padding: 16px;
  overflow: auto;
}

.designer-layout {
  min-height: 500px;
}

.panel {
  height: 100%;
}

.field-library {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-template {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.field-template:hover {
  border-color: #1890ff;
  background: #e6f7ff;
}

.template-icon {
  width: 24px;
  text-align: center;
  font-size: 16px;
}

.template-label {
  flex: 1;
  margin-left: 8px;
}

.template-add {
  color: #1890ff;
  opacity: 0;
  transition: opacity 0.2s;
}

.field-template:hover .template-add {
  opacity: 1;
}

.form-canvas {
  min-height: 400px;
  padding: 16px;
  background: #fafafa;
  border: 1px dashed #d9d9d9;
  border-radius: 4px;
}

.canvas-fields {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.canvas-field {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #fff;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.canvas-field:hover {
  border-color: #1890ff;
}

.canvas-field.active {
  border-color: #1890ff;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
}

.field-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.drag-handle {
  cursor: move;
  color: #999;
}

.field-label {
  font-weight: 500;
}

.field-name {
  color: #999;
  font-size: 12px;
}

.field-actions {
  display: flex;
  gap: 4px;
}

.field-properties {
  padding: 8px;
}
</style>
