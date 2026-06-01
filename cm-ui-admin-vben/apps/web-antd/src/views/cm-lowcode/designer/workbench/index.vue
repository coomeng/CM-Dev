<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 工作台设计器
 * 支持: 基本信息、数据源、查询条件、表格列、操作按钮、JSON预览
 */
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Page } from '@vben/common-ui'
import { IconifyIcon } from '@vben/icons'
import { message } from 'ant-design-vue'
import VueDraggable from 'vuedraggable'
import SqlBuilder from '../components/SqlBuilder.vue'
import CodeEditor from '../components/CodeEditor.vue'
import SyncToDatabase from '../components/SyncToDatabase.vue'
import ConfigImportExport from '../components/ConfigImportExport.vue'
import LivePreview from '../components/LivePreview.vue'
import ConfigTester from '../components/ConfigTester.vue'
import { saveConfig, getConfigDetail } from '#/api/cm-lowcode/config'
import { getSimpleDictTypeList } from '#/api/system/dict/type/index'
import { pinyinFilterOption } from '#/utils/pinyin-filter'

defineOptions({ name: 'CmLowcodeWorkbenchDesigner' })

// 深色模式
const isDark = ref(false)
const updateDarkMode = () => {
  isDark.value = document.documentElement.classList.contains('dark')
}
let observer: MutationObserver | null = null
// 路由相关
const route = useRoute()
const router = useRouter()
const configId = ref<string>('')

// 自动保存相关
const autoSaveEnabled = ref(true)
const hasUnsavedChanges = ref(false)
const lastSaveTime = ref('')
const isSaving = ref(false)
let autoSaveTimer: ReturnType<typeof setTimeout> | null = null

onMounted(() => {
  updateDarkMode()
  observer = new MutationObserver(updateDarkMode)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

  // 加载配置
  const id = route.query.id as string
  if (id) {
    configId.value = id
    loadConfig(id)
  }

  // 添加事件监听
  window.addEventListener('beforeunload', handleBeforeUnload)
  window.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  observer?.disconnect()
  if (autoSaveTimer) clearTimeout(autoSaveTimer)
  window.removeEventListener('beforeunload', handleBeforeUnload)
  window.removeEventListener('keydown', handleKeyDown)
})

// 工作台配置
const currentConfig = reactive({
  code: '',
  name: '',
  type: 'workbench',
  basic: {
    title: '',
    description: '',
    tips: '',
    layout: 'card', // card | simple
    showBreadcrumb: true,
    showRefresh: true,
  },
  dataSource: {
    type: 'sql', // sql | api
    tableName: '',
    sql: '',
    apiUrl: '',
    pageSize: 20,
  },
  query: {
    fields: [] as any[],
    layout: { columns: 4 },
    expandable: true,
    defaultExpand: false,
  },
  table: {
    columns: [] as any[],
    rowKey: 'id',
    showIndex: true,
    showSelection: true,
    showSummary: false,
    summaryColumns: [] as string[],
    stripe: true,
    border: false,
  },
  actions: {
    toolbar: [] as any[],
    row: [] as any[],
  },
})

const activeTab = ref('basic')
const showLoadFieldsModal = ref(false)

// ========== 字典类型列表（供设计器下拉选择） ==========
const dictTypeList = ref<any[]>([])
const dictTypeLoaded = ref(false)

async function loadDictTypeList() {
  if (dictTypeLoaded.value) return
  try {
    const list = await getSimpleDictTypeList()
    dictTypeList.value = (list || []).map((d: any) => ({
      value: d.type,
      label: `${d.name}（${d.type}）`,
    }))
    dictTypeLoaded.value = true
  } catch (e) {
    console.warn('加载字典类型列表失败:', e)
  }
}

function dictTypeFilterOption(input: string, option: any) {
  const keyword = input.toLowerCase()
  const label = (option.label || '').toLowerCase()
  const value = (option.value || '').toLowerCase()
  return label.includes(keyword) || value.includes(keyword) || pinyinFilterOption(input, option)
}

// 查询字段类型
const queryFieldTypes = [
  { type: 'input', label: '输入框', icon: 'lucide:text-cursor-input' },
  { type: 'select', label: '下拉选择', icon: 'lucide:chevron-down-square' },
  { type: 'multiSelect', label: '多选下拉', icon: 'lucide:list-checks' },
  { type: 'radio', label: '单选按钮', icon: 'lucide:circle-dot' },
  { type: 'checkbox', label: '复选框', icon: 'lucide:check-square' },
  { type: 'date', label: '日期', icon: 'lucide:calendar' },
  { type: 'dateRange', label: '日期范围', icon: 'lucide:calendar-range' },
  { type: 'datetime', label: '日期时间', icon: 'lucide:calendar-clock' },
  { type: 'time', label: '时间', icon: 'lucide:clock' },
  { type: 'number', label: '数字', icon: 'lucide:hash' },
  { type: 'numberRange', label: '数字范围', icon: 'lucide:between-horizontal-start' },
  { type: 'cascader', label: '级联选择', icon: 'lucide:git-branch' },
  { type: 'treeSelect', label: '树选择', icon: 'lucide:folder-tree' },
  { type: 'switch', label: '开关', icon: 'lucide:toggle-right' },
  { type: 'user', label: '用户选择', icon: 'lucide:user' },
  { type: 'dept', label: '部门选择', icon: 'lucide:building-2' },
  { type: 'dict', label: '字典选择', icon: 'lucide:book-open' },
]

// 表格列类型
const columnTypes = [
  { type: 'text', label: '文本', icon: 'lucide:type' },
  { type: 'number', label: '数字', icon: 'lucide:hash' },
  { type: 'money', label: '金额', icon: 'lucide:dollar-sign' },
  { type: 'percent', label: '百分比', icon: 'lucide:percent' },
  { type: 'date', label: '日期', icon: 'lucide:calendar' },
  { type: 'datetime', label: '日期时间', icon: 'lucide:calendar-clock' },
  { type: 'time', label: '时间', icon: 'lucide:clock' },
  { type: 'dict', label: '字典', icon: 'lucide:book-open' },
  { type: 'tag', label: '标签', icon: 'lucide:tag' },
  { type: 'status', label: '状态', icon: 'lucide:circle' },
  { type: 'image', label: '图片', icon: 'lucide:image' },
  { type: 'avatar', label: '头像', icon: 'lucide:user-circle' },
  { type: 'file', label: '文件', icon: 'lucide:file' },
  { type: 'link', label: '链接', icon: 'lucide:link' },
  { type: 'switch', label: '开关', icon: 'lucide:toggle-right' },
  { type: 'progress', label: '进度条', icon: 'lucide:bar-chart-3' },
  { type: 'rate', label: '评分', icon: 'lucide:star' },
  { type: 'user', label: '用户', icon: 'lucide:user' },
  { type: 'dept', label: '部门', icon: 'lucide:building-2' },
  { type: 'copyable', label: '可复制', icon: 'lucide:copy' },
]

// 按钮类型
const buttonTypes = [
  { type: 'create', label: '新建', icon: 'lucide:plus', color: 'primary' },
  { type: 'edit', label: '编辑', icon: 'lucide:edit', color: 'default' },
  { type: 'view', label: '查看', icon: 'lucide:eye', color: 'default' },
  { type: 'copy', label: '复制', icon: 'lucide:copy', color: 'default' },
  { type: 'delete', label: '删除', icon: 'lucide:trash-2', color: 'danger' },
  { type: 'export', label: '导出', icon: 'lucide:download', color: 'default' },
  { type: 'import', label: '导入', icon: 'lucide:upload', color: 'default' },
  { type: 'enable', label: '启用', icon: 'lucide:play', color: 'success' },
  { type: 'disable', label: '停用', icon: 'lucide:pause', color: 'warning' },
  { type: 'publish', label: '发布', icon: 'lucide:rocket', color: 'primary' },
  { type: 'revoke', label: '撤销生效', icon: 'lucide:undo', color: 'warning' },
  { type: 'version', label: '版本修改', icon: 'lucide:git-branch', color: 'default' },
  { type: 'refresh', label: '刷新', icon: 'lucide:refresh-cw', color: 'default' },
  { type: 'custom', label: '自定义', icon: 'lucide:settings', color: 'default' },
]

// 选中项
const selectedQueryField = ref<any>(null)
const selectedColumn = ref<any>(null)
const selectedButton = ref<any>(null)

// SQL字段列表
const sqlFields = computed(() => {
  return currentConfig.table.columns.map(c => ({
    field: c.field,
    label: c.title || c.field
  }))
})

// JSON预览
const jsonPreview = computed(() => {
  return JSON.stringify(currentConfig, null, 2)
})

// 添加查询字段
function addQueryField(type: string) {
  const field = {
    key: `query_${Date.now()}`,
    field: '',
    label: queryFieldTypes.find(t => t.type === type)?.label || type,
    type,
    span: 6,
  }
  currentConfig.query.fields.push(field)
  selectedQueryField.value = field
}

// 同步到数据库的字段列表
const syncFields = computed(() => {
  return currentConfig.table.columns.map(c => ({
    field: c.field,
    label: c.title || c.field,
    type: c.type || 'text',
    required: false
  }))
})

// 导入配置
function handleImportConfig(config: any) {
  Object.assign(currentConfig, config)
}

// 添加表格列
function addColumn(type: string) {
  const column = {
    key: `col_${Date.now()}`,
    field: '',
    title: columnTypes.find(t => t.type === type)?.label || type,
    type,
    width: 120,
  }
  currentConfig.table.columns.push(column)
  selectedColumn.value = column
}

// 添加按钮
function addButton(btn: any) {
  const button = {
    key: `btn_${Date.now()}`,
    type: btn.type,
    label: btn.label,
    icon: btn.icon,
    position: btn.position,
    actionType: 'api',
    apiUrl: '',
  }
  if (btn.position === 'toolbar') {
    currentConfig.actions.toolbar.push(button)
  } else {
    currentConfig.actions.row.push(button)
  }
  selectedButton.value = button
}

// 删除
function removeQueryField(index: number) {
  currentConfig.query.fields.splice(index, 1)
  selectedQueryField.value = null
}

function removeColumn(index: number) {
  currentConfig.table.columns.splice(index, 1)
  selectedColumn.value = null
}

function removeToolbarButton(index: number) {
  currentConfig.actions.toolbar.splice(index, 1)
  selectedButton.value = null
}

function removeRowButton(index: number) {
  currentConfig.actions.row.splice(index, 1)
  selectedButton.value = null
}

// 加载配置
async function loadConfig(id: string) {
  try {
    const res = await getConfigDetail(id)
    if (res) {
      currentConfig.code = res.code
      currentConfig.name = res.name

      if (res.schemaJson) {
        const schema = typeof res.schemaJson === 'string'
          ? JSON.parse(res.schemaJson)
          : res.schemaJson
        Object.assign(currentConfig, schema)
      }

      hasUnsavedChanges.value = false
      message.success('配置加载成功')
    }
  } catch (error) {
    console.error('加载配置失败:', error)
    message.error('加载配置失败，请检查网络连接')
  }
}

// 保存
async function handleSave() {
  if (!currentConfig.code || !currentConfig.name) {
    message.warning('请填写配置编码和名称')
    return
  }

  try {
    const saveData = {
      id: configId.value || undefined,
      code: currentConfig.code,
      name: currentConfig.name,
      type: 'workbench',
      schemaJson: JSON.stringify(currentConfig),
    }

    const res = await saveConfig(saveData)

    if (res?.id && !configId.value) {
      configId.value = res.id
      router.replace({
        path: route.path,
        query: { ...route.query, id: res.id, type: 'edit' }
      })
    }

    hasUnsavedChanges.value = false
    message.success('保存成功')
  } catch (error) {
    console.error('保存配置失败:', error)
    message.error('保存失败，请检查网络连接')
  }
}

// 触发自动保存（防抖）
function triggerAutoSave() {
  if (autoSaveTimer) clearTimeout(autoSaveTimer)
  autoSaveTimer = setTimeout(() => {
    if (hasUnsavedChanges.value && currentConfig.code && currentConfig.name) {
      doAutoSave()
    }
  }, 3000) // 3秒后自动保存
}

// 执行自动保存
async function doAutoSave() {
  if (isSaving.value) return
  isSaving.value = true
  try {
    // 保存到 localStorage 作为草稿
    const draftKey = `lowcode_workbench_draft_${currentConfig.code || 'new'}`
    localStorage.setItem(draftKey, JSON.stringify(currentConfig))
    hasUnsavedChanges.value = false
    lastSaveTime.value = new Date().toLocaleTimeString()
  } catch (e) {
    console.error('自动保存失败:', e)
  } finally {
    isSaving.value = false
  }
}

// 监听配置变化
watch(
  () => [currentConfig.code, currentConfig.name, currentConfig.basic, currentConfig.dataSource, currentConfig.query, currentConfig.table, currentConfig.actions],
  () => {
    hasUnsavedChanges.value = true
    if (autoSaveEnabled.value) {
      triggerAutoSave()
    }
  },
  { deep: true }
)

// 未保存提示
const handleBeforeUnload = (e: BeforeUnloadEvent) => {
  if (hasUnsavedChanges.value) {
    e.preventDefault()
    e.returnValue = '您有未保存的更改，确定要离开吗？'
    return e.returnValue
  }
}

// 快捷键
function handleKeyDown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault()
    handleSave()
  }
}

// 预览
function handlePreview() {
  message.info('预览功能开发中')
}

// 复制JSON
function copyJson() {
  navigator.clipboard.writeText(jsonPreview.value)
  message.success('已复制到剪贴板')
}
</script>

<template>
  <Page
    title="工作台设计器"
    description="CooMeng Low-Code Platform - 可视化工作台配置"
  >
    <div class="workbench-designer" :class="{ 'is-dark': isDark }">
      <!-- 顶部工具栏 -->
      <div class="designer-toolbar">
        <div class="toolbar-content">
          <a-input v-model:value="currentConfig.code" placeholder="配置编码" style="width: 150px" />
          <a-input v-model:value="currentConfig.name" placeholder="配置名称" style="width: 150px" />
          <a-button @click="showLoadFieldsModal = true">
            <IconifyIcon icon="lucide:database" /> 从数据库加载
          </a-button>
          <a-button type="primary" @click="handleSave">保存</a-button>
          <a-button @click="handlePreview">预览</a-button>
          <a-divider type="vertical" />
          <!-- 自动保存状态 -->
          <a-tooltip>
            <template #title>
              {{ autoSaveEnabled ? '自动保存已开启，每3秒保存草稿' : '手动保存模式' }}
            </template>
            <a-tag v-if="isSaving" color="processing">
              <IconifyIcon icon="lucide:loader-2" class="spin" /> 保存中...
            </a-tag>
            <a-tag v-else-if="hasUnsavedChanges" color="warning">
              <IconifyIcon icon="lucide:alert-circle" /> 未保存
            </a-tag>
            <a-tag v-else-if="lastSaveTime" color="success">
              <IconifyIcon icon="lucide:check-circle" /> {{ lastSaveTime }}
            </a-tag>
            <a-tag v-else color="default">
              <IconifyIcon icon="lucide:save" /> 已保存
            </a-tag>
          </a-tooltip>
          <a-switch v-model:checked="autoSaveEnabled" size="small" checked-children="自动" un-checked-children="手动" />
          <a-divider type="vertical" />
          <!-- 新增功能按钮 -->
          <SyncToDatabase :table-name="currentConfig.dataSource?.tableName || ''" :fields="syncFields" />
          <ConfigImportExport :config="currentConfig" config-type="workbench" @import="handleImportConfig" />
          <LivePreview config-type="workbench" :schema="currentConfig" />
        </div>
      </div>

      <div class="designer-main">
        <!-- 左侧组件面板 -->
        <div class="component-panel">
          <a-tabs size="small">
            <a-tab-pane key="query" tab="查询字段">
              <div class="component-list">
                <div
                  v-for="item in queryFieldTypes"
                  :key="item.type"
                  class="component-item"
                  @click="addQueryField(item.type)"
                >
                  <IconifyIcon :icon="item.icon" class="component-icon" />
                  <span>{{ item.label }}</span>
                </div>
              </div>
            </a-tab-pane>
            <a-tab-pane key="column" tab="表格列">
              <div class="component-list">
                <div
                  v-for="item in columnTypes"
                  :key="item.type"
                  class="component-item"
                  @click="addColumn(item.type)"
                >
                  <IconifyIcon :icon="item.icon" class="component-icon" />
                  <span>{{ item.label }}</span>
                </div>
              </div>
            </a-tab-pane>
            <a-tab-pane key="button" tab="操作按钮">
              <a-tabs size="small" class="button-tabs">
                <a-tab-pane key="toolbar" tab="工具栏按钮">
                  <div class="component-list">
                    <div
                      v-for="item in buttonTypes"
                      :key="'toolbar_' + item.type"
                      class="component-item"
                      @click="addButton({ ...item, position: 'toolbar' })"
                    >
                      <IconifyIcon :icon="item.icon" class="btn-icon" />
                      <span>{{ item.label }}</span>
                    </div>
                  </div>
                </a-tab-pane>
                <a-tab-pane key="row" tab="行操作按钮">
                  <div class="component-list">
                    <div
                      v-for="item in buttonTypes"
                      :key="'row_' + item.type"
                      class="component-item"
                      @click="addButton({ ...item, position: 'row' })"
                    >
                      <IconifyIcon :icon="item.icon" class="btn-icon" />
                      <span>{{ item.label }}</span>
                    </div>
                  </div>
                </a-tab-pane>
              </a-tabs>
            </a-tab-pane>
          </a-tabs>
        </div>

        <!-- 中间设计画布 -->
        <div class="design-canvas">
          <a-tabs v-model:activeKey="activeTab" size="small">
            <!-- 基本信息 -->
            <a-tab-pane key="basic" tab="基本信息">
              <div class="config-section">
                <a-form layout="vertical" size="small">
                  <a-row :gutter="16">
                    <a-col :span="12">
                      <a-form-item label="工作台标题">
                        <a-input v-model:value="currentConfig.basic.title" placeholder="页面标题" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="12">
                      <a-form-item label="布局模式">
                        <a-radio-group v-model:value="currentConfig.basic.layout" button-style="solid">
                          <a-radio-button value="card">卡片式</a-radio-button>
                          <a-radio-button value="simple">简洁式</a-radio-button>
                        </a-radio-group>
                      </a-form-item>
                    </a-col>
                  </a-row>
                  <a-form-item label="描述信息">
                    <a-textarea v-model:value="currentConfig.basic.description" :rows="2" placeholder="页面描述" />
                  </a-form-item>
                  <a-form-item label="提示语">
                    <a-input v-model:value="currentConfig.basic.tips" placeholder="顶部提示信息" />
                  </a-form-item>
                  <a-row :gutter="16">
                    <a-col :span="8">
                      <a-form-item>
                        <a-checkbox v-model:checked="currentConfig.basic.showBreadcrumb">显示面包屑</a-checkbox>
                      </a-form-item>
                    </a-col>
                    <a-col :span="8">
                      <a-form-item>
                        <a-checkbox v-model:checked="currentConfig.basic.showRefresh">显示刷新按钮</a-checkbox>
                      </a-form-item>
                    </a-col>
                  </a-row>
                </a-form>
              </div>
            </a-tab-pane>

            <!-- 数据源 -->
            <a-tab-pane key="dataSource" tab="数据源">
              <div class="config-section">
                <a-form layout="vertical" size="small">
                  <a-form-item label="数据源类型">
                    <a-radio-group v-model:value="currentConfig.dataSource.type" button-style="solid">
                      <a-radio-button value="sql">SQL查询</a-radio-button>
                      <a-radio-button value="api">API接口</a-radio-button>
                    </a-radio-group>
                  </a-form-item>
                  <template v-if="currentConfig.dataSource.type === 'sql'">
                    <a-form-item label="数据表名">
                      <a-input v-model:value="currentConfig.dataSource.tableName" placeholder="如: sys_user" />
                    </a-form-item>
                    <a-divider>SQL可视化构建</a-divider>
                    <SqlBuilder
                      :table-name="currentConfig.dataSource.tableName"
                      :fields="sqlFields"
                      @update:sql="(sql) => currentConfig.dataSource.sql = sql"
                    />
                  </template>
                  <template v-else>
                    <a-form-item label="API地址">
                      <a-input v-model:value="currentConfig.dataSource.apiUrl" placeholder="/api/xxx/page" />
                    </a-form-item>
                  </template>
                  <a-form-item label="每页条数">
                    <a-input-number v-model:value="currentConfig.dataSource.pageSize" :min="5" :max="100" style="width: 100%" />
                  </a-form-item>
                </a-form>
              </div>
            </a-tab-pane>

            <!-- 查询条件 -->
            <a-tab-pane key="query" tab="查询条件">
              <div class="config-section">
                <a-empty v-if="!currentConfig.query.fields.length" description="点击左侧添加查询字段" />
                <VueDraggable
                  v-else
                  v-model="currentConfig.query.fields"
                  :animation="200"
                  item-key="key"
                  class="items-container"
                >
                  <template #item="{ element: field, index }">
                    <div
                      class="config-item"
                      :class="{ selected: selectedQueryField?.key === field.key }"
                      @click="selectedQueryField = field"
                    >
                      <span class="item-label">{{ field.label }} ({{ field.field || '未设置' }})</span>
                      <a-tag size="small">{{ field.type }}</a-tag>
                      <a-button type="text" size="small" danger @click.stop="removeQueryField(index)">
                        <IconifyIcon icon="lucide:x" />
                      </a-button>
                    </div>
                  </template>
                </VueDraggable>
                <a-divider />
                <a-form layout="inline" size="small">
                  <a-form-item>
                    <a-checkbox v-model:checked="currentConfig.query.expandable">可展开收起</a-checkbox>
                  </a-form-item>
                  <a-form-item>
                    <a-checkbox v-model:checked="currentConfig.query.defaultExpand">默认展开</a-checkbox>
                  </a-form-item>
                </a-form>
              </div>
            </a-tab-pane>

            <!-- 表格列 -->
            <a-tab-pane key="table" tab="表格列">
              <div class="config-section">
                <a-empty v-if="!currentConfig.table.columns.length" description="点击左侧添加表格列" />
                <VueDraggable
                  v-else
                  v-model="currentConfig.table.columns"
                  :animation="200"
                  item-key="key"
                  class="items-container"
                >
                  <template #item="{ element: col, index }">
                    <div
                      class="config-item"
                      :class="{ selected: selectedColumn?.key === col.key }"
                      @click="selectedColumn = col"
                    >
                      <span class="item-label">{{ col.title }} ({{ col.field || '未设置' }})</span>
                      <a-tag size="small">{{ col.type }}</a-tag>
                      <a-button type="text" size="small" danger @click.stop="removeColumn(index)">
                        <IconifyIcon icon="lucide:x" />
                      </a-button>
                    </div>
                  </template>
                </VueDraggable>
                <a-divider />
                <a-form layout="inline" size="small">
                  <a-form-item>
                    <a-checkbox v-model:checked="currentConfig.table.showIndex">显示序号</a-checkbox>
                  </a-form-item>
                  <a-form-item>
                    <a-checkbox v-model:checked="currentConfig.table.showSelection">显示选择框</a-checkbox>
                  </a-form-item>
                  <a-form-item>
                    <a-checkbox v-model:checked="currentConfig.table.showSummary">显示合计行</a-checkbox>
                  </a-form-item>
                  <a-form-item>
                    <a-checkbox v-model:checked="currentConfig.table.stripe">斑马纹</a-checkbox>
                  </a-form-item>
                </a-form>
              </div>
            </a-tab-pane>

            <!-- 操作按钮 -->
            <a-tab-pane key="actions" tab="操作按钮">
              <div class="config-section">
                <div class="section-title">工具栏按钮</div>
                <VueDraggable
                  v-model="currentConfig.actions.toolbar"
                  :animation="200"
                  item-key="key"
                  class="items-container"
                >
                  <template #item="{ element: btn, index }">
                    <div
                      class="config-item"
                      :class="{ selected: selectedButton?.key === btn.key }"
                      @click="selectedButton = btn"
                    >
                      <IconifyIcon :icon="btn.icon" />
                      <span class="item-label">{{ btn.label }}</span>
                      <a-button type="text" size="small" danger @click.stop="removeToolbarButton(index)">
                        <IconifyIcon icon="lucide:x" />
                      </a-button>
                    </div>
                  </template>
                </VueDraggable>

                <a-divider />

                <div class="section-title">行操作按钮</div>
                <VueDraggable
                  v-model="currentConfig.actions.row"
                  :animation="200"
                  item-key="key"
                  class="items-container"
                >
                  <template #item="{ element: btn, index }">
                    <div
                      class="config-item"
                      :class="{ selected: selectedButton?.key === btn.key }"
                      @click="selectedButton = btn"
                    >
                      <IconifyIcon :icon="btn.icon" />
                      <span class="item-label">{{ btn.label }}</span>
                      <a-button type="text" size="small" danger @click.stop="removeRowButton(index)">
                        <IconifyIcon icon="lucide:x" />
                      </a-button>
                    </div>
                  </template>
                </VueDraggable>
              </div>
            </a-tab-pane>

            <!-- JSON预览 -->
            <a-tab-pane key="json" tab="JSON预览">
              <div class="config-section">
                <div class="json-toolbar">
                  <a-button size="small" @click="copyJson">
                    <IconifyIcon icon="lucide:copy" /> 复制
                  </a-button>
                </div>
                <pre class="json-preview">{{ jsonPreview }}</pre>
              </div>
            </a-tab-pane>
          </a-tabs>
        </div>

        <!-- 右侧属性面板 -->
        <div class="property-panel">
          <div class="panel-title">属性配置</div>

          <!-- 查询字段属性 -->
          <div v-if="selectedQueryField" class="property-form">
            <a-form layout="vertical" size="small">
              <a-collapse :bordered="false" :default-active-key="['basic', 'state', 'data']">
                <a-collapse-panel key="basic" header="基础配置">
                  <a-form-item label="字段名">
                    <a-input v-model:value="selectedQueryField.field" />
                  </a-form-item>
                  <a-form-item label="标签">
                    <a-input v-model:value="selectedQueryField.label" />
                  </a-form-item>
                  <a-form-item label="占位符">
                    <a-input v-model:value="selectedQueryField.placeholder" />
                  </a-form-item>
                  <a-form-item label="栅格宽度">
                    <a-slider v-model:value="selectedQueryField.span" :min="1" :max="24" :marks="{6: '6', 8: '8', 12: '12', 24: '24'}" />
                  </a-form-item>
                  <a-form-item label="默认值类型">
                    <a-radio-group v-model:value="selectedQueryField.defaultValueType" size="small">
                      <a-radio value="fixed">固定值</a-radio>
                      <a-radio value="dynamic">动态值</a-radio>
                    </a-radio-group>
                  </a-form-item>
                  <a-form-item v-if="selectedQueryField.defaultValueType === 'fixed'" label="固定值">
                    <a-input v-model:value="selectedQueryField.defaultValue" placeholder="输入固定默认值" />
                  </a-form-item>
                  <a-form-item v-else-if="selectedQueryField.defaultValueType === 'dynamic'" label="动态来源">
                    <a-select v-model:value="selectedQueryField.defaultValue" placeholder="选择动态值来源" size="small">
                      <a-select-option value="$currentUserId">当前用户ID</a-select-option>
                      <a-select-option value="$currentUserName">当前用户名</a-select-option>
                      <a-select-option value="$currentDeptId">当前部门ID</a-select-option>
                      <a-select-option value="{today}">当前日期</a-select-option>
                      <a-select-option value="{now}">当前时间</a-select-option>
                    </a-select>
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="state" header="状态配置">
                  <a-row :gutter="[8, 8]">
                    <a-col :span="12">
                      <div class="status-switch-item">
                        <span class="switch-label">必填</span>
                        <a-switch v-model:checked="selectedQueryField.required" size="small" />
                      </div>
                    </a-col>
                    <a-col :span="12">
                      <div class="status-switch-item">
                        <span class="switch-label">隐藏</span>
                        <a-switch v-model:checked="selectedQueryField.hidden" size="small" />
                      </div>
                    </a-col>
                    <a-col :span="12">
                      <div class="status-switch-item">
                        <span class="switch-label">禁用</span>
                        <a-switch v-model:checked="selectedQueryField.disabled" size="small" />
                      </div>
                    </a-col>
                    <a-col :span="12">
                      <div class="status-switch-item">
                        <span class="switch-label">可清除</span>
                        <a-switch v-model:checked="selectedQueryField.clearable" size="small" />
                      </div>
                    </a-col>
                  </a-row>
                </a-collapse-panel>
                <a-collapse-panel key="data" header="数据配置">
                  <a-form-item label="查询操作符">
                    <a-select v-model:value="selectedQueryField.operator" placeholder="选择操作符">
                      <a-select-option value="eq">=（等于）</a-select-option>
                      <a-select-option value="ne">!=（不等于）</a-select-option>
                      <a-select-option value="like">LIKE（模糊）</a-select-option>
                      <a-select-option value="gt">&gt;（大于）</a-select-option>
                      <a-select-option value="gte">&gt;=（大于等于）</a-select-option>
                      <a-select-option value="lt">&lt;（小于）</a-select-option>
                      <a-select-option value="lte">&lt;=（小于等于）</a-select-option>
                      <a-select-option value="in">IN（包含）</a-select-option>
                      <a-select-option value="between">BETWEEN（区间）</a-select-option>
                    </a-select>
                  </a-form-item>
                  <a-form-item v-if="['select', 'multiSelect', 'radio', 'checkbox'].includes(selectedQueryField.type)" label="数据来源">
                    <a-radio-group v-model:value="selectedQueryField.dataSource" button-style="solid" size="small">
                      <a-radio-button value="static">静态</a-radio-button>
                      <a-radio-button value="dict">字典</a-radio-button>
                      <a-radio-button value="api">接口</a-radio-button>
                    </a-radio-group>
                  </a-form-item>
                  <a-form-item v-if="selectedQueryField.dataSource === 'dict'" label="字典类型">
                    <a-select
                      v-model:value="selectedQueryField.dictType"
                      placeholder="搜索或选择字典编码"
                      show-search
                      :options="dictTypeList"
                      :filter-option="dictTypeFilterOption"
                      allow-clear
                      @focus="loadDictTypeList"
                    />
                  </a-form-item>
                  <a-form-item v-if="selectedQueryField.dataSource === 'api'" label="接口地址">
                    <a-input v-model:value="selectedQueryField.apiUrl" placeholder="/api/xxx/list" />
                  </a-form-item>
                  <a-form-item v-if="['date', 'dateRange', 'datetime'].includes(selectedQueryField.type)" label="日期格式">
                    <a-select v-model:value="selectedQueryField.format" placeholder="选择格式">
                      <a-select-option value="YYYY-MM-DD">YYYY-MM-DD</a-select-option>
                      <a-select-option value="YYYY-MM-DD HH:mm:ss">YYYY-MM-DD HH:mm:ss</a-select-option>
                    </a-select>
                  </a-form-item>
                  <a-form-item v-if="['number', 'numberRange'].includes(selectedQueryField.type)" label="小数位数">
                    <a-input-number v-model:value="selectedQueryField.precision" :min="0" :max="4" style="width: 100%" />
                  </a-form-item>
                </a-collapse-panel>
              </a-collapse>
            </a-form>
          </div>

          <!-- 表格列属性 -->
          <div v-else-if="selectedColumn" class="property-form">
            <a-form layout="vertical" size="small">
              <a-collapse :bordered="false" :default-active-key="['basic', 'display', 'data']">
                <a-collapse-panel key="basic" header="基础配置">
                  <a-form-item label="字段名">
                    <a-input v-model:value="selectedColumn.field" />
                  </a-form-item>
                  <a-form-item label="标题">
                    <a-input v-model:value="selectedColumn.title" />
                  </a-form-item>
                  <a-form-item label="宽度">
                    <a-input-number v-model:value="selectedColumn.width" :min="50" :max="500" style="width: 100%" />
                  </a-form-item>
                  <a-form-item label="最小宽度">
                    <a-input-number v-model:value="selectedColumn.minWidth" :min="50" :max="300" style="width: 100%" />
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="display" header="显示配置">
                  <a-form-item label="对齐方式">
                    <a-radio-group v-model:value="selectedColumn.align" button-style="solid" size="small">
                      <a-radio-button value="left">左</a-radio-button>
                      <a-radio-button value="center">中</a-radio-button>
                      <a-radio-button value="right">右</a-radio-button>
                    </a-radio-group>
                  </a-form-item>
                  <a-form-item label="固定">
                    <a-radio-group v-model:value="selectedColumn.fixed" button-style="solid" size="small">
                      <a-radio-button :value="undefined">不固定</a-radio-button>
                      <a-radio-button value="left">左</a-radio-button>
                      <a-radio-button value="right">右</a-radio-button>
                    </a-radio-group>
                  </a-form-item>
                  <a-row :gutter="[8, 8]">
                    <a-col :span="12">
                      <div class="status-switch-item">
                        <span class="switch-label">可排序</span>
                        <a-switch v-model:checked="selectedColumn.sortable" size="small" />
                      </div>
                    </a-col>
                    <a-col :span="12">
                      <div class="status-switch-item">
                        <span class="switch-label">隐藏</span>
                        <a-switch v-model:checked="selectedColumn.hidden" size="small" />
                      </div>
                    </a-col>
                    <a-col :span="12">
                      <div class="status-switch-item">
                        <span class="switch-label">超出省略</span>
                        <a-switch v-model:checked="selectedColumn.ellipsis" size="small" />
                      </div>
                    </a-col>
                    <a-col :span="12">
                      <div class="status-switch-item">
                        <span class="switch-label">可复制</span>
                        <a-switch v-model:checked="selectedColumn.copyable" size="small" />
                      </div>
                    </a-col>
                  </a-row>
                </a-collapse-panel>
                <a-collapse-panel key="data" header="数据配置">
                  <a-form-item label="空值显示">
                    <a-input v-model:value="selectedColumn.emptyText" placeholder="--" />
                  </a-form-item>
                  <a-form-item label="前缀">
                    <a-input v-model:value="selectedColumn.prefix" placeholder="如: ¥" />
                  </a-form-item>
                  <a-form-item label="后缀">
                    <a-input v-model:value="selectedColumn.suffix" placeholder="如: 元" />
                  </a-form-item>
                  <a-form-item v-if="selectedColumn.type === 'dict'" label="字典类型">
                    <a-select
                      v-model:value="selectedColumn.dictType"
                      placeholder="搜索或选择字典编码"
                      show-search
                      :options="dictTypeList"
                      :filter-option="dictTypeFilterOption"
                      allow-clear
                      @focus="loadDictTypeList"
                    />
                  </a-form-item>
                  <a-form-item v-if="['date', 'datetime'].includes(selectedColumn.type)" label="日期格式">
                    <a-select v-model:value="selectedColumn.format" placeholder="选择格式">
                      <a-select-option value="YYYY-MM-DD">YYYY-MM-DD</a-select-option>
                      <a-select-option value="YYYY-MM-DD HH:mm:ss">YYYY-MM-DD HH:mm:ss</a-select-option>
                    </a-select>
                  </a-form-item>
                  <a-form-item v-if="selectedColumn.type === 'money'" label="小数位数">
                    <a-input-number v-model:value="selectedColumn.precision" :min="0" :max="4" style="width: 100%" />
                  </a-form-item>
                  <a-form-item v-if="selectedColumn.type === 'link'" label="链接地址">
                    <a-input v-model:value="selectedColumn.linkUrl" placeholder="/detail/${id}" />
                  </a-form-item>
                </a-collapse-panel>
              </a-collapse>
            </a-form>
          </div>

          <!-- 按钮属性 -->
          <div v-else-if="selectedButton" class="property-form">
            <a-form layout="vertical" size="small">
              <a-collapse :bordered="false" :default-active-key="['basic', 'selection', 'action']">
                <a-collapse-panel key="basic" header="基础配置">
                  <a-form-item label="按钮标签">
                    <a-input v-model:value="selectedButton.label" />
                  </a-form-item>
                  <a-form-item label="图标">
                    <a-input v-model:value="selectedButton.icon" placeholder="lucide:xxx" />
                  </a-form-item>
                  <a-form-item label="按钮类型">
                    <a-select v-model:value="selectedButton.btnType" placeholder="选择样式">
                      <a-select-option value="primary">主要按钮</a-select-option>
                      <a-select-option value="default">默认按钮</a-select-option>
                      <a-select-option value="dashed">虚线按钮</a-select-option>
                      <a-select-option value="link">链接按钮</a-select-option>
                      <a-select-option value="text">文本按钮</a-select-option>
                    </a-select>
                  </a-form-item>
                  <a-form-item label="危险按钮">
                    <a-switch v-model:checked="selectedButton.danger" size="small" />
                  </a-form-item>
                </a-collapse-panel>

                <a-collapse-panel key="selection" header="选择约束">
                  <a-form-item label="最少选择">
                    <a-input-number
                      v-model:value="selectedButton.minSelection"
                      :min="0"
                      :max="100"
                      placeholder="0表示不限"
                      style="width: 100%"
                    />
                    <div class="form-item-tip">执行操作前需选择的最少行数，0表示不限</div>
                  </a-form-item>
                  <a-form-item label="最多选择">
                    <a-input-number
                      v-model:value="selectedButton.maxSelection"
                      :min="0"
                      :max="1000"
                      placeholder="0表示不限"
                      style="width: 100%"
                    />
                    <div class="form-item-tip">执行操作前需选择的最多行数，0表示不限</div>
                  </a-form-item>
                  <a-form-item label="选择提示">
                    <a-input v-model:value="selectedButton.selectionTip" placeholder="请至少选择一条数据" />
                  </a-form-item>
                </a-collapse-panel>

                <a-collapse-panel key="action" header="操作配置">
                  <a-form-item label="操作类型">
                    <a-select v-model:value="selectedButton.actionType">
                      <a-select-option value="api">调用接口</a-select-option>
                      <a-select-option value="modal">弹窗表单</a-select-option>
                      <a-select-option value="drawer">抽屉表单</a-select-option>
                      <a-select-option value="page">跳转页面</a-select-option>
                      <a-select-option value="download">下载文件</a-select-option>
                      <a-select-option value="print">打印</a-select-option>
                    </a-select>
                  </a-form-item>
                  <a-form-item label="接口地址">
                    <a-input v-model:value="selectedButton.apiUrl" placeholder="/api/xxx" />
                  </a-form-item>
                  <a-form-item label="请求方法">
                    <a-select v-model:value="selectedButton.method" placeholder="POST">
                      <a-select-option value="GET">GET</a-select-option>
                      <a-select-option value="POST">POST</a-select-option>
                      <a-select-option value="PUT">PUT</a-select-option>
                      <a-select-option value="DELETE">DELETE</a-select-option>
                    </a-select>
                  </a-form-item>
                  <a-form-item label="二次确认">
                    <a-switch v-model:checked="selectedButton.confirm" size="small" />
                  </a-form-item>
                  <a-form-item v-if="selectedButton.confirm" label="确认文案">
                    <a-input v-model:value="selectedButton.confirmText" placeholder="确定执行此操作吗？" />
                  </a-form-item>
                  <a-form-item label="成功提示">
                    <a-input v-model:value="selectedButton.successMsg" placeholder="操作成功" />
                  </a-form-item>
                  <a-form-item label="刷新列表">
                    <a-switch v-model:checked="selectedButton.refreshAfter" size="small" />
                    <span class="form-item-tip" style="margin-left: 8px">操作完成后刷新</span>
                  </a-form-item>
                </a-collapse-panel>

                <a-collapse-panel key="permission" header="权限控制">
                  <a-form-item label="权限标识">
                    <a-input v-model:value="selectedButton.permission" placeholder="system:user:export" />
                  </a-form-item>
                  <a-form-item label="角色限制">
                    <a-select v-model:value="selectedButton.roles" mode="tags" placeholder="输入角色编码">
                    </a-select>
                  </a-form-item>
                  <a-form-item label="隐藏按钮">
                    <a-switch v-model:checked="selectedButton.hidden" size="small" />
                  </a-form-item>
                  <a-form-item label="禁用按钮">
                    <a-switch v-model:checked="selectedButton.disabled" size="small" />
                  </a-form-item>
                </a-collapse-panel>
              </a-collapse>
            </a-form>
          </div>

          <a-empty v-else description="选择元素查看属性" />
        </div>
      </div>
    </div>
  </Page>
</template>

<style scoped>
.workbench-designer {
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
  background: var(--designer-bg);
  border-radius: 8px;
  overflow: hidden;
}

.is-dark {
  --designer-bg: #1a1a1a;
  --designer-panel-bg: #262626;
  --designer-border: #3a3a3a;
}

.designer-toolbar {
  padding: 12px 16px;
  background: var(--designer-panel-bg);
  border-bottom: 1px solid var(--designer-border);

  .toolbar-content {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;

    :deep(.ant-divider-vertical) {
      margin: 0;
    }

    :deep(.ant-tag) {
      margin-inline-end: 0;
    }
  }
}

.designer-main {
  flex: 1;
  display: flex;
  gap: 12px;
  padding: 12px;
  background: var(--designer-bg);
  overflow: hidden;
}

.component-panel {
  width: 200px;
  background: var(--designer-panel-bg);
  border-radius: 6px;
  border: 1px solid var(--designer-border);
  overflow: hidden;

  :deep(.ant-tabs-nav) {
    margin: 0 0 0 12px;
  }

  :deep(.ant-tabs-tab + .ant-tabs-tab) {
    margin: 0 0 0 12px;
  }
}

.button-tabs {
  :deep(.ant-tabs-nav) {
    margin: 0;
    padding: 0 8px;

    &::before {
      border-bottom: none;
    }
  }

  :deep(.ant-tabs-tab) {
    padding: 6px 12px;
    font-size: 12px;
    background: var(--designer-title-bg);
    border-radius: 4px 4px 0 0;
    margin: 0 !important;
  }

  :deep(.ant-tabs-tab + .ant-tabs-tab) {
    margin-left: 4px !important;
  }

  :deep(.ant-tabs-tab-active) {
    background: var(--designer-panel-bg);
  }

  :deep(.ant-tabs-content-holder) {
    overflow: visible;
  }

  :deep(.ant-tabs-content) {
    height: auto;
  }

  :deep(.ant-tabs-tabpane) {
    padding: 0;
  }
}

.component-list {
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.component-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid var(--designer-border);
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s;
}

.component-item:hover {
  border-color: var(--designer-primary);
  background: #e6f7ff;
}

.component-icon {
  font-size: 16px;
  color: #1890ff;
  flex-shrink: 0;
}

.btn-icon {
  font-size: 14px;
  color: #1890ff;
}

.design-canvas {
  flex: 1;
  background: var(--designer-panel-bg);
  border-radius: 6px;
  border: 1px solid var(--designer-border);
  overflow: hidden;
  padding: 0 12px 12px;

  :deep(.ant-tabs-nav) {
    margin: 0;
  }

  :deep(.ant-tabs-tab + .ant-tabs-tab) {
    margin: 0 0 0 12px;
  }
}

.config-section {
  min-height: 200px;
  padding-top: 12px;
}

.section-title {
  font-weight: 500;
  margin-bottom: 12px;
  color: #666;
}

.items-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.config-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: #fafafa;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.config-item:hover {
  border-color: var(--designer-primary);
}

.config-item.selected {
  border-color: var(--designer-primary);
  background: #e6f7ff;
}

.item-label {
  flex: 1;
  font-size: 13px;
}

.property-panel {
  width: 280px;
  background: var(--designer-panel-bg);
  border-left: 1px solid var(--designer-border);
  overflow-y: auto;
}

.panel-title {
  padding: 12px 16px;
  font-weight: 500;
  border-bottom: 1px solid var(--designer-border);
}

.property-form {
  padding: 12px;
}

.json-toolbar {
  margin-bottom: 12px;
}

.json-preview {
  margin: 0;
  padding: 12px;
  background: #f5f5f5;
  border-radius: 4px;
  font-size: 12px;
  white-space: pre-wrap;
  overflow: auto;
  max-height: calc(100vh - 350px);
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.status-switch-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 8px;
  background: #fafafa;
  border-radius: 4px;

  .switch-label {
    font-size: 12px;
    color: #666;
  }
}

.form-item-tip {
  font-size: 11px;
  color: #999;
  margin-top: 4px;
}
</style>
