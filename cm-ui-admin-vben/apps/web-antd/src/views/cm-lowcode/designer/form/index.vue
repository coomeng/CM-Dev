<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 表单设计器
 */
import { ref, reactive, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { Page } from '@vben/common-ui'
import { IconifyIcon } from '@vben/icons'
import { message, Empty } from 'ant-design-vue'
import { useRoute, useRouter } from 'vue-router'
import VueDraggable from 'vuedraggable'

import type { FormSchema, FormFieldSchema } from '../../shared/types'
import PreviewModal from './components/PreviewModal.vue'
import LifecycleHooks from '../components/LifecycleHooks.vue'
import ConfigImportExport from '../components/ConfigImportExport.vue'
import LivePreview from '../components/LivePreview.vue'
import AutoFieldName from '../components/AutoFieldName.vue'
import DefaultValueConfig from '../components/DefaultValueConfig.vue'
import FormulaField from '../components/FormulaField.vue'
import FieldTemplateLibrary from '../components/FieldTemplateLibrary.vue'
import { getRegisteredComponents } from '../../shared/componentRegistry'
import { getConfigDetail, saveConfig } from '#/api/cm-lowcode/config'
import { useKeyboardShortcuts } from '../../composables/useKeyboardShortcuts'

defineOptions({ name: 'CmLowcodeFormDesigner' })

const route = useRoute()
const router = useRouter()
const configId = ref<string | null>(null)
const pageType = ref<string>('create') // create | edit | preview

// 深色模式检测
const isDark = ref(false)
const updateDarkMode = () => {
  isDark.value = document.documentElement.classList.contains('dark')
}
let observer: MutationObserver | null = null

// 未保存状态
const hasUnsavedChanges = ref(false)

// 离开页面前提示
const handleBeforeUnload = (e: BeforeUnloadEvent) => {
  if (hasUnsavedChanges.value) {
    e.preventDefault()
    e.returnValue = '您有未保存的更改，确定要离开吗？'
    return e.returnValue
  }
}

onMounted(async () => {
  updateDarkMode()
  observer = new MutationObserver(updateDarkMode)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  window.addEventListener('beforeunload', handleBeforeUnload)

  // 加载配置
  const id = route.query.id as string
  const type = route.query.type as string
  if (id) {
    configId.value = id
    pageType.value = type || 'edit'
    await loadConfig(id)
  }
  // 加载完成后延迟重置初始加载标记
  await nextTick()
  isInitialLoad.value = false
})
onUnmounted(() => {
  observer?.disconnect()
  window.removeEventListener('beforeunload', handleBeforeUnload)
})

// 保存状态
const saving = ref(false)

// Ctrl+S 快捷键保存
useKeyboardShortcuts({
  onSave: () => {
    if (!saving.value) {
      handleSave()
    }
  }
})

// 加载配置
async function loadConfig(id: string) {
  try {
    const res = await getConfigDetail(id)
    if (res) {
      currentConfig.code = res.code
      currentConfig.name = res.name
      if (res.schemaJson) {
        const schema = typeof res.schemaJson === 'string' ? JSON.parse(res.schemaJson) : res.schemaJson
        currentConfig.fields = schema.fields || []
        currentConfig.layout = schema.layout || currentConfig.layout
        currentConfig.linkages = schema.linkages || []
      }
    }
  } catch (error) {
    console.error('加载配置失败:', error)
    message.error('加载配置失败')
  }
}

// 当前编辑的配置
const currentConfig = reactive<Partial<FormSchema>>({
  code: '',
  name: '',
  type: 'form',
  layout: {
    type: 'horizontal',
    labelWidth: 120,
    columns: 2,
  },
  fields: [],
  linkages: [],
  lifecycleHooks: {},
})

// 导入配置
function handleImportConfig(config: any) {
  Object.assign(currentConfig, config)
}

// 监听配置变化，标记未保存状态
const isInitialLoad = ref(true)
watch(() => currentConfig, () => {
  if (!isInitialLoad.value) {
    hasUnsavedChanges.value = true
  }
}, { deep: true })

// 选中的字段
const selectedField = ref<FormFieldSchema | null>(null)

// 属性面板展开的key
const activePropertyKeys = ref(['basic', 'layout', 'status', 'defaultValue', 'formula'])

// 预览弹窗
const previewOpen = ref(false)

// 是否为只读预览模式
const isPreviewMode = computed(() => pageType.value === 'preview')

// 可用字段类型（内置 + 已注册自定义组件）
const builtinFieldTypes = [
  { type: 'input', label: '输入框', icon: 'ant-design:edit-outlined' },
  { type: 'textarea', label: '多行文本', icon: 'ant-design:align-left-outlined' },
  { type: 'number', label: '数字输入', icon: 'ant-design:number-outlined' },
  { type: 'select', label: '下拉选择', icon: 'ant-design:down-outlined' },
  { type: 'date', label: '日期', icon: 'ant-design:calendar-outlined' },
  { type: 'dateRange', label: '日期范围', icon: 'ant-design:calendar-outlined' },
  { type: 'upload', label: '文件上传', icon: 'ant-design:upload-outlined' },
  { type: 'uploadImage', label: '图片上传', icon: 'ant-design:picture-outlined' },
  { type: 'editor', label: '富文本', icon: 'ant-design:file-text-outlined' },
  { type: 'switch', label: '开关', icon: 'ant-design:swap-outlined' },
  { type: 'radio', label: '单选', icon: 'ant-design:check-circle-outlined' },
  { type: 'checkbox', label: '多选', icon: 'ant-design:check-square-outlined' },
]
const fieldTypes = computed(() => {
  const customItems = getRegisteredComponents().map(c => ({
    type: `custom:${c.key}`,
    label: c.label,
    icon: c.icon || 'ant-design:appstore-outlined',
  }))
  return [...builtinFieldTypes, ...customItems]
})

// 左侧面板Tab
const leftPanelTab = ref<'components' | 'templates'>('components')

// 从模板库添加字段
function addFieldFromTemplate(template: any) {
  const needDataSource = ['select', 'multiSelect', 'cascader', 'treeSelect', 'radio', 'checkbox'].includes(template.type)
  const field: FormFieldSchema = {
    field: template.field || `field_${Date.now()}`,
    label: template.label || template.name,
    type: template.type as any,
    span: 12,
    required: template.required || false,
    readonly: template.readonly || false,
    hidden: template.hidden || false,
    placeholder: template.config?.placeholder,
    dataSource: needDataSource && template.config?.dictType
      ? { type: 'dict', dictType: template.config.dictType }
      : needDataSource && template.config?.options
        ? { type: 'static', staticData: template.config.options }
        : needDataSource ? { type: 'static', staticData: [] } : undefined,
    props: template.config ? { ...template.config } : undefined,
  }
  currentConfig.fields?.push(field)
  selectedField.value = field
  message.success(`已添加「${field.label}」`)
}

function addFieldsFromTemplates(templates: any[]) {
  templates.forEach(t => addFieldFromTemplate(t))
  message.success(`已批量添加 ${templates.length} 个字段`)
}

// 添加字段
function addField(type: string) {
  const isCustom = type.startsWith('custom:')
  const actualType = isCustom ? 'custom' : type
  const componentKey = isCustom ? type.replace('custom:', '') : undefined
  const needDataSource = ['select', 'multiSelect', 'cascader', 'treeSelect', 'radio', 'checkbox'].includes(actualType)
  const field: FormFieldSchema = {
    field: `field_${Date.now()}`,
    label: fieldTypes.value.find(f => f.type === type)?.label || '新字段',
    type: actualType as any,
    span: 12,
    required: false,
    dataSource: needDataSource ? { type: 'static', staticData: [] } : undefined,
    ...(componentKey ? { componentKey } : {}),
  } as any
  currentConfig.fields?.push(field)
  selectedField.value = field
}

// 选择字段
function selectField(field: FormFieldSchema) {
  selectedField.value = field
}

// 删除字段
function removeField(index: number) {
  currentConfig.fields?.splice(index, 1)
  selectedField.value = null
}

// 复制字段
function copyField(field: FormFieldSchema) {
  const newField: FormFieldSchema = {
    ...field,
    field: `${field.field}_copy_${Date.now()}`,
    label: `${field.label}(复制)`,
  }
  currentConfig.fields?.push(newField)
  selectedField.value = newField
  message.success('已复制字段')
}

// 保存配置
async function handleSave() {
  if (!currentConfig.code || !currentConfig.name) {
    message.warning('请填写配置编码和名称')
    return
  }

  saving.value = true
  try {
    const schemaJson = {
      type: 'form',
      layout: currentConfig.layout,
      fields: currentConfig.fields,
      linkages: currentConfig.linkages,
    }

    const res = await saveConfig({
      id: configId.value || undefined,
      code: currentConfig.code,
      name: currentConfig.name,
      type: 'form',
      schemaJson: schemaJson,
    })

    if (res?.id && !configId.value) {
      configId.value = res.id
      pageType.value = 'edit'
      // 更新URL参数，避免刷新页面后数据丢失
      router.replace({
        path: route.path,
        query: { id: res.id, type: 'edit' },
      })
    }
    message.success('保存成功')
    hasUnsavedChanges.value = false
  } catch (error) {
    console.error('保存失败:', error)
    message.error('保存失败')
  } finally {
    saving.value = false
  }
}

// 预览
function handlePreview() {
  if (!currentConfig.fields?.length) {
    message.warning('请先添加字段')
    return
  }
  previewOpen.value = true
}

// JSON 预览
const jsonPreviewOpen = ref(false)
const jsonContent = computed(() => {
  return JSON.stringify(currentConfig, null, 2)
})
function handleJsonPreview() {
  jsonPreviewOpen.value = true
}

// JSON 导出
function handleExportJson() {
  const data = JSON.stringify(currentConfig, null, 2)
  const blob = new Blob([data], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${currentConfig.code || 'form-config'}-${Date.now()}.json`
  a.click()
  URL.revokeObjectURL(url)
  message.success('JSON 导出成功')
}

// JSON 导入
const importInputRef = ref<HTMLInputElement | null>(null)
function handleImportJson() {
  importInputRef.value?.click()
}
function onImportFileChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (event) => {
    try {
      const json = JSON.parse(event.target?.result as string)
      if (json.code) currentConfig.code = json.code
      if (json.name) currentConfig.name = json.name
      if (json.fields) currentConfig.fields = json.fields
      if (json.layout) currentConfig.layout = json.layout
      if (json.linkages) currentConfig.linkages = json.linkages
      message.success('JSON 导入成功')
      hasUnsavedChanges.value = true
    } catch {
      message.error('JSON 解析失败，请检查文件格式')
    }
  }
  reader.readAsText(file)
  // 重置 input 以便可以重复选择同一文件
  ;(e.target as HTMLInputElement).value = ''
}
</script>

<template>
  <Page
    title="表单设计器"
    description="CooMeng Low-Code Platform - 可视化表单设计"
  >
    <div class="form-designer" :class="{ 'is-dark': isDark }">
      <!-- 顶部工具栏 -->
      <div class="designer-toolbar">
        <div class="toolbar-content">
          <a-tag v-if="isPreviewMode" color="blue">预览模式</a-tag>
          <template v-else>
            <div class="toolbar-inputs">
              <a-input v-model:value="currentConfig.code" placeholder="配置编码" />
              <a-input v-model:value="currentConfig.name" placeholder="配置名称" />
            </div>
            <div class="toolbar-actions">
              <a-button type="primary" :loading="saving" @click="handleSave">保存</a-button>
              <a-button @click="handlePreview">预览</a-button>
              <a-button @click="handleJsonPreview">JSON预览</a-button>
              <a-button @click="handleExportJson">JSON导出</a-button>
              <a-button @click="handleImportJson">JSON导入</a-button>
              <input
                ref="importInputRef"
                type="file"
                accept=".json"
                style="display: none"
                @change="onImportFileChange"
              >
            </div>
          </template>
        </div>
      </div>

      <div class="designer-main">
        <!-- 左侧字段面板 -->
        <div v-if="!isPreviewMode" class="field-panel">
          <div class="panel-tabs">
            <div
              class="panel-tab"
              :class="{ active: leftPanelTab === 'components' }"
              @click="leftPanelTab = 'components'"
            >字段组件</div>
            <div
              class="panel-tab"
              :class="{ active: leftPanelTab === 'templates' }"
              @click="leftPanelTab = 'templates'"
            >模板库</div>
          </div>
          <div v-if="leftPanelTab === 'components'" class="field-list">
            <div
              v-for="item in fieldTypes"
              :key="item.type"
              class="field-item"
              @click="addField(item.type)"
            >
              <span class="field-icon">{{ item.label.charAt(0) }}</span>
              <span class="field-label">{{ item.label }}</span>
            </div>
          </div>
          <div v-else class="template-panel-body">
            <FieldTemplateLibrary
              @select="addFieldFromTemplate"
              @select-batch="addFieldsFromTemplates"
            />
          </div>
        </div>

        <!-- 中间设计画布 -->
        <div class="design-canvas">
          <div class="canvas-title">
            <span>设计区域</span>
            <span v-if="!isPreviewMode" class="canvas-tip">拖拽字段可调整顺序</span>
            <span v-else class="canvas-tip">只读预览模式</span>
          </div>
          <div class="canvas-content">
            <Empty v-if="!currentConfig.fields?.length" description="点击左侧字段添加到此处" />
            <VueDraggable
              v-else
              v-model="currentConfig.fields"
              :animation="200"
              :disabled="isPreviewMode"
              handle=".drag-handle"
              item-key="field"
              class="fields-container"
            >
              <template #item="{ element: field, index }">
                <div
                  class="field-wrapper"
                  :class="{
                    selected: selectedField?.field === field.field,
                    'is-disabled': field.disabled,
                    'is-hidden': field.hidden,
                    'is-readonly': field.readonly
                  }"
                  :style="{ width: `${(field.span || 12) / 24 * 100}%` }"
                  @click="selectField(field)"
                >
                  <div class="field-header">
                    <div class="field-header-left">
                      <IconifyIcon icon="lucide:grip-vertical" class="drag-handle" />
                      <span class="field-title">{{ field.label }}</span>
                      <span v-if="field.required" class="field-status-tag required">必填</span>
                      <span v-if="field.readonly" class="field-status-tag readonly">只读</span>
                      <span v-if="field.disabled" class="field-status-tag disabled">禁用</span>
                      <span v-if="field.hidden" class="field-status-tag hidden">隐藏</span>
                    </div>
                    <div v-if="!isPreviewMode" class="field-header-right">
                      <a-button type="text" size="small" @click.stop="copyField(field)">
                        <IconifyIcon icon="lucide:copy" />
                      </a-button>
                      <a-button type="text" size="small" danger @click.stop="removeField(index)">
                        <IconifyIcon icon="lucide:trash-2" />
                      </a-button>
                    </div>
                  </div>
                  <div class="field-preview">
                    <a-input v-if="field.type === 'input'" :placeholder="field.placeholder || '请输入'" disabled />
                    <a-textarea v-else-if="field.type === 'textarea'" :placeholder="field.placeholder || '请输入'" disabled :rows="2" />
                    <a-input-number v-else-if="field.type === 'number'" :placeholder="field.placeholder || '请输入'" disabled style="width: 100%" />
                    <a-select v-else-if="field.type === 'select'" :placeholder="field.placeholder || '请选择'" disabled style="width: 100%" />
                    <a-date-picker v-else-if="field.type === 'date'" :placeholder="field.placeholder || '请选择'" disabled style="width: 100%" />
                    <a-range-picker v-else-if="field.type === 'dateRange'" disabled style="width: 100%" />
                    <a-switch v-else-if="field.type === 'switch'" disabled />
                    <a-radio-group v-else-if="field.type === 'radio'" disabled>
                      <a-radio :value="1">选项1</a-radio>
                      <a-radio :value="2">选项2</a-radio>
                    </a-radio-group>
                    <a-checkbox-group v-else-if="field.type === 'checkbox'" disabled>
                      <a-checkbox :value="1">选项1</a-checkbox>
                      <a-checkbox :value="2">选项2</a-checkbox>
                    </a-checkbox-group>
                    <a-upload v-else-if="field.type === 'upload' || field.type === 'uploadImage'" disabled>
                      <a-button disabled>点击上传</a-button>
                    </a-upload>
                    <div v-else-if="field.type === 'editor'" class="editor-placeholder">富文本编辑器</div>
                    <a-input v-else :placeholder="field.type" disabled />
                  </div>
                </div>
              </template>
            </VueDraggable>
          </div>
        </div>

        <!-- 右侧属性面板 -->
        <div v-if="!isPreviewMode" class="property-panel">
          <div class="panel-title">属性配置</div>
          <div v-if="selectedField" class="property-form">
            <a-collapse v-model:activeKey="activePropertyKeys" :bordered="false" expand-icon-position="end">
              <!-- 基础属性 -->
              <a-collapse-panel key="basic" header="基础属性">
                <a-form layout="vertical" size="small">
                  <a-form-item label="字段名">
                    <a-input v-model:value="selectedField.field" />
                  </a-form-item>
                  <a-form-item label="标签">
                    <a-input v-model:value="selectedField.label" />
                  </a-form-item>
                  <a-form-item label="占位符">
                    <a-input v-model:value="selectedField.placeholder" />
                  </a-form-item>
                  <a-form-item label="默认值">
                    <a-input v-model:value="selectedField.defaultValue" />
                  </a-form-item>
                  <a-form-item label="提示信息">
                    <a-input v-model:value="selectedField.tooltip" />
                  </a-form-item>
                </a-form>
              </a-collapse-panel>

              <!-- 布局属性 -->
              <a-collapse-panel key="layout" header="布局属性">
                <a-form layout="vertical" size="small">
                  <a-form-item label="栅格宽度">
                    <a-slider v-model:value="selectedField.span" :min="1" :max="24" />
                    <a-input-number v-model:value="selectedField.span" :min="1" :max="24" size="small" style="width: 100%; margin-top: 8px" />
                  </a-form-item>
                  <a-form-item label="标签宽度">
                    <a-input-number v-model:value="selectedField.labelWidth" :min="0" :max="300" style="width: 100%" />
                  </a-form-item>
                </a-form>
              </a-collapse-panel>

              <!-- 状态属性 -->
              <a-collapse-panel key="status" header="状态属性">
                <a-form layout="vertical" size="small">
                  <a-row :gutter="8">
                    <a-col :span="6">
                      <a-form-item label="必填">
                        <a-switch v-model:checked="selectedField.required" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="6">
                      <a-form-item label="只读">
                        <a-switch v-model:checked="selectedField.readonly" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="6">
                      <a-form-item label="禁用">
                        <a-switch v-model:checked="selectedField.disabled" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="6">
                      <a-form-item label="隐藏">
                        <a-switch v-model:checked="selectedField.hidden" size="small" />
                      </a-form-item>
                    </a-col>
                  </a-row>
                </a-form>
              </a-collapse-panel>

              <!-- 默认值配置 -->
              <a-collapse-panel key="defaultValue" header="默认值配置">
                <DefaultValueConfig
                  v-model="selectedField.defaultValueConfig"
                  :field-type="selectedField.type"
                  :fields="currentConfig.fields?.map(f => ({ field: f.field, label: f.label }))"
                />
              </a-collapse-panel>

              <!-- 公式计算 -->
              <a-collapse-panel
                v-if="['number', 'money', 'percent', 'input'].includes(selectedField.type)"
                key="formula"
                header="公式计算"
              >
                <FormulaField
                  v-model="selectedField.formulaConfig"
                  :fields="currentConfig.fields?.map(f => ({ field: f.field, label: f.label, type: f.type }))"
                />
              </a-collapse-panel>

              <!-- 数据源配置(下拉/级联等) -->
              <a-collapse-panel
                v-if="['select', 'multiSelect', 'cascader', 'treeSelect', 'radio', 'checkbox'].includes(selectedField.type)"
                key="datasource"
                header="数据源配置"
              >
                <a-form layout="vertical" size="small">
                  <a-form-item label="数据来源">
                    <a-radio-group v-model:value="selectedField.dataSource.type" button-style="solid" size="small">
                      <a-radio-button value="static">静态数据</a-radio-button>
                      <a-radio-button value="dict">字典</a-radio-button>
                      <a-radio-button value="api">接口</a-radio-button>
                    </a-radio-group>
                  </a-form-item>
                  <a-form-item v-if="selectedField.dataSource?.type === 'dict'" label="字典类型">
                    <a-input v-model:value="selectedField.dataSource.dictType" placeholder="输入字典类型编码" />
                  </a-form-item>
                  <a-form-item v-if="selectedField.dataSource?.type === 'api'" label="接口地址">
                    <a-input v-model:value="selectedField.dataSource.apiUrl" placeholder="/api/xxx/list" />
                  </a-form-item>
                </a-form>
              </a-collapse-panel>
            </a-collapse>
          </div>
          <div v-else class="empty-placeholder">
            <Empty description="请选择字段" />
          </div>
        </div>
      </div>
    </div>

    <!-- 预览弹窗 -->
    <PreviewModal v-model:open="previewOpen" :schema="currentConfig" />

    <!-- JSON预览弹窗 -->
    <a-modal
      v-model:open="jsonPreviewOpen"
      title="JSON 配置预览"
      width="700px"
      :footer="null"
    >
      <pre class="json-preview">{{ jsonContent }}</pre>
    </a-modal>
  </Page>
</template>

<style scoped lang="scss">
// 定义局部CSS变量，兼容深浅色模式
.form-designer {
  --designer-bg: #f5f7fa;
  --designer-panel-bg: #fff;
  --designer-border: #e4e7ed;
  --designer-border-light: #ebeef5;
  --designer-title-bg: #fafafa;
  --designer-text: #303133;
  --designer-text-secondary: #909399;
  --designer-hover-bg: #ecf5ff;
  --designer-primary: #1890ff;

  height: calc(100vh - 180px);
  display: flex;
  flex-direction: column;
}

// 深色模式变量覆盖
.form-designer.is-dark {
  --designer-bg: #1d1d1d;
  --designer-panel-bg: #262626;
  --designer-border: #424242;
  --designer-border-light: #363636;
  --designer-title-bg: #303030;
  --designer-text: rgba(255, 255, 255, 0.85);
  --designer-text-secondary: rgba(255, 255, 255, 0.55);
  --designer-hover-bg: rgba(24, 144, 255, 0.15);
}

.designer-toolbar {
  padding: 12px 20px;
  background: var(--designer-panel-bg);
  border-bottom: 1px solid var(--designer-border);
}

.toolbar-content {
  display: flex;
  align-items: center;
  gap: 24px;
}

.toolbar-inputs {
  display: flex;
  align-items: center;
  gap: 12px;

  :deep(.ant-input) {
    width: 150px;
  }
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.designer-main {
  flex: 1;
  display: flex;
  gap: 12px;
  padding: 12px;
  background: var(--designer-bg);
  overflow: hidden;
}

.field-panel {
  width: 280px;
  background: var(--designer-panel-bg);
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid var(--designer-border);
  display: flex;
  flex-direction: column;
}

.panel-tabs {
  display: flex;
  border-bottom: 1px solid var(--designer-border);
}

.panel-tab {
  flex: 1;
  padding: 10px 0;
  text-align: center;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  color: var(--designer-text);
  transition: all 0.2s;
  border-bottom: 2px solid transparent;
}

.panel-tab:hover {
  color: #1890ff;
}

.panel-tab.active {
  color: #1890ff;
  border-bottom-color: #1890ff;
  background: rgba(24, 144, 255, 0.04);
}

.template-panel-body {
  flex: 1;
  overflow-y: auto;
}

.property-panel {
  width: 260px;
  background: var(--designer-panel-bg);
  border-radius: 6px;
  border: 1px solid var(--designer-border);
  display: flex;
  flex-direction: column;
  overflow: hidden;

  .empty-placeholder {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

.panel-title {
  padding: 12px 16px;
  font-weight: 500;
  background: var(--designer-title-bg);
  border-bottom: 1px solid var(--designer-border);
  color: var(--designer-text);
}

.field-list {
  padding: 12px;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.field-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 8px;
  border: 1px solid var(--designer-border-light);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  background: var(--designer-panel-bg);

  &:hover {
    border-color: var(--designer-primary);
    background: var(--designer-hover-bg);
  }
}

.field-icon {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--designer-title-bg);
  border-radius: 4px;
  margin-bottom: 4px;
  color: var(--designer-text);
}

.field-label {
  font-size: 12px;
  color: var(--designer-text-secondary);
}

.design-canvas {
  flex: 1;
  background: var(--designer-panel-bg);
  border-radius: 6px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--designer-border);
}

.canvas-title {
  padding: 12px 16px;
  font-weight: 500;
  background: var(--designer-title-bg);
  border-bottom: 1px solid var(--designer-border);
  color: var(--designer-text);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.canvas-tip {
  font-size: 12px;
  font-weight: normal;
  color: var(--designer-text-secondary);
}

.canvas-content {
  flex: 1;
  padding: 16px;
  overflow: auto;
}

.fields-container {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.field-wrapper {
  padding: 12px;
  border: 1px dashed var(--designer-border);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  background: var(--designer-panel-bg);
  box-sizing: border-box;

  &:hover {
    border-color: var(--designer-primary);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  &.selected {
    border-color: var(--designer-primary);
    border-style: solid;
    background: var(--designer-hover-bg);
  }

  &.is-disabled {
    opacity: 0.6;
    border-style: dotted;
    background: repeating-linear-gradient(
      45deg,
      transparent,
      transparent 5px,
      rgba(0, 0, 0, 0.02) 5px,
      rgba(0, 0, 0, 0.02) 10px
    );
  }

  &.is-hidden {
    opacity: 0.4;
    border-color: #d9d9d9;
  }
}

.field-status-tag {
  display: inline-block;
  font-size: 10px;
  padding: 0 4px;
  border-radius: 2px;
  margin-left: 6px;
  line-height: 16px;

  &.required {
    color: #ff4d4f;
    background: #fff1f0;
    border: 1px solid #ffccc7;
  }

  &.readonly {
    color: #1890ff;
    background: #e6f7ff;
    border: 1px solid #91d5ff;
  }

  &.disabled {
    color: #faad14;
    background: #fffbe6;
    border: 1px solid #ffe58f;
  }

  &.hidden {
    color: #999;
    background: #f5f5f5;
    border: 1px solid #d9d9d9;
  }
}

.field-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-size: 13px;
  color: var(--designer-text);
}

.field-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.field-header-right {
  display: flex;
  align-items: center;
  gap: 4px;
}

.drag-handle {
  cursor: move;
  color: var(--designer-text-secondary);

  &:hover {
    color: var(--designer-primary);
  }
}

.field-title {
  font-weight: 500;
}

.editor-placeholder {
  padding: 20px;
  text-align: center;
  background: var(--designer-title-bg);
  border-radius: 4px;
  color: var(--designer-text-secondary);
}

.field-preview {
  :deep(.ant-input),
  :deep(.ant-select),
  :deep(.ant-picker) {
    pointer-events: none;
  }
}

.property-form {
  flex: 1;
  padding: 8px;
  overflow-x: hidden;
  overflow-y: auto;

  :deep(.ant-collapse) {
    background: transparent;
  }

  :deep(.ant-collapse-item) {
    margin-bottom: 8px;
    border-radius: 6px !important;
    border: 1px solid var(--designer-border-light);
    overflow: hidden;
  }

  :deep(.ant-collapse-header) {
    padding: 8px 12px !important;
    font-size: 13px;
    background: var(--designer-title-bg);
  }

  :deep(.ant-collapse-content-box) {
    padding: 12px !important;
  }

  :deep(.ant-form-item) {
    margin-bottom: 12px;
  }

  :deep(.ant-form-item:last-child) {
    margin-bottom: 0;
  }
}

.json-preview {
  max-height: 500px;
  overflow: auto;
  background: var(--designer-title-bg, #f5f5f5);
  padding: 16px;
  border-radius: 6px;
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
