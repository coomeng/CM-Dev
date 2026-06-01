<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 列表设计器
 */
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { Page } from '@vben/common-ui'
import { IconifyIcon } from '@vben/icons'
import { message } from 'ant-design-vue'
import { useRoute, useRouter } from 'vue-router'
import VueDraggable from 'vuedraggable'
import SqlBuilder from '../components/SqlBuilder.vue'
import SyncToDatabase from '../components/SyncToDatabase.vue'
import ConfigImportExport from '../components/ConfigImportExport.vue'
import LivePreview from '../components/LivePreview.vue'
import ButtonConfigEnhanced from '../components/ButtonConfigEnhanced.vue'
import AutoFieldName from '../components/AutoFieldName.vue'
import LifecycleHooks from '../components/LifecycleHooks.vue'
import { saveConfig, getConfigDetail, getDatabaseTables, getTableSchema } from '#/api/cm-lowcode/config'
import { getSimpleDictTypeList } from '#/api/system/dict/type/index'
import { pinyinFilterOption } from '#/utils/pinyin-filter'

import type { ListSchema, QueryFieldSchema, TableColumnSchema, ActionButtonSchema } from '../../shared/types/list'

defineOptions({ name: 'CmLowcodeListDesigner' })

// 路由
const route = useRoute()
const router = useRouter()
const configId = ref('')
const isLoading = ref(false)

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

// 深色模式检测
const isDark = ref(false)
const updateDarkMode = () => {
  isDark.value = document.documentElement.classList.contains('dark')
}
let observer: MutationObserver | null = null

// 自动保存相关
const autoSaveEnabled = ref(true)
const hasUnsavedChanges = ref(false)
const lastSaveTime = ref('')
const isSaving = ref(false)
let autoSaveTimer: ReturnType<typeof setTimeout> | null = null

// 离开页面前提示
const handleBeforeUnload = (e: BeforeUnloadEvent) => {
  if (hasUnsavedChanges.value) {
    e.preventDefault()
    e.returnValue = '您有未保存的更改，确定要离开吗？'
    return e.returnValue
  }
}

// Ctrl+S 快捷保存
function handleKeyDown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault()
    handleSave()
  }
}

onMounted(async () => {
  updateDarkMode()
  observer = new MutationObserver(updateDarkMode)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  window.addEventListener('beforeunload', handleBeforeUnload)
  window.addEventListener('keydown', handleKeyDown)

  // 加载配置数据
  const id = route.query.id as string
  if (id) {
    configId.value = id
    await loadConfig(id)
  }
})
onUnmounted(() => {
  observer?.disconnect()
  if (autoSaveTimer) clearTimeout(autoSaveTimer)
  window.removeEventListener('beforeunload', handleBeforeUnload)
  window.removeEventListener('keydown', handleKeyDown)
})

// 加载配置
async function loadConfig(id: string) {
  isLoading.value = true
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
  } finally {
    isLoading.value = false
  }
}

// 当前编辑的配置
const currentConfig = reactive<Partial<ListSchema>>({
  code: '',
  name: '',
  type: 'list',
  query: {
    fields: [],
    layout: { columns: 4 },
  },
  table: {
    columns: [],
    rowKey: 'id',
    pagination: { pageSize: 10 },
  },
  toolbar: {
    buttons: [],
  },
  api: {
    list: '',
    delete: '',
    export: '',
  },
  dataSource: {
    tableName: '',
    sql: '',
  },
  lifecycleHooks: {},
  independentSearchFields: [],
})

// SQL构建器字段列表
const sqlFields = computed(() => {
  return currentConfig.table?.columns?.map(c => ({
    field: c.field,
    label: c.title || c.field
  })) || []
})

// 同步到数据库的字段列表
const syncFields = computed(() => {
  return currentConfig.table?.columns?.map(c => ({
    field: c.field,
    label: c.title || c.field,
    type: c.type || 'text',
    required: false
  })) || []
})

// 导入配置
function handleImportConfig(config: any) {
  Object.assign(currentConfig, config)
}

// 当前激活的配置Tab
const activeTab = ref('query')

// 选中的查询字段
const selectedQueryField = ref<QueryFieldSchema | null>(null)

// 选中的表格列
const selectedColumn = ref<TableColumnSchema | null>(null)

// 选中的按钮
const selectedButton = ref<ActionButtonSchema | null>(null)

// 从数据库加载字段相关
const showLoadFieldsModal = ref(false)
const loadingTables = ref(false)
const tableOptions = ref<Array<{label: string, value: string}>>([])
const tableColumns = ref<Array<{field: string, label: string, dataType: string, componentType: string, tableName?: string, displayLabel?: string}>>([])
const loadFieldsForm = reactive({
  tableNames: [] as string[],  // 支持多选
  selectedFields: [] as string[],
  loadAs: 'both' as 'query' | 'column' | 'both'
})

// 监听弹窗打开，自动加载数据表列表
watch(showLoadFieldsModal, (open) => {
  if (open && tableOptions.value.length === 0) {
    searchTables('')
  }
})

// 搜索数据表（使用 API 函数）
async function searchTables(keyword: string = '') {
  loadingTables.value = true
  try {
    const data = await getDatabaseTables(keyword || '')
    tableOptions.value = (data || []).map((t: any) => ({
      label: t.tableComment ? `${t.tableName} (${t.tableComment})` : t.tableName,
      value: t.tableName
    }))
  } catch (e) {
    console.error('搜索表失败:', e)
  } finally {
    loadingTables.value = false
  }
}

// 加载表字段（支持多表）
async function loadTableColumns(tableNames: string[]) {
  if (!tableNames || tableNames.length === 0) {
    tableColumns.value = []
    return
  }
  try {
    const allColumns: any[] = []
    for (const tableName of tableNames) {
      const data = await getTableSchema(tableName)
      if (data) {
        // 为每个字段添加表名前缀标识
        const columnsWithTable = data.map((col: any) => ({
          ...col,
          tableName,
          displayLabel: tableNames.length > 1 ? `${col.label} (${tableName})` : col.label
        }))
        allColumns.push(...columnsWithTable)
      }
    }
    tableColumns.value = allColumns
    // 默认全选（排除主键和系统字段）
    loadFieldsForm.selectedFields = tableColumns.value
      .filter((c: any) => !c.isPrimaryKey && !['creator', 'updater', 'create_time', 'update_time', 'deleted', 'tenant_id'].includes(c.columnName))
      .map((c: any) => c.field)
  } catch (e) {
    console.error('加载字段失败:', e)
  }
}

// 获取简短表名（去掉前缀，只保留关键词）
function getShortTableName(tableName: string): string {
  if (!tableName) return ''
  // 去掉常见前缀，提取关键词
  const shortName = tableName
    .replace(/^(cmge_|cm_|erp_|sys_)/, '')
    .replace(/_bill$|_detail$/, '') // 去掉后缀
    .replace(/_/g, ' ')
  // 取最后两个单词
  const words = shortName.split(' ')
  return words.length > 2 ? words.slice(-2).join(' ') : shortName
}

// 按表分组的字段
const groupedTableColumns = computed(() => {
  const groups: Record<string, typeof tableColumns.value> = {}
  tableColumns.value.forEach(col => {
    const key = col.tableName || 'default'
    if (!groups[key]) groups[key] = []
    groups[key].push(col)
  })
  return groups
})

// 全选当前表的字段
function selectAllFields(tableName: string) {
  const fields = tableColumns.value
    .filter(c => (c.tableName || 'default') === tableName)
    .map(c => c.field)
  loadFieldsForm.selectedFields = [...new Set([...loadFieldsForm.selectedFields, ...fields])]
}

// 反选当前表的字段
function unselectAllFields(tableName: string) {
  const fields = tableColumns.value
    .filter(c => (c.tableName || 'default') === tableName)
    .map(c => c.field)
  loadFieldsForm.selectedFields = loadFieldsForm.selectedFields.filter(f => !fields.includes(f))
}

// 处理加载字段
function handleLoadFields() {
  if (!loadFieldsForm.selectedFields.length) {
    message.warning('请选择要加载的字段')
    return
  }

  const selectedCols = tableColumns.value.filter(c => loadFieldsForm.selectedFields.includes(c.field))

  // 加载为查询字段
  if (loadFieldsForm.loadAs === 'query' || loadFieldsForm.loadAs === 'both') {
    selectedCols.forEach(col => {
      // 检查是否已存在
      const exists = currentConfig.query?.fields?.some(f => f.field === col.field)
      if (!exists) {
        currentConfig.query?.fields?.push({
          field: col.field,
          label: col.label,
          type: mapToQueryFieldType(col.componentType),
          placeholder: `请输入${col.label}`,
          span: 6
        } as QueryFieldSchema)
      }
    })
  }

  // 加载为表格列
  if (loadFieldsForm.loadAs === 'column' || loadFieldsForm.loadAs === 'both') {
    selectedCols.forEach(col => {
      // 检查是否已存在
      const exists = currentConfig.table?.columns?.some(c => c.field === col.field)
      if (!exists) {
        currentConfig.table?.columns?.push({
          field: col.field,
          title: col.label,
          type: mapToColumnType(col.componentType),
          width: 120,
          align: 'left'
        } as TableColumnSchema)
      }
    })
  }

  showLoadFieldsModal.value = false
  message.success(`已加载 ${selectedCols.length} 个字段`)
}

// 映射到查询字段类型
function mapToQueryFieldType(componentType: string): string {
  const map: Record<string, string> = {
    'input': 'input',
    'textarea': 'input',
    'number': 'number',
    'select': 'select',
    'date': 'date',
    'datetime': 'datetime',
    'time': 'time',
    'switch': 'select',
    'user': 'user',
    'dept': 'dept',
    'upload': 'input',
    'uploadImage': 'input'
  }
  return map[componentType] || 'input'
}

// 映射到表格列类型
function mapToColumnType(componentType: string): string {
  const map: Record<string, string> = {
    'input': 'text',
    'textarea': 'text',
    'number': 'number',
    'select': 'dict',
    'date': 'date',
    'datetime': 'datetime',
    'time': 'time',
    'switch': 'status',
    'user': 'user',
    'dept': 'dept',
    'upload': 'file',
    'uploadImage': 'image'
  }
  return map[componentType] || 'text'
}

// 查询字段类型（带分类，与主从表设计器对齐）
const queryFieldTypes = [
  // 基础输入
  { type: 'input', label: '输入框', icon: 'lucide:text-cursor-input', category: 'basic' },
  { type: 'textarea', label: '多行文本', icon: 'lucide:align-left', category: 'basic' },
  { type: 'number', label: '数字', icon: 'lucide:hash', category: 'basic' },
  { type: 'numberRange', label: '数字范围', icon: 'lucide:between-horizontal-start', category: 'basic' },
  { type: 'inputNumber', label: '可编辑数字', icon: 'lucide:calculator', category: 'basic' },
  { type: 'money', label: '金额', icon: 'lucide:dollar-sign', category: 'basic' },
  { type: 'percent', label: '百分比', icon: 'lucide:percent', category: 'basic' },
  // 选择器
  { type: 'select', label: '下拉选择', icon: 'lucide:chevron-down-square', category: 'select' },
  { type: 'multiSelect', label: '多选下拉', icon: 'lucide:list-checks', category: 'select' },
  { type: 'inputSelect', label: '可编辑下拉', icon: 'lucide:list', category: 'select' },
  { type: 'radio', label: '单选按钮', icon: 'lucide:circle-dot', category: 'select' },
  { type: 'checkbox', label: '复选框', icon: 'lucide:check-square', category: 'select' },
  { type: 'switch', label: '开关', icon: 'lucide:toggle-right', category: 'select' },
  // 日期时间
  { type: 'date', label: '日期', icon: 'lucide:calendar', category: 'date' },
  { type: 'dateRange', label: '日期范围', icon: 'lucide:calendar-range', category: 'date' },
  { type: 'datetime', label: '日期时间', icon: 'lucide:calendar-clock', category: 'date' },
  { type: 'time', label: '时间', icon: 'lucide:clock', category: 'date' },
  { type: 'inputDate', label: '可编辑日期', icon: 'lucide:calendar-days', category: 'date' },
  // 高级组件
  { type: 'cascader', label: '级联选择', icon: 'lucide:git-branch', category: 'advanced' },
  { type: 'treeSelect', label: '树选择', icon: 'lucide:folder-tree', category: 'advanced' },
  { type: 'user', label: '用户选择', icon: 'lucide:user', category: 'advanced' },
  { type: 'dept', label: '部门选择', icon: 'lucide:building-2', category: 'advanced' },
  { type: 'dict', label: '字典选择', icon: 'lucide:book-open', category: 'advanced' },
  { type: 'status', label: '状态', icon: 'lucide:circle', category: 'advanced' },
  { type: 'tag', label: '标签', icon: 'lucide:tag', category: 'advanced' },
]

// 查询字段组件类型分组下拉选项
const queryFieldTypeOptions = computed(() => {
  const categories = [
    { key: 'basic', label: '基础输入' },
    { key: 'select', label: '选择器' },
    { key: 'date', label: '日期时间' },
    { key: 'advanced', label: '高级组件' },
  ]
  return categories.map(cat => ({
    label: cat.label,
    options: queryFieldTypes
      .filter(f => f.category === cat.key)
      .map(ft => ({ label: ft.label, value: ft.type })),
  }))
})

// 表格列类型（带分类，与主从表设计器对齐）
const columnTypes = [
  // 基础类型
  { type: 'text', label: '文本', icon: 'lucide:type', category: 'basic' },
  { type: 'textarea', label: '多行文本', icon: 'lucide:align-left', category: 'basic' },
  { type: 'number', label: '数字', icon: 'lucide:hash', category: 'basic' },
  { type: 'inputNumber', label: '可编辑数字', icon: 'lucide:calculator', category: 'basic' },
  { type: 'money', label: '金额', icon: 'lucide:dollar-sign', category: 'basic' },
  { type: 'percent', label: '百分比', icon: 'lucide:percent', category: 'basic' },
  // 日期时间
  { type: 'date', label: '日期', icon: 'lucide:calendar', category: 'date' },
  { type: 'datetime', label: '日期时间', icon: 'lucide:calendar-clock', category: 'date' },
  { type: 'time', label: '时间', icon: 'lucide:clock', category: 'date' },
  { type: 'inputDate', label: '可编辑日期', icon: 'lucide:calendar-days', category: 'date' },
  // 数据类型
  { type: 'select', label: '下拉选择', icon: 'lucide:chevron-down-square', category: 'data' },
  { type: 'multiSelect', label: '多选下拉', icon: 'lucide:list-checks', category: 'data' },
  { type: 'inputSelect', label: '可编辑下拉', icon: 'lucide:list', category: 'data' },
  { type: 'dict', label: '字典', icon: 'lucide:book-open', category: 'data' },
  { type: 'tag', label: '标签', icon: 'lucide:tag', category: 'data' },
  { type: 'status', label: '状态', icon: 'lucide:circle', category: 'data' },
  { type: 'switch', label: '开关', icon: 'lucide:toggle-right', category: 'data' },
  { type: 'user', label: '用户', icon: 'lucide:user', category: 'data' },
  { type: 'dept', label: '部门', icon: 'lucide:building-2', category: 'data' },
  // 展示类型
  { type: 'image', label: '图片', icon: 'lucide:image', category: 'media' },
  { type: 'avatar', label: '头像', icon: 'lucide:user-circle', category: 'media' },
  { type: 'file', label: '文件', icon: 'lucide:file', category: 'media' },
  { type: 'link', label: '链接', icon: 'lucide:link', category: 'media' },
  { type: 'progress', label: '进度条', icon: 'lucide:bar-chart-3', category: 'media' },
  { type: 'rate', label: '评分', icon: 'lucide:star', category: 'media' },
  { type: 'copyable', label: '可复制', icon: 'lucide:copy', category: 'media' },
]

// 组件类型分组下拉选项
const columnTypeOptions = computed(() => {
  const categories = [
    { key: 'basic', label: '基础类型' },
    { key: 'date', label: '日期时间' },
    { key: 'data', label: '数据类型' },
    { key: 'media', label: '展示类型' },
  ]
  return categories.map(cat => ({
    label: cat.label,
    options: columnTypes
      .filter(f => f.category === cat.key)
      .map(ft => ({ label: ft.label, value: ft.type })),
  }))
})

// 按钮类型
const buttonTypes = [
  // 列表页按钮（参考MG-A BillListLayout）
  { type: 'create', label: '新建', icon: 'lucide:plus', color: 'primary' },
  { type: 'open', label: '打开', icon: 'lucide:folder-open', color: 'default' },
  { type: 'copy', label: '复制', icon: 'lucide:copy', color: 'purple' },
  { type: 'delete', label: '删除', icon: 'lucide:trash-2', color: 'danger' },
  { type: 'cancelEffective', label: '申请撤销', icon: 'lucide:undo-2', color: 'warning' },
  // 表单页按钮（参考MG-A BillFormLayout）
  { type: 'save', label: '保存', icon: 'lucide:save', color: 'primary' },
  { type: 'submit', label: '提交', icon: 'lucide:send', color: 'success' },
  { type: 'cancelWorkflow', label: '撤回', icon: 'lucide:rotate-ccw', color: 'warning' },
  { type: 'auditStatus', label: '审批情况', icon: 'lucide:file-search', color: 'default' },
  { type: 'back', label: '返回', icon: 'lucide:arrow-left', color: 'default' },
  { type: 'addRow', label: '添加行', icon: 'lucide:plus', color: 'default' },
  // 通用按钮
  { type: 'edit', label: '编辑', icon: 'lucide:edit', color: 'default' },
  { type: 'view', label: '查看', icon: 'lucide:eye', color: 'info' },
  { type: 'export', label: '导出', icon: 'lucide:download', color: 'success' },
  { type: 'import', label: '导入', icon: 'lucide:upload', color: 'info' },
  { type: 'enable', label: '启用', icon: 'lucide:play', color: 'success' },
  { type: 'disable', label: '停用', icon: 'lucide:pause', color: 'warning' },
  { type: 'publish', label: '发布', icon: 'lucide:rocket', color: 'primary' },
  { type: 'refresh', label: '刷新', icon: 'lucide:refresh-cw', color: 'default' },
  { type: 'batchUpload', label: '批量上传', icon: 'lucide:cloud-upload', color: 'primary' },
  { type: 'batchDownload', label: '批量下载', icon: 'lucide:cloud-download', color: 'default' },
  { type: 'custom', label: '自定义', icon: 'lucide:settings', color: 'default' },
]

// 内置通用状态选项（第1层：所有单据共享的基础状态）
const defaultStatusOptions = [
  { label: '制单', value: 'draft', color: 'default' },
  { label: '审批中', value: 'pending', color: '#fa8c16' },
  { label: '已确认', value: 'confirmed', color: 'warning' },
  { label: '生效', value: 'effective', color: '#2ED573' },
  { label: '已驳回', value: 'rejected', color: 'error' },
  { label: '修改中', value: 'modifying', color: '#eb2f96' },
  { label: '已作废', value: 'cancelled', color: '#999' },
]

// 预置颜色选项
const statusColorPresets = [
  { label: '默认', value: 'default' },
  { label: '蓝色', value: 'processing' },
  { label: '绿色', value: 'success' },
  { label: '橙色', value: 'warning' },
  { label: '红色', value: 'error' },
  { label: '绿(生效)', value: '#2ED573' },
  { label: '橙(审批)', value: '#fa8c16' },
  { label: '粉(修改)', value: '#eb2f96' },
  { label: '灰色', value: '#999' },
]

// 为状态类型字段/列添加默认选项
function ensureStatusOptions(target: any) {
  if (!target.options || target.options.length === 0) {
    target.options = JSON.parse(JSON.stringify(defaultStatusOptions))
  }
}

// 添加一项状态选项
function addStatusOption(target: any) {
  if (!target.options) target.options = []
  target.options.push({ label: '新状态', value: `status_${Date.now()}`, color: 'default' })
}

// 移除一项状态选项
function removeStatusOption(target: any, index: number) {
  target.options?.splice(index, 1)
}

// 快速填充内置通用状态
function fillDefaultStatusOptions(target: any) {
  target.options = JSON.parse(JSON.stringify(defaultStatusOptions))
}

// 添加查询字段
function addQueryField(type: string) {
  const field: QueryFieldSchema = {
    field: `query_${Date.now()}`,
    label: queryFieldTypes.find(f => f.type === type)?.label || '查询字段',
    type: type as any,
    span: 6,
  }
  currentConfig.query?.fields?.push(field)
  selectedQueryField.value = field
  activeTab.value = 'query'
}

// 添加表格列
function addColumn(type: string) {
  const column: TableColumnSchema = {
    field: `column_${Date.now()}`,
    title: columnTypes.find(c => c.type === type)?.label || '列',
    type: type as any,
    width: 150,
    sortable: false,
  }
  currentConfig.table?.columns?.push(column)
  selectedColumn.value = column
  activeTab.value = 'table'
}

// 添加按钮
function addButton(type: string) {
  const btnConfig = buttonTypes.find(b => b.type === type)
  const button: ActionButtonSchema = {
    key: `btn_${Date.now()}`,
    label: btnConfig?.label || '按钮',
    type: type as any,
    icon: btnConfig?.icon,
    position: 'toolbar',
  }
  currentConfig.toolbar?.buttons?.push(button)
  selectedButton.value = button
  activeTab.value = 'toolbar'
}

// 删除查询字段
function removeQueryField(index: number) {
  currentConfig.query?.fields?.splice(index, 1)
  selectedQueryField.value = null
}

// 删除表格列
function removeColumn(index: number) {
  currentConfig.table?.columns?.splice(index, 1)
  selectedColumn.value = null
}

// 删除按钮
function removeButton(index: number) {
  currentConfig.toolbar?.buttons?.splice(index, 1)
  selectedButton.value = null
}

// 选择查询字段
function selectQueryField(field: QueryFieldSchema) {
  selectedQueryField.value = field
  selectedColumn.value = null
  selectedButton.value = null
}

// 选择表格列
function selectColumn(column: TableColumnSchema) {
  selectedColumn.value = column
  selectedQueryField.value = null
  selectedButton.value = null
}

// 选择按钮
function selectButton(button: ActionButtonSchema) {
  selectedButton.value = button
  selectedQueryField.value = null
  selectedColumn.value = null
}

// 监听配置变化，触发自动保存
watch(
  () => currentConfig,
  () => {
    hasUnsavedChanges.value = true
    if (autoSaveEnabled.value) {
      triggerAutoSave()
    }
  },
  { deep: true }
)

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
    const draftKey = `lowcode_list_draft_${currentConfig.code || 'new'}`
    localStorage.setItem(draftKey, JSON.stringify(currentConfig))
    hasUnsavedChanges.value = false
    lastSaveTime.value = new Date().toLocaleTimeString()
  } catch (e) {
    console.error('自动保存失败:', e)
  } finally {
    isSaving.value = false
  }
}

// 保存配置
async function handleSave() {
  if (!currentConfig.code || !currentConfig.name) {
    message.warning('请填写配置编码和名称')
    return
  }

  isLoading.value = true
  try {
    // 构建保存数据
    const saveData = {
      id: configId.value || undefined,
      code: currentConfig.code,
      name: currentConfig.name,
      type: 'list',
      schemaJson: JSON.stringify(currentConfig),
    }

    const res = await saveConfig(saveData)

    // 更新 configId（无论是新建还是编辑）
    if (res?.id) {
      const newId = String(res.id)
      if (configId.value !== newId) {
        configId.value = newId
        // 更新URL参数，确保刷新后能正确加载
        await router.replace({
          path: route.path,
          query: { ...route.query, id: newId, type: 'edit' }
        })
      }
    }

    hasUnsavedChanges.value = false
    message.success('保存成功')
  } catch (error) {
    console.error('保存配置失败:', error)
    message.error('保存失败，请检查网络连接')
  } finally {
    isLoading.value = false
  }
}

// 预览
function handlePreview() {
  message.info('列表预览功能开发中...')
}
</script>

<template>
  <Page
    title="列表设计器"
    description="CooMeng Low-Code Platform - 可视化列表配置"
  >
    <div class="list-designer" :class="{ 'is-dark': isDark }">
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
          <ConfigImportExport :config="currentConfig" config-type="list" @import="handleImportConfig" />
          <LivePreview config-type="list" :schema="currentConfig" />
        </div>
      </div>

      <!-- 从数据库加载字段弹窗 -->
      <a-modal
        v-model:open="showLoadFieldsModal"
        title="从数据库加载字段"
        width="700px"
        @ok="handleLoadFields"
      >
        <a-form layout="vertical" size="small">
          <a-form-item label="选择数据表（支持多选）">
            <a-select
              v-model:value="loadFieldsForm.tableNames"
              mode="multiple"
              show-search
              placeholder="输入表名搜索，可选择多个表"
              :filter-option="false"
              :options="tableOptions"
              :loading="loadingTables"
              @search="searchTables"
              @change="loadTableColumns"
            />
          </a-form-item>
          <a-form-item label="选择字段">
            <a-checkbox-group v-model:value="loadFieldsForm.selectedFields" style="width: 100%">
              <div class="field-checkbox-list">
                <template v-for="(cols, tableName) in groupedTableColumns" :key="tableName">
                  <div class="table-group-header">
                    <span class="table-group-name">
                      <a-tag color="blue">{{ getShortTableName(tableName as string) }}</a-tag>
                      <span class="field-count">({{ cols.length }}个字段)</span>
                    </span>
                    <span class="table-group-actions">
                      <a-button type="link" size="small" @click.stop="selectAllFields(tableName as string)">全选</a-button>
                      <a-button type="link" size="small" @click.stop="unselectAllFields(tableName as string)">取消</a-button>
                    </span>
                  </div>
                  <div v-for="col in cols" :key="`${col.tableName || ''}_${col.field}`" class="field-checkbox-item">
                    <a-checkbox :value="col.field">
                      <span class="field-label">{{ col.label }}</span>
                      <span class="field-name">({{ col.field }})</span>
                    </a-checkbox>
                  </div>
                </template>
              </div>
            </a-checkbox-group>
          </a-form-item>
          <a-form-item label="加载为">
            <a-radio-group v-model:value="loadFieldsForm.loadAs">
              <a-radio value="query">查询字段</a-radio>
              <a-radio value="column">表格列</a-radio>
              <a-radio value="both">两者都加载</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-form>
      </a-modal>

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
              <div class="component-list">
                <div
                  v-for="item in buttonTypes"
                  :key="item.type"
                  class="component-item"
                  @click="addButton(item.type)"
                >
                  <IconifyIcon :icon="item.icon" class="btn-icon" />
                  <span>{{ item.label }}</span>
                </div>
              </div>
            </a-tab-pane>
          </a-tabs>
        </div>

        <!-- 中间设计画布 -->
        <div class="design-canvas">
          <a-tabs v-model:activeKey="activeTab" size="small">
            <!-- 查询区域 -->
            <a-tab-pane key="query" tab="查询区域">
              <div class="canvas-section">
                <a-empty v-if="!currentConfig.query?.fields?.length" description="点击左侧添加查询字段" />
                <VueDraggable
                  v-else
                  v-model="currentConfig.query.fields"
                  :animation="200"
                  handle=".drag-handle"
                  item-key="field"
                  class="items-container"
                >
                  <template #item="{ element: field, index }">
                    <div
                      class="config-item"
                      :class="{ selected: selectedQueryField?.field === field.field }"
                      @click="selectQueryField(field)"
                    >
                      <div class="item-header">
                        <IconifyIcon icon="lucide:grip-vertical" class="drag-handle" />
                        <span class="item-label">{{ field.label }}</span>
                        <a-tag size="small">{{ field.type }}</a-tag>
                      </div>
                      <div class="item-actions">
                        <a-button type="text" size="small" danger @click.stop="removeQueryField(index)">
                          <IconifyIcon icon="lucide:trash-2" />
                        </a-button>
                      </div>
                    </div>
                  </template>
                </VueDraggable>
              </div>
            </a-tab-pane>

            <!-- 表格区域 -->
            <a-tab-pane key="table" tab="表格列">
              <div class="canvas-section">
                <a-empty v-if="!currentConfig.table?.columns?.length" description="点击左侧添加表格列" />
                <VueDraggable
                  v-else
                  v-model="currentConfig.table.columns"
                  :animation="200"
                  handle=".drag-handle"
                  item-key="field"
                  class="items-container"
                >
                  <template #item="{ element: column, index }">
                    <div
                      class="config-item"
                      :class="{ selected: selectedColumn?.field === column.field }"
                      @click="selectColumn(column)"
                    >
                      <div class="item-header">
                        <IconifyIcon icon="lucide:grip-vertical" class="drag-handle" />
                        <span class="item-label">{{ column.title }}</span>
                        <a-tag size="small">{{ column.type }}</a-tag>
                        <a-tag v-if="column.sortable" size="small" color="blue">可排序</a-tag>
                      </div>
                      <div class="item-actions">
                        <a-button type="text" size="small" danger @click.stop="removeColumn(index)">
                          <IconifyIcon icon="lucide:trash-2" />
                        </a-button>
                      </div>
                    </div>
                  </template>
                </VueDraggable>
              </div>
            </a-tab-pane>

            <!-- 工具栏 -->
            <a-tab-pane key="toolbar" tab="工具栏按钮">
              <div class="canvas-section">
                <a-empty v-if="!currentConfig.toolbar?.buttons?.length" description="点击左侧添加操作按钮" />
                <VueDraggable
                  v-else
                  v-model="currentConfig.toolbar.buttons"
                  :animation="200"
                  handle=".drag-handle"
                  item-key="key"
                  class="items-container"
                >
                  <template #item="{ element: button, index }">
                    <div
                      class="config-item"
                      :class="{ selected: selectedButton?.key === button.key }"
                      @click="selectButton(button)"
                    >
                      <div class="item-header">
                        <IconifyIcon icon="lucide:grip-vertical" class="drag-handle" />
                        <IconifyIcon v-if="button.icon" :icon="button.icon" />
                        <span class="item-label">{{ button.label }}</span>
                        <a-tag size="small">{{ button.position }}</a-tag>
                      </div>
                      <div class="item-actions">
                        <a-button type="text" size="small" danger @click.stop="removeButton(index)">
                          <IconifyIcon icon="lucide:trash-2" />
                        </a-button>
                      </div>
                    </div>
                  </template>
                </VueDraggable>
              </div>
            </a-tab-pane>

            <!-- API配置 -->
            <a-tab-pane key="api" tab="API配置">
              <div class="api-config">
                <a-form layout="vertical" size="small">
                  <a-form-item label="列表接口">
                    <a-input v-model:value="currentConfig.api.list" placeholder="/api/xxx/page" />
                  </a-form-item>
                  <a-form-item label="删除接口">
                    <a-input v-model:value="currentConfig.api.delete" placeholder="/api/xxx/delete" />
                  </a-form-item>
                  <a-form-item label="导出接口">
                    <a-input v-model:value="currentConfig.api.export" placeholder="/api/xxx/export" />
                  </a-form-item>
                  <a-form-item label="行主键">
                    <a-input v-model:value="currentConfig.table.rowKey" placeholder="id" />
                  </a-form-item>
                  <a-form-item label="每页条数">
                    <a-input-number v-model:value="currentConfig.table.pagination.pageSize" :min="5" :max="100" style="width: 100%" />
                  </a-form-item>
                </a-form>
              </div>
            </a-tab-pane>

            <!-- 数据源配置 -->
            <a-tab-pane key="dataSource" tab="数据源">
              <div class="datasource-config">
                <a-form layout="vertical" size="small">
                  <a-form-item label="数据表名">
                    <a-input v-model:value="currentConfig.dataSource.tableName" placeholder="如: sys_user" />
                  </a-form-item>
                </a-form>
                <a-divider>SQL可视化构建</a-divider>
                <SqlBuilder
                  :table-name="currentConfig.dataSource?.tableName || ''"
                  :fields="sqlFields"
                  @update:sql="(sql) => currentConfig.dataSource.sql = sql"
                />
              </div>
            </a-tab-pane>

            <!-- 生命周期钩子 -->
            <a-tab-pane key="hooks" tab="生命周期">
              <LifecycleHooks
                :hooks="currentConfig.lifecycleHooks || {}"
                @update:hooks="(hooks) => currentConfig.lifecycleHooks = hooks"
              />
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
                  <a-form-item label="组件类型">
                    <a-select v-model:value="selectedQueryField.type" :options="queryFieldTypeOptions" show-search :filter-option="pinyinFilterOption" style="width: 100%" />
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
                    <a-radio-group v-model:value="selectedQueryField.defaultValueType" size="small" class="inline-radio-group">
                      <a-radio value="fixed">固定值</a-radio>
                      <a-radio value="dynamic">动态值</a-radio>
                      <a-radio value="expression">表达式</a-radio>
                    </a-radio-group>
                  </a-form-item>
                  <a-form-item v-if="selectedQueryField.defaultValueType === 'fixed'" label="固定值">
                    <a-input v-model:value="selectedQueryField.defaultValue" placeholder="输入固定默认值" />
                  </a-form-item>
                  <a-form-item v-else-if="selectedQueryField.defaultValueType === 'dynamic'" label="动态来源">
                    <a-select v-model:value="selectedQueryField.defaultValue" placeholder="选择动态值来源" size="small">
                      <a-select-option value="$currentUserId">
                        <div class="dynamic-option"><IconifyIcon icon="lucide:user" /><span>当前用户ID</span></div>
                      </a-select-option>
                      <a-select-option value="$currentUserName">
                        <div class="dynamic-option"><IconifyIcon icon="lucide:user-circle" /><span>当前用户名</span></div>
                      </a-select-option>
                      <a-select-option value="$currentDeptId">
                        <div class="dynamic-option"><IconifyIcon icon="lucide:building" /><span>当前部门ID</span></div>
                      </a-select-option>
                      <a-select-option value="$currentDeptName">
                        <div class="dynamic-option"><IconifyIcon icon="lucide:building-2" /><span>当前部门名</span></div>
                      </a-select-option>
                      <a-select-option value="{today}">
                        <div class="dynamic-option"><IconifyIcon icon="lucide:calendar" /><span>当前日期</span></div>
                      </a-select-option>
                      <a-select-option value="{now}">
                        <div class="dynamic-option"><IconifyIcon icon="lucide:clock" /><span>当前时间</span></div>
                      </a-select-option>
                      <a-select-option value="{yesterday}">
                        <div class="dynamic-option"><IconifyIcon icon="lucide:calendar-minus" /><span>昨天</span></div>
                      </a-select-option>
                      <a-select-option value="{thisMonth}">
                        <div class="dynamic-option"><IconifyIcon icon="lucide:calendar-days" /><span>本月</span></div>
                      </a-select-option>
                      <a-select-option value="{lastMonth}">
                        <div class="dynamic-option"><IconifyIcon icon="lucide:calendar-x" /><span>上月</span></div>
                      </a-select-option>
                    </a-select>
                    <div class="dynamic-hint">
                      <span class="hint-icon">💡</span>
                      <span class="hint-text">动态值会在查询时自动填充</span>
                    </div>
                  </a-form-item>
                  <template v-else-if="selectedQueryField.defaultValueType === 'expression'">
                    <a-form-item label="表达式">
                      <a-textarea v-model:value="selectedQueryField.defaultValue" :rows="2" placeholder="输入JavaScript表达式" />
                    </a-form-item>
                    <div class="expression-examples">
                      <div class="section-label">表达式示例：</div>
                      <div class="example-list">
                        <div class="example-item" @click="selectedQueryField.defaultValue = '{today}'">
                          <span class="example-label">当前日期</span>
                          <code class="example-code">{today}</code>
                        </div>
                        <div class="example-item" @click="selectedQueryField.defaultValue = '{now}'">
                          <span class="example-label">当前时间</span>
                          <code class="example-code">{now}</code>
                        </div>
                        <div class="example-item" @click="selectedQueryField.defaultValue = '{uuid}'">
                          <span class="example-label">随机UUID</span>
                          <code class="example-code">{uuid}</code>
                        </div>
                      </div>
                    </div>
                  </template>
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
                  <a-form-item v-if="['select', 'multiSelect', 'inputSelect', 'radio', 'checkbox', 'dict', 'status', 'tag'].includes(selectedQueryField.type)" label="数据来源">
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
                      <a-select-option value="YYYY/MM/DD">YYYY/MM/DD</a-select-option>
                    </a-select>
                  </a-form-item>
                  <template v-if="selectedQueryField.type === 'status' || selectedQueryField.type === 'tag'">
                    <div class="status-options-header">
                      <span class="section-label">状态选项</span>
                      <a-space :size="4">
                        <a-button type="link" size="small" @click="fillDefaultStatusOptions(selectedQueryField)">填充默认</a-button>
                        <a-button type="link" size="small" @click="addStatusOption(selectedQueryField)">添加</a-button>
                      </a-space>
                    </div>
                    <div v-if="!selectedQueryField.options?.length" class="status-options-empty">
                      <a-button size="small" @click="ensureStatusOptions(selectedQueryField)">初始化通用状态</a-button>
                    </div>
                    <div v-else class="status-options-list">
                      <div v-for="(opt, idx) in selectedQueryField.options" :key="idx" class="status-option-item">
                        <a-input v-model:value="opt.value" placeholder="值" size="small" style="width: 80px" />
                        <a-input v-model:value="opt.label" placeholder="标签" size="small" style="width: 70px" />
                        <a-select v-model:value="opt.color" :options="statusColorPresets" placeholder="颜色" size="small" style="width: 90px" />
                        <a-button type="text" size="small" danger @click="removeStatusOption(selectedQueryField, idx)">
                          <IconifyIcon icon="lucide:x" />
                        </a-button>
                      </div>
                    </div>
                  </template>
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
                  <a-form-item label="组件类型">
                    <a-select v-model:value="selectedColumn.type" :options="columnTypeOptions" show-search :filter-option="pinyinFilterOption" style="width: 100%" />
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
                  <a-form-item label="可排序">
                    <a-switch v-model:checked="selectedColumn.sortable" size="small" />
                  </a-form-item>
                  <a-form-item label="隐藏">
                    <a-switch v-model:checked="selectedColumn.hidden" size="small" />
                  </a-form-item>
                  <a-form-item label="超出省略">
                    <a-switch v-model:checked="selectedColumn.ellipsis" size="small" />
                  </a-form-item>
                  <a-form-item label="可复制">
                    <a-switch v-model:checked="selectedColumn.copyable" size="small" />
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="data" header="数据配置">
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
                  <a-form-item v-if="selectedColumn.type === 'image'" label="图片宽度">
                    <a-input-number v-model:value="selectedColumn.imageWidth" :min="20" :max="200" style="width: 100%" />
                  </a-form-item>
                  <template v-if="selectedColumn.type === 'status' || selectedColumn.type === 'tag'">
                    <div class="status-options-header">
                      <span class="section-label">状态选项</span>
                      <a-space :size="4">
                        <a-button type="link" size="small" @click="fillDefaultStatusOptions(selectedColumn)">填充默认</a-button>
                        <a-button type="link" size="small" @click="addStatusOption(selectedColumn)">添加</a-button>
                      </a-space>
                    </div>
                    <div v-if="!selectedColumn.options?.length" class="status-options-empty">
                      <a-button size="small" @click="ensureStatusOptions(selectedColumn)">初始化通用状态</a-button>
                    </div>
                    <div v-else class="status-options-list">
                      <div v-for="(opt, idx) in selectedColumn.options" :key="idx" class="status-option-item">
                        <a-input v-model:value="opt.value" placeholder="值" size="small" style="width: 80px" />
                        <a-input v-model:value="opt.label" placeholder="标签" size="small" style="width: 70px" />
                        <a-select v-model:value="opt.color" :options="statusColorPresets" placeholder="颜色" size="small" style="width: 90px" />
                        <a-button type="text" size="small" danger @click="removeStatusOption(selectedColumn, idx)">
                          <IconifyIcon icon="lucide:x" />
                        </a-button>
                      </div>
                    </div>
                  </template>
                </a-collapse-panel>
                <a-collapse-panel key="style" header="样式设置">
                  <a-form-item label="标题提示">
                    <a-input v-model:value="selectedColumn.headerTooltip" placeholder="鼠标悬停显示的提示" />
                    <div class="form-item-tip">设置后表头显示?图标</div>
                  </a-form-item>
                  <a-form-item label="表头对齐">
                    <a-radio-group v-model:value="selectedColumn.headerAlign" button-style="solid" size="small">
                      <a-radio-button value="left">左</a-radio-button>
                      <a-radio-button value="center">中</a-radio-button>
                      <a-radio-button value="right">右</a-radio-button>
                    </a-radio-group>
                  </a-form-item>
                  <a-form-item label="文字颜色">
                    <a-input v-model:value="selectedColumn.textColor" placeholder="#000000" />
                  </a-form-item>
                  <a-form-item label="背景颜色">
                    <a-input v-model:value="selectedColumn.backgroundColor" placeholder="#ffffff" />
                  </a-form-item>
                  <a-form-item label="表头样式">
                    <a-input v-model:value="selectedColumn.headerStyle" placeholder="CSS样式" />
                  </a-form-item>
                  <a-form-item label="内容样式">
                    <a-input v-model:value="selectedColumn.cellStyle" placeholder="CSS样式" />
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="summary" header="明细汇总">
                  <a-form-item label="明细表名">
                    <a-input v-model:value="selectedColumn.detailTable" placeholder="如: order_detail" />
                    <div class="form-item-tip">要汇总的明细表名称</div>
                  </a-form-item>
                  <a-form-item v-if="selectedColumn.detailTable" label="汇总字段">
                    <a-input v-model:value="selectedColumn.detailField" placeholder="如: amount" />
                  </a-form-item>
                  <a-form-item v-if="selectedColumn.detailTable" label="汇总方式">
                    <a-select v-model:value="selectedColumn.detailFormula" placeholder="选择汇总方式">
                      <a-select-option value="SUM">求和 SUM</a-select-option>
                      <a-select-option value="AVG">平均 AVG</a-select-option>
                      <a-select-option value="COUNT">计数 COUNT</a-select-option>
                      <a-select-option value="MAX">最大 MAX</a-select-option>
                      <a-select-option value="MIN">最小 MIN</a-select-option>
                    </a-select>
                  </a-form-item>
                  <a-form-item v-if="selectedColumn.detailTable" label="关联字段">
                    <a-input v-model:value="selectedColumn.detailJoinField" placeholder="默认: bill_id" />
                    <div class="form-item-tip">明细表中关联主表的字段</div>
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="export" header="导出配置">
                  <a-row :gutter="[8, 8]">
                    <a-col :span="12">
                      <div class="status-switch-item">
                        <span class="switch-label">允许导出</span>
                        <a-switch v-model:checked="selectedColumn.exportable" size="small" />
                      </div>
                    </a-col>
                    <a-col :span="12">
                      <div class="status-switch-item">
                        <span class="switch-label">导出可见</span>
                        <a-switch v-model:checked="selectedColumn.exportVisible" size="small" />
                      </div>
                    </a-col>
                  </a-row>
                  <a-form-item label="导出标题" style="margin-top: 12px">
                    <a-input v-model:value="selectedColumn.exportTitle" placeholder="默认使用列标题" />
                    <div class="form-item-tip">导出Excel时使用的列标题</div>
                  </a-form-item>
                  <a-form-item label="导出宽度">
                    <a-input-number v-model:value="selectedColumn.exportWidth" :min="50" :max="500" placeholder="自动" style="width: 100%" />
                    <div class="form-item-tip">Excel列宽度（像素）</div>
                  </a-form-item>
                  <a-form-item label="导出格式化">
                    <a-select v-model:value="selectedColumn.exportFormat" placeholder="选择格式" allow-clear>
                      <a-select-option value="text">文本</a-select-option>
                      <a-select-option value="number">数字</a-select-option>
                      <a-select-option value="date">日期</a-select-option>
                      <a-select-option value="datetime">日期时间</a-select-option>
                      <a-select-option value="money">金额</a-select-option>
                      <a-select-option value="percent">百分比</a-select-option>
                    </a-select>
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="render" header="自定义渲染">
                  <a-form-item label="渲染类型">
                    <a-radio-group v-model:value="selectedColumn.renderType" size="small" class="inline-radio-group">
                      <a-radio value="default">默认</a-radio>
                      <a-radio value="slot">插槽</a-radio>
                      <a-radio value="function">函数</a-radio>
                    </a-radio-group>
                  </a-form-item>
                  <a-form-item v-if="selectedColumn.renderType === 'slot'" label="插槽名称">
                    <a-input v-model:value="selectedColumn.slotName" :placeholder="`slot_${selectedColumn.field}`" />
                    <div class="form-item-tip">在模板中使用 #slot_xxx 定义</div>
                  </a-form-item>
                  <template v-if="selectedColumn.renderType === 'function'">
                    <a-form-item label="渲染函数">
                      <a-textarea
                        v-model:value="selectedColumn.renderFunction"
                        :rows="4"
                        placeholder="(value, record, index) => { return value }"
                      />
                    </a-form-item>
                    <div class="render-examples">
                      <div class="section-label">函数示例：</div>
                      <div class="example-list">
                        <div class="example-item" @click="selectedColumn.renderFunction = '(value) => value ? `¥${value.toFixed(2)}` : \'-\''">
                          <span class="example-label">金额格式化</span>
                          <code class="example-code">¥{value}</code>
                        </div>
                        <div class="example-item" @click="selectedColumn.renderFunction = '(value) => value > 0 ? `+${value}` : value'">
                          <span class="example-label">正负数显示</span>
                          <code class="example-code">+/-value</code>
                        </div>
                        <div class="example-item" @click="selectedColumn.renderFunction = '(value, record) => `${record.firstName} ${record.lastName}`'">
                          <span class="example-label">多字段拼接</span>
                          <code class="example-code">合并字段</code>
                        </div>
                      </div>
                    </div>
                  </template>
                  <a-form-item label="条件样式" style="margin-top: 12px">
                    <a-textarea
                      v-model:value="selectedColumn.conditionalStyle"
                      :rows="3"
                      placeholder="value > 0 ? 'color: green' : 'color: red'"
                    />
                    <div class="form-item-tip">根据值动态设置单元格样式</div>
                  </a-form-item>
                </a-collapse-panel>
              </a-collapse>
            </a-form>
          </div>

          <!-- 按钮属性 -->
          <div v-else-if="selectedButton" class="property-form">
            <a-form layout="vertical" size="small">
              <a-collapse :bordered="false" :default-active-key="['basic', 'action', 'permission']">
                <a-collapse-panel key="basic" header="基础配置">
                  <a-form-item label="按钮标签">
                    <a-input v-model:value="selectedButton.label" />
                  </a-form-item>
                  <a-form-item label="图标">
                    <a-input v-model:value="selectedButton.icon" placeholder="lucide:xxx" />
                  </a-form-item>
                  <a-form-item label="位置">
                    <a-radio-group v-model:value="selectedButton.position" button-style="solid" size="small">
                      <a-radio-button value="toolbar">工具栏</a-radio-button>
                      <a-radio-button value="row">行操作</a-radio-button>
                    </a-radio-group>
                  </a-form-item>
                  <a-form-item label="按钮样式">
                    <a-select v-model:value="selectedButton.style" placeholder="选择样式">
                      <a-select-option value="primary">主要</a-select-option>
                      <a-select-option value="default">默认</a-select-option>
                      <a-select-option value="link">链接</a-select-option>
                      <a-select-option value="text">文字</a-select-option>
                      <a-select-option value="danger">危险</a-select-option>
                    </a-select>
                  </a-form-item>
                  <a-form-item label="按钮大小">
                    <a-radio-group v-model:value="selectedButton.size" button-style="solid" size="small">
                      <a-radio-button value="small">小</a-radio-button>
                      <a-radio-button value="middle">中</a-radio-button>
                      <a-radio-button value="large">大</a-radio-button>
                    </a-radio-group>
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="action" header="操作配置">
                  <a-form-item label="操作类型">
                    <a-select v-model:value="selectedButton.actionType" placeholder="选择操作类型">
                      <a-select-option value="api">调用接口</a-select-option>
                      <a-select-option value="dialog">弹窗表单</a-select-option>
                      <a-select-option value="drawer">抽屉表单</a-select-option>
                      <a-select-option value="link">页面跳转</a-select-option>
                      <a-select-option value="download">下载文件</a-select-option>
                    </a-select>
                  </a-form-item>
                  <a-form-item v-if="selectedButton.actionType === 'api'" label="接口地址">
                    <a-input v-model:value="selectedButton.apiUrl" placeholder="/api/xxx/delete" />
                  </a-form-item>
                  <a-form-item v-if="selectedButton.actionType === 'dialog' || selectedButton.actionType === 'drawer'" label="表单配置编码">
                    <a-input v-model:value="selectedButton.formCode" placeholder="输入表单或主从表配置编码" />
                  </a-form-item>
                  <a-form-item v-if="selectedButton.actionType === 'dialog' || selectedButton.actionType === 'drawer'" label="弹窗标题">
                    <a-input v-model:value="selectedButton.dialogTitle" placeholder="例如：新建记录" />
                  </a-form-item>
                  <a-form-item v-if="selectedButton.actionType === 'dialog'" label="弹窗宽度">
                    <a-input v-model:value="selectedButton.dialogWidth" placeholder="800px 或 80%" />
                  </a-form-item>
                  <a-form-item v-if="selectedButton.actionType === 'drawer'" label="抽屉宽度">
                    <a-input v-model:value="selectedButton.drawerWidth" placeholder="600px 或 50%" />
                  </a-form-item>
                  <a-form-item v-if="selectedButton.actionType === 'link'" label="跳转地址">
                    <a-input v-model:value="selectedButton.linkUrl" placeholder="/detail/${id}" />
                  </a-form-item>
                  <a-form-item label="确认提示">
                    <a-input v-model:value="selectedButton.confirm" placeholder="确定要执行此操作吗？" />
                  </a-form-item>
                  <a-form-item label="成功提示">
                    <a-input v-model:value="selectedButton.successMessage" placeholder="操作成功" />
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="permission" header="权限配置">
                  <a-form-item label="权限标识">
                    <a-input v-model:value="selectedButton.permission" placeholder="system:user:create" />
                  </a-form-item>
                  <a-form-item label="显示条件">
                    <a-input v-model:value="selectedButton.showCondition" placeholder="status === 1" />
                  </a-form-item>
                  <a-form-item label="禁用条件">
                    <a-input v-model:value="selectedButton.disableCondition" placeholder="status === 0" />
                  </a-form-item>
                </a-collapse-panel>
              </a-collapse>
            </a-form>
          </div>

          <a-empty v-else description="请选择配置项" />
        </div>
      </div>
    </div>
  </Page>
</template>

<style scoped lang="scss">
.list-designer {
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

.list-designer.is-dark {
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
  display: flex;
  flex-direction: column;

  :deep(.ant-tabs) {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  :deep(.ant-tabs-nav) {
    margin: 0 0 0 12px;
    flex-shrink: 0;
  }

  :deep(.ant-tabs-tab + .ant-tabs-tab) {
    margin: 0 0 0 12px;
  }

  :deep(.ant-tabs-content-holder) {
    flex: 1;
    overflow: hidden;
  }

  :deep(.ant-tabs-content) {
    height: 100%;
  }

  :deep(.ant-tabs-tabpane) {
    height: 100%;
  }
}

.component-list {
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  height: 100%;
  overflow-y: auto;
}

.component-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid var(--designer-border-light);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
  background: var(--designer-panel-bg);
  font-size: 13px;

  &:hover {
    border-color: var(--designer-primary);
    background: var(--designer-hover-bg);
  }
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

.canvas-section {
  min-height: 200px;
  max-height: calc(100vh - 380px);
  overflow-y: auto;
  padding: 12px 8px 12px 0;
}

.items-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.config-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border: 1px dashed var(--designer-border);
  border-radius: 6px;
  background: var(--designer-panel-bg);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--designer-primary);
  }

  &.selected {
    border-color: var(--designer-primary);
    border-style: solid;
    background: var(--designer-hover-bg);
  }
}

.item-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.item-label {
  font-weight: 500;
}

.drag-handle {
  cursor: move;
  color: var(--designer-text-secondary);

  &:hover {
    color: var(--designer-primary);
  }
}

.item-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  opacity: 0.6;
  transition: opacity 0.2s;
}

.config-item:hover .item-actions {
  opacity: 1;
}

.api-config {
  padding: 16px;
}

.property-panel {
  width: 280px;
  background: var(--designer-panel-bg);
  border-radius: 6px;
  border: 1px solid var(--designer-border);
  overflow: hidden;
}

.panel-title {
  padding: 12px 16px;
  font-weight: 500;
  background: var(--designer-title-bg);
  border-bottom: 1px solid var(--designer-border);
  color: var(--designer-text);
}

.property-form {
  padding: 12px;
  max-height: calc(100vh - 320px);
  overflow-y: auto;
}

.form-item-tip {
  font-size: 12px;
  color: var(--designer-text-secondary);
  margin-top: 4px;
}

.inline-radio-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.dynamic-option {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.dynamic-hint {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 8px;
  padding: 6px 10px;
  background: linear-gradient(135deg, #fff7e6 0%, #fff1b8 100%);
  border-radius: 4px;
  font-size: 12px;
  color: #d48806;

  .hint-icon {
    font-size: 14px;
  }
}

.expression-examples {
  margin-top: 8px;
  padding: 10px;
  background: var(--designer-hover-bg);
  border-radius: 6px;

  .section-label {
    font-size: 12px;
    color: var(--designer-text-secondary);
    margin-bottom: 8px;
  }

  .example-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .example-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 8px;
    background: var(--designer-panel-bg);
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
      background: #e6f7ff;
    }

    .example-label {
      font-size: 12px;
      color: var(--designer-text);
    }

    .example-code {
      font-size: 11px;
      color: #1890ff;
      background: rgba(24, 144, 255, 0.1);
      padding: 2px 6px;
      border-radius: 3px;
    }
  }
}

.status-switch-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--designer-hover-bg);
  border-radius: 6px;

  .switch-label {
    font-size: 13px;
    color: var(--designer-text);
  }
}

.render-examples {
  margin-top: 8px;
  padding: 10px;
  background: var(--designer-hover-bg);
  border-radius: 6px;

  .section-label {
    font-size: 12px;
    color: var(--designer-text-secondary);
    margin-bottom: 8px;
  }

  .example-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .example-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 8px;
    background: var(--designer-panel-bg);
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
      background: #e6f7ff;
    }

    .example-label {
      font-size: 12px;
      color: var(--designer-text);
    }

    .example-code {
      font-size: 11px;
      color: #1890ff;
      background: rgba(24, 144, 255, 0.1);
      padding: 2px 6px;
      border-radius: 3px;
    }
  }
}

.status-options-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;

  .section-label {
    font-size: 13px;
    font-weight: 500;
    color: var(--designer-text);
  }
}

.status-options-empty {
  text-align: center;
  padding: 12px 0;
}

.status-options-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.status-option-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

// 字段复选框列表样式
.field-checkbox-list {
  max-height: 400px;
  overflow-y: auto;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  padding: 12px;
  width: 100%;
  min-width: 600px;
}

.table-group-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: linear-gradient(to right, #f0f7ff, #fafafa);
  border-radius: 6px;
  margin: 8px 0 4px;

  &:first-child {
    margin-top: 0;
  }

  .table-group-name {
    display: flex;
    align-items: center;
    gap: 8px;

    .field-count {
      color: #999;
      font-size: 12px;
    }
  }

  .table-group-actions {
    display: flex;
    gap: 4px;

    :deep(.ant-btn) {
      padding: 0 4px;
      height: 22px;
      font-size: 12px;
    }
  }
}

.field-checkbox-item {
  padding: 6px 8px 6px 20px;
  border-radius: 4px;
  transition: background 0.2s;

  &:hover {
    background: #f5f5f5;
  }

  :deep(.ant-checkbox-wrapper) {
    display: flex;
    align-items: center;
    width: 100%;
  }

  .field-label {
    font-weight: 500;
    margin-right: 4px;
  }

  .field-name {
    color: #999;
    font-size: 12px;
  }
}
</style>
