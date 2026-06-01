<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 主从表设计器
 */
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue'
import { Page } from '@vben/common-ui'
import { IconifyIcon } from '@vben/icons'
import { message } from 'ant-design-vue'
import { useRoute, useRouter } from 'vue-router'
import VueDraggable from 'vuedraggable'
import LinkageRuleDesigner from '../components/LinkageRuleDesigner.vue'
import TabManager from '../components/TabManager.vue'
import SyncToDatabase from '../components/SyncToDatabase.vue'
import ConfigImportExport from '../components/ConfigImportExport.vue'
import LivePreview from '../components/LivePreview.vue'
import AutoFieldName from '../components/AutoFieldName.vue'
import LifecycleHooks from '../components/LifecycleHooks.vue'
import FieldTemplateLibrary from '../components/FieldTemplateLibrary.vue'
import { saveConfig, getConfigDetail, getDatabaseTables, getTableSchema } from '#/api/cm-lowcode/config'
import { getSimpleDictTypeList } from '#/api/system/dict/type/index'
import { pinyinFilterOption } from '#/utils/pinyin-filter'
import { getBusinessDatasourceListByModule, type BusinessDatasourceVO } from '#/api/cm-lowcode/businessDatasource'
import { getDictOptions } from '@vben/hooks'

import type { MasterDetailSchema } from '../../shared/types/master-detail'
import type { FormFieldSchema } from '../../shared/types/form'
import type { TableColumnSchema } from '../../shared/types/list'

defineOptions({ name: 'CmLowcodeMasterDetailDesigner' })

const route = useRoute()
const router = useRouter()

// 配置ID（编辑模式时使用）
const configId = ref<string | null>(null)
const isLoading = ref(false)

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
  // 初始加载业务数据源
  loadBusinessDatasources()
})

// 加载配置
async function loadConfig(id: string) {
  isLoading.value = true
  try {
    const res = await getConfigDetail(id)
    if (res) {
      // 填充配置数据
      currentConfig.code = res.code
      currentConfig.name = res.name
      // 回填模块
      if (res.moduleId) {
        configModule.value = String(res.moduleId)
      }

      // 解析schemaJson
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
onUnmounted(() => {
  observer?.disconnect()
  if (autoSaveTimer) clearTimeout(autoSaveTimer)
  window.removeEventListener('beforeunload', handleBeforeUnload)
  window.removeEventListener('keydown', handleKeyDown)
})

// Ctrl+S 快捷保存
function handleKeyDown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault()
    handleSave()
  }
}

// 模块接口定义
interface ModuleItem {
  id: string
  name: string
  fields: any[]
  fixed?: boolean
  collapsed?: boolean
  isSpacer?: boolean
  hidden?: boolean
}

// 默认模块配置
const defaultModules: ModuleItem[] = [
  { id: 'basic', name: '基础信息', fields: [], fixed: false, collapsed: false },
  { id: 'system', name: '系统信息', fields: [
    { field: 'createBy', label: '制单人', type: 'input', readonly: true, widthPercent: 25 },
    { field: 'createTime', label: '制单时间', type: 'input', readonly: true, widthPercent: 25 },
    { field: 'updateTime', label: '修改时间', type: 'input', readonly: true, widthPercent: 25 },
    { field: 'status', label: '状态', type: 'select', readonly: true, widthPercent: 25 }
  ], fixed: true, collapsed: false }
]

// 主表Tab接口
interface MasterTab {
  id: string
  key: string
  name: string
  order: number
  modules: string[]
}

// 当前编辑的配置
const currentConfig = reactive<Partial<MasterDetailSchema>>({
  code: '',
  name: '',
  type: 'master-detail',
  master: {
    title: '主表',
    tableName: '',
    enableMultiTab: false,
    tabs: [] as MasterTab[],
    modules: JSON.parse(JSON.stringify(defaultModules)),
    layout: { type: 'horizontal', labelWidth: 120, columns: 2 },
  },
  details: [
    {
      key: 'detail_1',
      title: '从表1',
      relationField: '',
      columns: [],
      editable: true,
    }
  ],
  layout: {
    type: 'tab',
    masterPosition: 'top',
  },
  api: {
    get: '',
    save: '',
  },
  linkageRules: [],
  enableMultiTab: true,
  lifecycleHooks: {},
  formButtons: [
    { key: 'save', label: '保存', type: 'primary', icon: 'lucide:save', action: 'save' },
    { key: 'cancel', label: '取消', type: 'default', icon: 'lucide:x', action: 'cancel' },
  ],
})

// Tab列表（用于Tab管理器）
const tabList = computed({
  get: () => {
    const tabs = [{ key: 'master', title: currentConfig.master?.title || '主表', icon: 'lucide:file-text' }]
    currentConfig.details?.forEach(d => {
      tabs.push({ key: d.key, title: d.title, icon: 'lucide:table', tableName: d.tableName, apiPath: d.apiPath })
    })
    return tabs
  },
  set: (newTabs) => {
    // 更新主表标题
    const masterTab = newTabs.find(t => t.key === 'master')
    if (masterTab && currentConfig.master) {
      currentConfig.master.title = masterTab.title
    }
    // 更新从表顺序和属性
    const detailTabs = newTabs.filter(t => t.key !== 'master')
    currentConfig.details = detailTabs.map(t => {
      const existing = currentConfig.details?.find(d => d.key === t.key)
      return existing ? { ...existing, title: t.title, tableName: t.tableName, apiPath: t.apiPath } : {
        key: t.key, title: t.title, relationField: '', columns: [], editable: true, tableName: t.tableName, apiPath: t.apiPath
      }
    })
  }
})

// 添加从表Tab
function addDetailTab() {
  const newKey = `detail_${Date.now()}`
  currentConfig.details?.push({
    key: newKey,
    title: `从表${(currentConfig.details?.length || 0) + 1}`,
    relationField: '',
    columns: [],
    editable: true,
  })
}

// 删除从表Tab
function removeDetailTab(key: string) {
  if (key === 'master') return
  const idx = currentConfig.details?.findIndex(d => d.key === key)
  if (idx !== undefined && idx >= 0) {
    currentConfig.details?.splice(idx, 1)
  }
}

// 主表模块列表（处理类型问题）
const masterModules = computed({
  get: () => (currentConfig.master as any)?.modules || [],
  set: (val) => {
    if (currentConfig.master) {
      (currentConfig.master as any).modules = val
    }
  }
})

// 从模块中获取所有字段（扁平化）
const masterFields = computed(() => {
  const fields: any[] = []
  masterModules.value.forEach((m: ModuleItem) => {
    m.fields?.forEach(f => fields.push(f))
  })
  return fields
})

// 联动规则的字段列表
const linkageFields = computed(() => {
  const fields: Array<{ field: string; label: string; type: string }> = []
  masterFields.value.forEach(f => {
    fields.push({ field: f.field, label: f.label, type: f.type })
  })
  currentConfig.details?.forEach(d => {
    d.columns?.forEach(c => {
      fields.push({ field: `${d.key}.${c.field}`, label: `${d.title}.${c.title}`, type: c.type || 'text' })
    })
  })
  return fields
})

// 当前选中的模块
const activeModuleId = ref('')

// 当前选中的模块对象
const activeModule = computed(() => {
  return masterModules.value.find((m: ModuleItem) => m.id === activeModuleId.value) || null
})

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
      name: d.name,
      type: d.type,
    }))
    dictTypeLoaded.value = true
  } catch (e) {
    console.warn('加载字典类型列表失败:', e)
  }
}

// 字典类型模糊搜索过滤（支持拼音）
function dictTypeFilterOption(input: string, option: any) {
  const keyword = input.toLowerCase()
  const label = (option.label || '').toLowerCase()
  const value = (option.value || '').toLowerCase()
  return label.includes(keyword) || value.includes(keyword) || pinyinFilterOption(input, option)
}

// ========== 模块选择 ==========
const configModule = ref<string>('')
const dictModuleOptions = computed(() => getDictOptions('dict_module'))

// ========== 业务数据源选项（从后端API动态加载，按模块过滤） ==========
const businessDsList = ref<BusinessDatasourceVO[]>([])
const businessDsOptions = computed(() => {
  const grouped: Record<string, BusinessDatasourceVO[]> = {}
  for (const ds of businessDsList.value) {
    const group = ds.groupName || '未分组'
    if (!grouped[group]) grouped[group] = []
    grouped[group].push(ds)
  }
  const result: any[] = []
  for (const [group, items] of Object.entries(grouped)) {
    result.push({
      label: group,
      options: items.map(d => ({ label: d.name, value: d.key })),
    })
  }
  return result
})

async function loadBusinessDatasources() {
  try {
    businessDsList.value = await getBusinessDatasourceListByModule(configModule.value || undefined)
  } catch (e) {
    console.warn('加载业务数据源失败:', e)
    businessDsList.value = []
  }
}

// 模块变更时重新加载业务数据源
watch(configModule, () => {
  loadBusinessDatasources()
})

function businessDsFilterOption(input: string, option: any) {
  const keyword = input.toLowerCase()
  return (option.label || '').toLowerCase().includes(keyword) || (option.value || '').toLowerCase().includes(keyword) || pinyinFilterOption(input, option)
}

// 选择业务数据源时，冗余写入 apiUrl/labelField/valueField 到字段配置
function onBusinessKeyChange(target: any, key: string) {
  if (!key) {
    target.businessApiUrl = undefined
    target.businessLabelField = undefined
    target.businessValueField = undefined
    return
  }
  const ds = businessDsList.value.find(d => d.key === key)
  if (ds) {
    target.businessApiUrl = ds.apiUrl
    target.businessLabelField = ds.labelField
    target.businessValueField = ds.valueField
  }
}

// ========== 数据库字段关联 ==========
// 数据库字段列表
const dbFields = ref<string[]>([])
const loadingDbFields = ref(false)

// 数据库字段选项（用于自动补全）
const dbFieldOptions = computed(() => {
  return dbFields.value.map(field => ({ value: field, label: field }))
})

// 同步到数据库的字段列表
const syncFieldsList = computed(() => {
  const fields: Array<{ field: string; label: string; type: string; required?: boolean }> = []

  // 主表字段
  currentConfig.master?.fields?.forEach(f => {
    if (f.field) {
      fields.push({
        field: f.field,
        label: f.label || f.field,
        type: f.type || 'input',
        required: f.required
      })
    }
  })

  // 从表字段
  currentConfig.details?.forEach(detail => {
    detail.columns?.forEach(col => {
      if (col.field) {
        fields.push({
          field: col.field,
          label: col.title || col.field,
          type: col.type || 'input',
          required: false
        })
      }
    })
  })

  return fields
})

// 同步成功后刷新字段列表
function handleSyncSuccess() {
  loadDbFields()
  message.success('字段同步成功，请刷新页面查看')
}

// 当前字段是否存在于数据库中
const isFieldExistsInDb = computed(() => {
  if (!selectedMasterField.value?.field) return false
  return dbFields.value.includes(selectedMasterField.value.field)
})

// 当前从表列是否存在于数据库中
const isDetailFieldExistsInDb = computed(() => {
  if (!selectedDetailColumn.value?.field) return false
  return dbFields.value.includes(selectedDetailColumn.value.field)
})

// 加载数据库字段
async function loadDbFields() {
  // 根据当前选中的是主表字段还是从表列，选择对应的表名
  let tableName: string | undefined

  if (selectedDetailColumn.value) {
    // 从表列：使用当前选中从表的tableName
    const currentDetail = currentConfig.details?.[selectedDetailIndex.value]
    tableName = currentDetail?.tableName
    if (!tableName) {
      message.warning('请先设置从表的数据表名')
      return
    }
  } else {
    // 主表字段：使用主表的tableName
    tableName = (currentConfig.master as any)?.tableName
    if (!tableName) {
      message.warning('请先设置主表的数据库表名')
      return
    }
  }

  loadingDbFields.value = true
  try {
    // 调用API获取表结构
    const data = await getTableSchema(tableName)
    if (data && data.length > 0) {
      dbFields.value = data.map((col: any) => col.field)
      message.success(`已加载 ${dbFields.value.length} 个字段`)
    } else {
      dbFields.value = []
      message.warning('未找到表字段，请检查表名是否正确')
    }
  } catch (error) {
    console.error('加载数据库字段失败:', error)
    message.error('加载数据库字段失败')
    dbFields.value = []
  } finally {
    loadingDbFields.value = false
  }
}

// 选择模块
function selectModule(module: ModuleItem) {
  activeModuleId.value = module.id
  selectedMasterField.value = null
}

// 切换模块折叠状态
function toggleModuleCollapse(module: ModuleItem) {
  module.collapsed = !module.collapsed
}

// 添加模块
const showAddModuleModal = ref(false)
const newModuleForm = reactive({ name: '', id: '' })

function openAddModuleModal() {
  newModuleForm.name = ''
  newModuleForm.id = ''
  showAddModuleModal.value = true
}

function confirmAddModule() {
  if (!newModuleForm.name) {
    message.warning('请输入模块名称')
    return
  }
  const moduleId = newModuleForm.id || `module_${Date.now()}`
  const newModule: ModuleItem = {
    id: moduleId,
    name: newModuleForm.name,
    fields: [],
    fixed: false,
    collapsed: false,
    isSpacer: false
  }
  // 确保modules数组存在
  if (!currentConfig.master) {
    return
  }
  if (!(currentConfig.master as any).modules) {
    (currentConfig.master as any).modules = []
  }
  (currentConfig.master as any).modules.push(newModule)
  showAddModuleModal.value = false
  activeModuleId.value = moduleId
  message.success('模块添加成功')
}

// 删除模块
function deleteModule(moduleId: string) {
  const module = masterModules.value.find((m: ModuleItem) => m.id === moduleId)
  if (module?.fixed) {
    message.warning('固定模块不能删除')
    return
  }
  const idx = masterModules.value.findIndex((m: ModuleItem) => m.id === moduleId)
  if (idx !== undefined && idx >= 0) {
    masterModules.value.splice(idx, 1)
    if (activeModuleId.value === moduleId) {
      activeModuleId.value = ''
    }
    message.success('模块删除成功')
  }
}

// 复制模块
function duplicateModule(moduleId: string) {
  const module = masterModules.value.find((m: ModuleItem) => m.id === moduleId)
  if (!module) return
  const newModule = JSON.parse(JSON.stringify(module))
  newModule.id = `module_${Date.now()}`
  newModule.name = `${module.name} (副本)`
  newModule.fixed = false
  masterModules.value.push(newModule)
  message.success('模块复制成功')
}

// 全部折叠/展开
function collapseAllModules() {
  masterModules.value.forEach((m: ModuleItem) => m.collapsed = true)
}

function expandAllModules() {
  masterModules.value.forEach((m: ModuleItem) => m.collapsed = false)
}

// ========== 批量操作功能 ==========
const batchSelectMode = ref(false)
const selectedFieldIds = ref<string[]>([])

// 切换批量选择模式
function toggleBatchSelectMode() {
  batchSelectMode.value = !batchSelectMode.value
  if (!batchSelectMode.value) {
    selectedFieldIds.value = []
  }
}

// 选择/取消选择字段
function toggleFieldSelection(fieldId: string) {
  const idx = selectedFieldIds.value.indexOf(fieldId)
  if (idx >= 0) {
    selectedFieldIds.value.splice(idx, 1)
  } else {
    selectedFieldIds.value.push(fieldId)
  }
}

// 全选当前模块字段
function selectAllFieldsInModule(moduleId: string) {
  const module = masterModules.value.find((m: ModuleItem) => m.id === moduleId)
  if (!module) return
  module.fields?.forEach(f => {
    if (!selectedFieldIds.value.includes(f.field)) {
      selectedFieldIds.value.push(f.field)
    }
  })
}

// 取消全选当前模块字段
function deselectAllFieldsInModule(moduleId: string) {
  const module = masterModules.value.find((m: ModuleItem) => m.id === moduleId)
  if (!module) return
  selectedFieldIds.value = selectedFieldIds.value.filter(id =>
    !module.fields?.some(f => f.field === id)
  )
}

// 全选所有字段
function selectAllFields() {
  masterModules.value.forEach((m: ModuleItem) => {
    m.fields?.forEach(f => {
      if (!selectedFieldIds.value.includes(f.field)) {
        selectedFieldIds.value.push(f.field)
      }
    })
  })
}

// 取消全选
function deselectAllFields() {
  selectedFieldIds.value = []
}

// 批量删除选中字段
function batchDeleteFields() {
  if (!selectedFieldIds.value.length) {
    message.warning('请先选择要删除的字段')
    return
  }
  masterModules.value.forEach((m: ModuleItem) => {
    m.fields = m.fields?.filter(f => !selectedFieldIds.value.includes(f.field)) || []
  })
  message.success(`已删除 ${selectedFieldIds.value.length} 个字段`)
  selectedFieldIds.value = []
  batchSelectMode.value = false
}

// 批量移动字段到指定模块
function batchMoveFieldsToModule(targetModuleId: string) {
  if (!selectedFieldIds.value.length) {
    message.warning('请先选择要移动的字段')
    return
  }
  const targetModule = masterModules.value.find((m: ModuleItem) => m.id === targetModuleId)
  if (!targetModule) return

  const fieldsToMove: any[] = []
  masterModules.value.forEach((m: ModuleItem) => {
    const movingFields = m.fields?.filter(f => selectedFieldIds.value.includes(f.field)) || []
    fieldsToMove.push(...movingFields)
    m.fields = m.fields?.filter(f => !selectedFieldIds.value.includes(f.field)) || []
  })

  targetModule.fields = [...(targetModule.fields || []), ...fieldsToMove]
  message.success(`已移动 ${fieldsToMove.length} 个字段到 ${targetModule.name}`)
  selectedFieldIds.value = []
}

// 批量设置字段属性
const showBatchSetModal = ref(false)
const batchSetForm = reactive({
  required: null as boolean | null,
  readonly: null as boolean | null,
  hidden: null as boolean | null,
  span: null as number | null,
})

function openBatchSetModal() {
  if (!selectedFieldIds.value.length) {
    message.warning('请先选择要设置的字段')
    return
  }
  batchSetForm.required = null
  batchSetForm.readonly = null
  batchSetForm.hidden = null
  batchSetForm.span = null
  showBatchSetModal.value = true
}

function confirmBatchSet() {
  let count = 0
  masterModules.value.forEach((m: ModuleItem) => {
    m.fields?.forEach(f => {
      if (selectedFieldIds.value.includes(f.field)) {
        if (batchSetForm.required !== null) f.required = batchSetForm.required
        if (batchSetForm.readonly !== null) (f as any).readonly = batchSetForm.readonly
        if (batchSetForm.hidden !== null) (f as any).hidden = batchSetForm.hidden
        if (batchSetForm.span !== null) f.span = batchSetForm.span
        count++
      }
    })
  })
  message.success(`已更新 ${count} 个字段的属性`)
  showBatchSetModal.value = false
  selectedFieldIds.value = []
  batchSelectMode.value = false
}

// 添加占位模块
function addSpacerModule() {
  const spacerId = `spacer_${Date.now()}`
  masterModules.value.push({
    id: spacerId,
    name: '占位模块',
    fields: [],
    fixed: false,
    collapsed: false,
    isSpacer: true,
    hidden: false
  })
  message.success('占位模块已添加')
}

// ========== 主表多Tab布局 ==========
// 是否启用主表多Tab布局
const enableMasterMultiTab = computed({
  get: () => (currentConfig.master as any)?.enableMultiTab || false,
  set: (val) => {
    if (currentConfig.master) {
      (currentConfig.master as any).enableMultiTab = val
      if (val && masterTabs.value.length === 0) {
        // 启用时创建默认Tab
        addMasterTab()
      }
    }
  }
})

// 主表Tabs
const masterTabs = computed({
  get: () => (currentConfig.master as any)?.tabs || [],
  set: (val) => {
    if (currentConfig.master) {
      (currentConfig.master as any).tabs = val
    }
  }
})

// 当前选中的主表Tab
const activeMasterTabId = ref('')

// 当前选中的主表Tab对象
const activeMasterTab = computed(() => {
  return masterTabs.value.find((t: MasterTab) => t.id === activeMasterTabId.value) || masterTabs.value[0]
})

// 添加主表Tab
function addMasterTab() {
  const newId = `master_tab_${Date.now()}`
  const newTab: MasterTab = {
    id: newId,
    key: `tab${masterTabs.value.length + 1}`,
    name: masterTabs.value.length === 0 ? '基础信息' : `Tab${masterTabs.value.length + 1}`,
    order: masterTabs.value.length + 1,
    modules: masterTabs.value.length === 0 ? masterModules.value.map((m: ModuleItem) => m.id) : []
  }
  masterTabs.value.push(newTab)
  activeMasterTabId.value = newId
}

// 删除主表Tab
function removeMasterTab(index: number) {
  if (masterTabs.value.length <= 1) {
    message.warning('至少保留一个Tab')
    return
  }
  const removed = masterTabs.value[index]
  masterTabs.value.splice(index, 1)
  if (activeMasterTabId.value === removed.id) {
    activeMasterTabId.value = masterTabs.value[0]?.id || ''
  }
}

// 模块选项（用于Tab分配模块）
const moduleOptions = computed(() => {
  return masterModules.value.map((m: ModuleItem) => ({
    label: m.name,
    value: m.id
  }))
})

// 当前激活的Tab
const activeTab = ref('master')

// 选中的表单按钮
const selectedFormButton = ref<any>(null)

// 预设按钮配置
const presetButtons: Record<string, any> = {
  save: { label: '保存', type: 'primary', icon: 'lucide:save', action: 'save' },
  submit: { label: '提交审批', type: 'primary', icon: 'lucide:send', action: 'submit' },
  auditStatus: { label: '审批情况', type: 'default', icon: 'lucide:clipboard-list', action: 'auditStatus' },
  cancelEffective: { label: '申请撤销', type: 'default', icon: 'lucide:undo-2', action: 'cancelEffective' },
  delete: { label: '删除', type: 'danger', icon: 'lucide:trash-2', action: 'delete' },
  cancel: { label: '取消', type: 'default', icon: 'lucide:x', action: 'cancel' },
  back: { label: '返回', type: 'default', icon: 'lucide:arrow-left', action: 'back' },
  print: { label: '打印', type: 'default', icon: 'lucide:printer', action: 'print' },
  export: { label: '导出', type: 'default', icon: 'lucide:download', action: 'export' },
  custom: { label: '自定义按钮', type: 'default', icon: 'lucide:box', action: 'custom' },
}

// 添加表单按钮
function addFormButton(type: string) {
  const preset = presetButtons[type] || presetButtons.custom
  const btn = {
    key: `btn_${Date.now()}`,
    ...preset
  }
  if (!currentConfig.formButtons) {
    currentConfig.formButtons = []
  }
  currentConfig.formButtons.push(btn)
  selectedFormButton.value = btn
  selectedMasterField.value = null
  selectedDetailColumn.value = null
}

// 删除表单按钮
function removeFormButton(index: number) {
  currentConfig.formButtons?.splice(index, 1)
  selectedFormButton.value = null
}

// 选中表单按钮
function selectFormButton(btn: any) {
  selectedFormButton.value = btn
  selectedMasterField.value = null
  selectedDetailColumn.value = null
}

// 选中的主表字段
const selectedMasterField = ref<FormFieldSchema | null>(null)

// 选中的从表
const selectedDetailIndex = ref(0)

// 从表配置Tab切换
const detailConfigTab = ref('info')

// 选中的从表列
const selectedDetailColumn = ref<TableColumnSchema | null>(null)

// 从数据库加载字段相关
const showLoadFieldsModal = ref(false)
const loadingTables = ref(false)
const tableOptions = ref<Array<{label: string, value: string}>>([])
const tableColumns = ref<Array<{field: string, label: string, dataType: string, componentType: string}>>([])
const loadFieldsForm = reactive({
  tableName: '',
  selectedFields: [] as string[],
  loadAs: 'master' as 'master' | 'detail'
})

// 打开从数据库加载字段弹窗
function openLoadFieldsModal() {
  showLoadFieldsModal.value = true
  // 重置表单
  loadFieldsForm.tableName = ''
  loadFieldsForm.selectedFields = []
  tableColumns.value = []
  // 初始加载表列表（空关键字）
  searchTables('')
}

// 搜索数据表
async function searchTables(keyword: string) {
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

// 加载表字段
async function loadTableColumns(tableName: string) {
  if (!tableName) {
    tableColumns.value = []
    return
  }
  try {
    const data = await getTableSchema(tableName)
    tableColumns.value = data || []
    loadFieldsForm.selectedFields = tableColumns.value
      .filter((c: any) => !c.isPrimaryKey && !['creator', 'updater', 'create_time', 'update_time', 'deleted', 'tenant_id'].includes(c.columnName))
      .map((c: any) => c.field)
  } catch (e) {
    console.error('加载字段失败:', e)
  }
}

// 处理加载字段
function handleLoadFields() {
  if (!loadFieldsForm.selectedFields.length) {
    message.warning('请选择要加载的字段')
    return
  }

  const selectedCols = tableColumns.value.filter(c => loadFieldsForm.selectedFields.includes(c.field))

  if (loadFieldsForm.loadAs === 'master') {
    // 同步设置主表的tableName
    if (currentConfig.master && loadFieldsForm.tableName) {
      (currentConfig.master as any).tableName = loadFieldsForm.tableName
    }
    // 同步更新dbFields，供属性配置面板的字段名下拉使用
    dbFields.value = tableColumns.value.map(c => c.field)

    selectedCols.forEach(col => {
      const exists = currentConfig.master?.fields?.some(f => f.field === col.field)
      if (!exists) {
        currentConfig.master?.fields?.push({
          field: col.field,
          label: col.label,
          type: col.componentType || 'input',
          placeholder: `请输入${col.label}`,
          span: 12,
          required: false
        } as FormFieldSchema)
      }
    })
  } else {
    const detail = currentConfig.details?.[selectedDetailIndex.value]
    if (detail) {
      // 同步设置从表的tableName
      if (loadFieldsForm.tableName) {
        detail.tableName = loadFieldsForm.tableName
      }
      // 同步更新dbFields，供属性配置面板的字段名下拉使用
      dbFields.value = tableColumns.value.map(c => c.field)

      selectedCols.forEach(col => {
        const exists = detail.columns?.some(c => c.field === col.field)
        if (!exists) {
          detail.columns?.push({
            field: col.field,
            title: col.label,
            type: mapToColumnType(col.componentType),
            width: 120,
            align: 'left'
          } as TableColumnSchema)
        }
      })
    }
  }

  showLoadFieldsModal.value = false
  message.success(`已加载 ${selectedCols.length} 个字段`)
}

function mapToColumnType(componentType: string): string {
  const map: Record<string, string> = {
    'input': 'text', 'textarea': 'text', 'number': 'number', 'select': 'select',
    'date': 'date', 'datetime': 'datetime', 'switch': 'status', 'user': 'user', 'dept': 'dept'
  }
  return map[componentType] || 'text'
}

// 主表字段分类
const fieldCategories = [
  { key: 'all', label: '全部', icon: 'lucide:layout-grid' },
  { key: 'basic', label: '基础输入', icon: 'lucide:text-cursor-input' },
  { key: 'select', label: '选择器', icon: 'lucide:chevron-down-square' },
  { key: 'date', label: '日期时间', icon: 'lucide:calendar' },
  { key: 'advanced', label: '高级组件', icon: 'lucide:layers' },
  { key: 'upload', label: '上传组件', icon: 'lucide:upload' },
]

// 统一字段库（合并主表字段和从表列类型，去重后按分类整理）
const masterFieldTypes = [
  // 基础输入 (basic)
  { type: 'input', label: '输入框', icon: 'lucide:text-cursor-input', category: 'basic', desc: '单行文本输入' },
  { type: 'textarea', label: '多行文本', icon: 'lucide:align-left', category: 'basic', desc: '多行文本输入' },
  { type: 'text', label: '纯文本', icon: 'lucide:type', category: 'basic', desc: '只读文本显示' },
  { type: 'number', label: '数字', icon: 'lucide:hash', category: 'basic', desc: '数值输入' },
  { type: 'inputNumber', label: '可编辑数字', icon: 'lucide:calculator', category: 'basic', desc: '可编辑数字输入' },
  { type: 'money', label: '金额', icon: 'lucide:dollar-sign', category: 'basic', desc: '金额输入' },
  { type: 'percent', label: '百分比', icon: 'lucide:percent', category: 'basic', desc: '百分比输入' },
  // 选择器 (select)
  { type: 'select', label: '下拉选择', icon: 'lucide:chevron-down-square', category: 'select', desc: '单选下拉' },
  { type: 'multiSelect', label: '多选下拉', icon: 'lucide:list-checks', category: 'select', desc: '多选下拉' },
  { type: 'inputSelect', label: '可编辑下拉', icon: 'lucide:list', category: 'select', desc: '可编辑下拉选择' },
  { type: 'switch', label: '开关', icon: 'lucide:toggle-right', category: 'select', desc: '是/否切换' },
  { type: 'radio', label: '单选', icon: 'lucide:circle-dot', category: 'select', desc: '单选按钮组' },
  { type: 'checkbox', label: '多选', icon: 'lucide:check-square', category: 'select', desc: '复选框组' },
  // 日期时间 (date)
  { type: 'date', label: '日期', icon: 'lucide:calendar', category: 'date', desc: '日期选择' },
  { type: 'dateRange', label: '日期范围', icon: 'lucide:calendar-range', category: 'date', desc: '日期区间' },
  { type: 'datetime', label: '日期时间', icon: 'lucide:calendar-clock', category: 'date', desc: '日期+时间' },
  { type: 'time', label: '时间', icon: 'lucide:clock', category: 'date', desc: '时间选择' },
  { type: 'inputDate', label: '可编辑日期', icon: 'lucide:calendar-days', category: 'date', desc: '可编辑日期输入' },
  // 高级组件 (advanced)
  { type: 'cascader', label: '级联选择', icon: 'lucide:git-branch', category: 'advanced', desc: '多级联动' },
  { type: 'treeSelect', label: '树选择', icon: 'lucide:folder-tree', category: 'advanced', desc: '树形选择' },
  { type: 'user', label: '用户选择', icon: 'lucide:user', category: 'advanced', desc: '选择用户' },
  { type: 'dept', label: '部门选择', icon: 'lucide:building-2', category: 'advanced', desc: '选择部门' },
  { type: 'dict', label: '字典选择', icon: 'lucide:book-open', category: 'advanced', desc: '字典数据' },
  { type: 'tag', label: '标签', icon: 'lucide:tag', category: 'advanced', desc: '标签显示' },
  { type: 'status', label: '状态', icon: 'lucide:circle', category: 'advanced', desc: '状态显示' },
  { type: 'link', label: '链接', icon: 'lucide:link', category: 'advanced', desc: '超链接' },
  { type: 'editor', label: '富文本', icon: 'lucide:file-text', category: 'advanced', desc: '富文本编辑' },
  // 上传组件 (upload)
  { type: 'upload', label: '文件上传', icon: 'lucide:upload', category: 'upload', desc: '上传文件' },
  { type: 'uploadImage', label: '图片上传', icon: 'lucide:image-plus', category: 'upload', desc: '上传图片' },
  { type: 'image', label: '图片显示', icon: 'lucide:image', category: 'upload', desc: '图片预览' },
]

// 根据字段类型获取图标
function getFieldIcon(type: string): string {
  const field = masterFieldTypes.find(f => f.type === type)
  return field?.icon || 'lucide:type'
}

// 组件类型下拉选项（分组）
const fieldTypeOptions = computed(() => {
  const categories = [
    { key: 'basic', label: '基础输入' },
    { key: 'select', label: '选择器' },
    { key: 'date', label: '日期时间' },
    { key: 'advanced', label: '高级组件' },
    { key: 'upload', label: '上传组件' },
  ]
  return categories.map(cat => ({
    label: cat.label,
    options: masterFieldTypes
      .filter(f => f.category === cat.key)
      .map(ft => ({ label: ft.label, value: ft.type })),
  }))
})

// 字段搜索和分类筛选
const fieldSearchKeyword = ref('')
const activeFieldCategory = ref('all')

const filteredMasterFields = computed(() => {
  let result = masterFieldTypes
  // 按分类筛选
  if (activeFieldCategory.value !== 'all') {
    result = result.filter(f => f.category === activeFieldCategory.value)
  }
  // 按关键字搜索
  if (fieldSearchKeyword.value) {
    const keyword = fieldSearchKeyword.value.toLowerCase()
    result = result.filter(f =>
      f.label.toLowerCase().includes(keyword) ||
      f.type.toLowerCase().includes(keyword) ||
      f.desc?.toLowerCase().includes(keyword)
    )
  }
  return result
})

// 操作按钮类型
const buttonTypes = [
  { type: 'save', label: '保存', icon: 'lucide:save' },
  { type: 'submit', label: '提交审批', icon: 'lucide:send' },
  { type: 'auditStatus', label: '审批情况', icon: 'lucide:clipboard-list' },
  { type: 'cancelEffective', label: '申请撤销', icon: 'lucide:undo-2' },
  { type: 'delete', label: '删除', icon: 'lucide:trash-2' },
  { type: 'cancel', label: '取消', icon: 'lucide:x' },
  { type: 'back', label: '返回', icon: 'lucide:arrow-left' },
  { type: 'print', label: '打印', icon: 'lucide:printer' },
  { type: 'export', label: '导出', icon: 'lucide:download' },
  { type: 'custom', label: '自定义', icon: 'lucide:box' },
]

// 根据当前激活的Tab添加字段到主表或从表
function addFieldToCurrentTarget(type: string) {
  if (activeTab.value === 'master') {
    addMasterField(type)
  } else {
    addDetailColumn(type)
  }
}

// 从模板库添加字段
function addFieldFromTemplate(template: any) {
  const needDataSource = ['select', 'multiSelect', 'cascader', 'treeSelect', 'radio', 'checkbox'].includes(template.type)
  const field: any = {
    field: template.field || `field_${Date.now()}`,
    label: template.label || template.name,
    type: template.type as any,
    span: 12,
    required: template.required || false,
    readonly: template.readonly || false,
    hidden: template.hidden || false,
    widthPercent: 50,
    dataSource: needDataSource && template.config?.dictType
      ? { type: 'dict', dictType: template.config.dictType }
      : needDataSource && template.config?.options
        ? { type: 'static', staticData: template.config.options }
        : undefined,
    props: template.config ? { ...template.config } : undefined,
  }
  if (activeTab.value === 'master') {
    const targetModuleId = activeModuleId.value || 'basic'
    const targetModule = masterModules.value.find((m: ModuleItem) => m.id === targetModuleId)
    if (targetModule) {
      if (!targetModule.fields) targetModule.fields = []
      targetModule.fields.push(field)
      targetModule.collapsed = false
      message.success(`已添加「${field.label}」到「${targetModule.name}」`)
    }
  } else {
    addDetailColumn(template.type)
  }
  selectedMasterField.value = field
}

function addFieldsFromTemplates(templates: any[]) {
  templates.forEach(t => addFieldFromTemplate(t))
  message.success(`已批量添加 ${templates.length} 个字段`)
}

// 添加主表字段（添加到当前选中的模块或默认模块）
function addMasterField(type: string) {
  const field: any = {
    field: `master_${Date.now()}`,
    label: masterFieldTypes.find(f => f.type === type)?.label || '字段',
    type: type as any,
    span: 12,
    required: false,
    widthPercent: 50,
  }

  // 添加到当前选中的模块，或默认添加到基础信息模块
  const targetModuleId = activeModuleId.value || 'basic'
  let targetModule = masterModules.value.find((m: ModuleItem) => m.id === targetModuleId)

  if (targetModule) {
    if (!targetModule.fields) {
      targetModule.fields = []
    }
    targetModule.fields.push(field)
    // 确保模块展开
    targetModule.collapsed = false
    message.success(`字段已添加到「${targetModule.name}」模块`)
  } else {
    // 如果找不到目标模块，添加到第一个非固定模块
    const firstModule = masterModules.value.find((m: ModuleItem) => !m.fixed && !m.isSpacer)
    if (firstModule) {
      if (!firstModule.fields) {
        firstModule.fields = []
      }
      firstModule.fields.push(field)
      firstModule.collapsed = false
      message.success(`字段已添加到「${firstModule.name}」模块`)
    } else {
      message.warning('未找到可用模块，请先添加模块')
      return
    }
  }

  selectedMasterField.value = field
  activeTab.value = 'master'
}

// 批量设置模块内所有字段宽度
function setAllFieldsWidth(width: number) {
  if (!activeModule.value?.fields) return
  activeModule.value.fields.forEach((f: any) => f.widthPercent = width)
  message.success(`已将所有字段设为 ${width}%`)
}

// 清空模块字段
function clearModuleFields() {
  if (!activeModule.value || activeModule.value.fixed) {
    message.warning('固定模块不能清空')
    return
  }
  activeModule.value.fields = []
  message.success('字段已清空')
}

// 导入配置
function handleImportConfig(config: any) {
  Object.assign(currentConfig, config)
}

// 添加从表列
function addDetailColumn(type: string) {
  const detail = currentConfig.details?.[selectedDetailIndex.value]
  if (!detail) return

  const column: TableColumnSchema = {
    field: `detail_col_${Date.now()}`,
    title: masterFieldTypes.find(c => c.type === type)?.label || '列',
    type: type as any,
    width: 120,
  }
  detail.columns?.push(column)
  selectedDetailColumn.value = column
  activeTab.value = 'detail'
}

// 添加从表
function addDetail() {
  const newDetail = {
    key: `detail_${Date.now()}`,
    title: `从表${(currentConfig.details?.length || 0) + 1}`,
    relationField: '',
    columns: [],
    editable: true,
  }
  currentConfig.details?.push(newDetail)
  selectedDetailIndex.value = (currentConfig.details?.length || 1) - 1
}

// 删除从表
function removeDetail(index: number) {
  if ((currentConfig.details?.length || 0) <= 1) {
    message.warning('至少保留一个从表')
    return
  }
  currentConfig.details?.splice(index, 1)
  selectedDetailIndex.value = Math.max(0, index - 1)
}

// 从模块中删除字段
function removeFieldFromModule(moduleId: string, fieldIndex: number) {
  const module = masterModules.value.find((m: ModuleItem) => m.id === moduleId)
  if (module) {
    module.fields.splice(fieldIndex, 1)
    selectedMasterField.value = null
  }
}

// 删除主表字段（兼容旧版）
function removeMasterField(index: number) {
  // 找到字段所在的模块并删除
  let count = 0
  for (const module of masterModules.value) {
    if (index < count + module.fields.length) {
      module.fields.splice(index - count, 1)
      break
    }
    count += module.fields.length
  }
  selectedMasterField.value = null
}

// 删除从表列
function removeDetailColumn(index: number) {
  const detail = currentConfig.details?.[selectedDetailIndex.value]
  detail?.columns?.splice(index, 1)
  selectedDetailColumn.value = null
}

// 选择主表字段
function selectMasterField(field: FormFieldSchema) {
  selectedMasterField.value = field
  selectedDetailColumn.value = null
}

// 选择从表列
function selectDetailColumn(column: TableColumnSchema) {
  selectedDetailColumn.value = column
  selectedMasterField.value = null
}

// 当前从表
const currentDetail = ref(currentConfig.details?.[0])

// 切换从表
function switchDetail(index: number) {
  selectedDetailIndex.value = index
  currentDetail.value = currentConfig.details?.[index]
  selectedDetailColumn.value = null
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
      type: 'master-detail',
      moduleId: configModule.value || undefined,
      schemaJson: JSON.stringify(currentConfig),
    }

    const res = await saveConfig(saveData)

    // 如果是新建，更新configId
    if (res?.id && !configId.value) {
      configId.value = res.id
      // 更新URL参数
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
  } finally {
    isLoading.value = false
  }
}

// 监听配置变化
watch(
  () => [currentConfig.code, currentConfig.name, currentConfig.master, currentConfig.details],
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
    const draftKey = `lowcode_master_detail_draft_${currentConfig.code || 'new'}`
    localStorage.setItem(draftKey, JSON.stringify(currentConfig))
    hasUnsavedChanges.value = false
    lastSaveTime.value = new Date().toLocaleTimeString()
  } catch (e) {
    console.error('自动保存失败:', e)
  } finally {
    isSaving.value = false
  }
}

// 预览
function handlePreview() {
  message.info('主从表预览功能开发中...')
}
</script>

<template>
  <Page
    title="主从表设计器"
    description="CooMeng Low-Code Platform - 可视化主从表配置"
  >
    <div class="master-detail-designer" :class="{ 'is-dark': isDark }">
      <!-- 顶部工具栏 -->
      <div class="designer-toolbar">
        <div class="toolbar-content">
          <a-input v-model:value="currentConfig.code" placeholder="配置编码" style="width: 150px" />
          <a-input v-model:value="currentConfig.name" placeholder="配置名称" style="width: 150px" />
          <a-select
            v-model:value="configModule"
            placeholder="所属模块"
            :options="dictModuleOptions"
            allow-clear
            style="width: 130px"
          />
          <a-divider type="vertical" />
          <span>布局模式:</span>
          <a-radio-group v-model:value="currentConfig.layout.type" button-style="solid" size="small">
            <a-radio-button value="tab">Tab页签</a-radio-button>
            <a-radio-button value="inline">内嵌表格</a-radio-button>
          </a-radio-group>
          <a-divider type="vertical" />
          <a-button @click="openLoadFieldsModal">
            <IconifyIcon icon="lucide:database" /> 从数据库加载
          </a-button>
          <SyncToDatabase
            :table-name="(currentConfig.master as any)?.tableName || ''"
            :fields="syncFieldsList"
            @success="handleSyncSuccess"
          />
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
          <a-button type="primary" @click="handleSave">保存</a-button>
          <a-button @click="handlePreview">预览</a-button>
          <a-divider type="vertical" />
          <ConfigImportExport :config="currentConfig" config-type="master-detail" @import="handleImportConfig" />
          <LivePreview config-type="master-detail" :schema="currentConfig" />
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
          <a-form-item label="选择数据表">
            <a-select
              v-model:value="loadFieldsForm.tableName"
              show-search
              placeholder="输入表名搜索"
              :filter-option="false"
              :options="tableOptions"
              :loading="loadingTables"
              @search="searchTables"
              @change="loadTableColumns"
            />
          </a-form-item>
          <a-form-item label="选择字段">
            <a-checkbox-group v-model:value="loadFieldsForm.selectedFields" style="width: 100%">
              <a-row :gutter="[8, 8]">
                <a-col v-for="col in tableColumns" :key="col.field" :span="8">
                  <a-checkbox :value="col.field">
                    {{ col.label }} <span style="color: #999; font-size: 12px">({{ col.field }})</span>
                  </a-checkbox>
                </a-col>
              </a-row>
            </a-checkbox-group>
          </a-form-item>
          <a-form-item label="加载为">
            <a-radio-group v-model:value="loadFieldsForm.loadAs">
              <a-radio value="master">主表字段</a-radio>
              <a-radio value="detail">从表列</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-form>
      </a-modal>

      <!-- 批量设置字段属性弹窗 -->
      <a-modal
        v-model:open="showBatchSetModal"
        title="批量设置字段属性"
        width="500px"
        @ok="confirmBatchSet"
      >
        <div class="batch-set-info">
          <IconifyIcon icon="lucide:info" style="color: #1890ff" />
          <span>将对已选择的 <strong>{{ selectedFieldIds.length }}</strong> 个字段进行批量设置</span>
        </div>
        <a-form layout="vertical" size="small" style="margin-top: 16px">
          <a-row :gutter="16">
            <a-col :span="12">
              <a-form-item label="必填">
                <a-select v-model:value="batchSetForm.required" placeholder="不修改" allow-clear>
                  <a-select-option :value="true">是</a-select-option>
                  <a-select-option :value="false">否</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="只读">
                <a-select v-model:value="batchSetForm.readonly" placeholder="不修改" allow-clear>
                  <a-select-option :value="true">是</a-select-option>
                  <a-select-option :value="false">否</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="隐藏">
                <a-select v-model:value="batchSetForm.hidden" placeholder="不修改" allow-clear>
                  <a-select-option :value="true">是</a-select-option>
                  <a-select-option :value="false">否</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="宽度占比">
                <a-select v-model:value="batchSetForm.span" placeholder="不修改" allow-clear>
                  <a-select-option :value="6">25% (1/4)</a-select-option>
                  <a-select-option :value="8">33% (1/3)</a-select-option>
                  <a-select-option :value="12">50% (1/2)</a-select-option>
                  <a-select-option :value="18">75% (3/4)</a-select-option>
                  <a-select-option :value="24">100% (整行)</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
          </a-row>
        </a-form>
        <a-alert type="info" message="留空的属性不会被修改" style="margin-top: 8px" />
      </a-modal>

      <div class="designer-main">
        <!-- 左侧组件面板 -->
        <div class="component-panel">
          <a-tabs size="small" centered>
            <a-tab-pane key="fields" tab="字段库">
              <!-- 添加目标提示 -->
              <div class="field-target-hint">
                <IconifyIcon :icon="activeTab === 'master' ? 'lucide:table' : 'lucide:grid-3x3'" />
                <span>添加到：<strong>{{ activeTab === 'master' ? '主表' : '从表' }}</strong></span>
              </div>
              <!-- 搜索框 -->
              <div class="field-search-box">
                <a-input
                  v-model:value="fieldSearchKeyword"
                  placeholder="搜索字段..."
                  allow-clear
                  size="small"
                >
                  <template #prefix>
                    <IconifyIcon icon="lucide:search" style="color: #999" />
                  </template>
                </a-input>
              </div>
              <!-- 分类标签 -->
              <div class="field-category-tabs">
                <div
                  v-for="cat in fieldCategories"
                  :key="cat.key"
                  class="category-tag"
                  :class="{ active: activeFieldCategory === cat.key }"
                  @click="activeFieldCategory = cat.key"
                >
                  <IconifyIcon :icon="cat.icon" />
                  <span>{{ cat.label }}</span>
                </div>
              </div>
              <!-- 字段列表 -->
              <div class="component-list">
                <a-tooltip v-for="item in filteredMasterFields" :key="item.type" :title="item.desc" placement="right">
                  <div
                    class="component-item"
                    @click="addFieldToCurrentTarget(item.type)"
                  >
                    <IconifyIcon :icon="item.icon" class="component-icon" />
                    <span>{{ item.label }}</span>
                  </div>
                </a-tooltip>
                <a-empty v-if="!filteredMasterFields.length" :image="null" description="未找到匹配字段" style="padding: 20px 0" />
              </div>
            </a-tab-pane>
            <a-tab-pane key="templates" tab="模板库">
              <div style="padding: 4px">
                <FieldTemplateLibrary
                  @select="addFieldFromTemplate"
                  @select-batch="addFieldsFromTemplates"
                />
              </div>
            </a-tab-pane>
            </a-tabs>
        </div>

        <!-- 中间设计画布 -->
        <div class="design-canvas">
          <a-tabs v-model:activeKey="activeTab" size="small">
            <!-- 主表配置 -->
            <a-tab-pane key="master" tab="主表配置">
              <div class="canvas-section">
                <!-- 多Tab布局配置 -->
                <div class="multi-tab-config">
                  <div class="enable-switch">
                    <a-switch v-model:checked="enableMasterMultiTab" size="small" />
                    <span class="switch-label">启用主表多Tab布局</span>
                    <a-tooltip title="启用后，主表区域将以Tab形式展示，每个Tab可包含不同的模块">
                      <IconifyIcon icon="lucide:help-circle" style="color: #999; cursor: help; margin-left: 4px" />
                    </a-tooltip>
                  </div>

                  <!-- Tab管理区域 -->
                  <template v-if="enableMasterMultiTab">
                    <div class="tab-bar">
                      <VueDraggable
                        v-model="masterTabs"
                        item-key="id"
                        handle=".tab-drag-handle"
                        :animation="200"
                        class="tab-list"
                      >
                        <template #item="{ element: tab, index }">
                          <div
                            class="tab-item"
                            :class="{ active: activeMasterTabId === tab.id }"
                            @click="activeMasterTabId = tab.id"
                          >
                            <span class="tab-drag-handle">
                              <IconifyIcon icon="lucide:grip-vertical" />
                            </span>
                            <span class="tab-name">{{ tab.name }}</span>
                            <span class="tab-close" @click.stop="removeMasterTab(index)" v-if="masterTabs.length > 1">
                              <IconifyIcon icon="lucide:x" />
                            </span>
                          </div>
                        </template>
                      </VueDraggable>
                      <a-button size="small" type="text" class="add-tab-btn" @click="addMasterTab">
                        <IconifyIcon icon="lucide:plus" /> 添加Tab
                      </a-button>
                    </div>

                    <!-- 当前Tab属性编辑 -->
                    <div class="tab-properties" v-if="activeMasterTab">
                      <div class="tab-props-row">
                        <div class="tab-prop-item">
                          <span class="prop-label">Tab名称:</span>
                          <a-input v-model:value="activeMasterTab.name" size="small" style="width: 100px" />
                        </div>
                        <div class="tab-prop-item">
                          <span class="prop-label">Key:</span>
                          <a-input v-model:value="activeMasterTab.key" size="small" style="width: 80px" />
                        </div>
                        <div class="tab-prop-item" style="flex: 1">
                          <span class="prop-label">包含模块:</span>
                          <a-select
                            v-model:value="activeMasterTab.modules"
                            mode="multiple"
                            :options="moduleOptions"
                            size="small"
                            style="flex: 1; min-width: 150px"
                            placeholder="选择模块"
                          />
                        </div>
                      </div>
                    </div>
                  </template>
                </div>

                <a-divider style="margin: 8px 0" />

                <div class="section-header">
                    <span>标签宽度</span>
                    <a-input-number v-model:value="currentConfig.master.layout.labelWidth" :min="80" :max="200" size="small" style="width: 70px" />
                    <span>列数</span>
                    <a-input-number v-model:value="currentConfig.master.layout.columns" :min="1" :max="4" size="small" style="width: 50px" />
                    <a-divider type="vertical" />
                    <a-button size="small" @click="openAddModuleModal">
                      <IconifyIcon icon="lucide:plus" /> 添加模块
                    </a-button>
                    <a-button size="small" @click="addSpacerModule">
                      <IconifyIcon icon="lucide:layout-grid" /> 占位模块
                    </a-button>
                    <a-button size="small" @click="collapseAllModules">
                      <IconifyIcon icon="lucide:minus-circle" /> 折叠
                    </a-button>
                    <a-button size="small" @click="expandAllModules">
                      <IconifyIcon icon="lucide:plus-circle" /> 展开
                    </a-button>
                    <a-divider type="vertical" />
                    <a-button
                      size="small"
                      :type="batchSelectMode ? 'primary' : 'default'"
                      @click="toggleBatchSelectMode"
                    >
                      <IconifyIcon icon="lucide:check-square" /> {{ batchSelectMode ? '退出批量' : '批量操作' }}
                    </a-button>
                </div>

                <!-- 批量操作工具栏 -->
                <div v-if="batchSelectMode" class="batch-toolbar">
                  <div class="batch-info">
                    <IconifyIcon icon="lucide:info" />
                    <span>已选择 <strong>{{ selectedFieldIds.length }}</strong> 个字段</span>
                  </div>
                  <a-space :size="8">
                    <a-button size="small" @click="selectAllFields">
                      <IconifyIcon icon="lucide:check-check" /> 全选
                    </a-button>
                    <a-button size="small" @click="deselectAllFields">
                      <IconifyIcon icon="lucide:square" /> 取消全选
                    </a-button>
                    <a-divider type="vertical" />
                    <a-dropdown>
                      <a-button size="small" :disabled="!selectedFieldIds.length">
                        <IconifyIcon icon="lucide:move" /> 移动到 <IconifyIcon icon="lucide:chevron-down" />
                      </a-button>
                      <template #overlay>
                        <a-menu>
                          <a-menu-item
                            v-for="m in masterModules.filter((mod: any) => !mod.isSpacer)"
                            :key="m.id"
                            @click="batchMoveFieldsToModule(m.id)"
                          >
                            {{ m.name }}
                          </a-menu-item>
                        </a-menu>
                      </template>
                    </a-dropdown>
                    <a-button size="small" :disabled="!selectedFieldIds.length" @click="openBatchSetModal">
                      <IconifyIcon icon="lucide:settings" /> 批量设置
                    </a-button>
                    <a-popconfirm
                      title="确定删除选中的字段吗？"
                      @confirm="batchDeleteFields"
                      :disabled="!selectedFieldIds.length"
                    >
                      <a-button size="small" danger :disabled="!selectedFieldIds.length">
                        <IconifyIcon icon="lucide:trash-2" /> 批量删除
                      </a-button>
                    </a-popconfirm>
                  </a-space>
                </div>

                <!-- 模块化布局 -->
                <div class="module-canvas">
                  <a-empty v-if="!masterModules.length" description="暂无模块，请添加模块" />
                  <VueDraggable
                    v-else
                    v-model="masterModules"
                    :animation="200"
                    handle=".module-drag-handle"
                    item-key="id"
                    class="modules-container"
                  >
                    <template #item="{ element: module, index: moduleIndex }">
                      <div
                        class="module-block"
                        :class="{ active: activeModuleId === module.id, 'is-fixed': module.fixed, 'is-spacer': module.isSpacer }"
                        @click="selectModule(module)"
                      >
                        <!-- 模块头部 -->
                        <div class="module-header">
                          <div class="module-drag-handle">
                            <IconifyIcon icon="lucide:grip-vertical" />
                          </div>
                          <a-button
                            v-if="!module.isSpacer"
                            type="text"
                            size="small"
                            @click.stop="toggleModuleCollapse(module)"
                          >
                            <IconifyIcon :icon="module.collapsed ? 'lucide:chevron-right' : 'lucide:chevron-down'" />
                          </a-button>
                          <a-input
                            v-model:value="module.name"
                            size="small"
                            style="width: 120px"
                            @click.stop
                          />
                          <a-tag v-if="module.isSpacer" size="small" color="default">
                            <IconifyIcon icon="lucide:layout-grid" style="margin-right: 4px" /> 占位
                          </a-tag>
                          <a-tag v-if="module.fixed" size="small" color="orange">固定</a-tag>
                          <a-tag v-if="!module.isSpacer" size="small" color="blue">{{ module.fields?.length || 0 }} 字段</a-tag>
                          <!-- 占位模块的显隐切换 -->
                          <a-tooltip v-if="module.isSpacer" title="开启占位：前端不可见但占用空间；关闭：完全隐藏不占空间">
                            <a-switch
                              v-model:checked="module.hidden"
                              size="small"
                              checked-children="不占位"
                              un-checked-children="占位"
                              @click="(e: Event) => e.stopPropagation()"
                            />
                          </a-tooltip>
                          <div class="module-actions">
                            <a-tooltip title="复制模块">
                              <a-button type="text" size="small" @click.stop="duplicateModule(module.id)">
                                <IconifyIcon icon="lucide:copy" />
                              </a-button>
                            </a-tooltip>
                            <a-tooltip title="删除模块">
                              <a-button
                                type="text"
                                size="small"
                                danger
                                :disabled="module.fixed"
                                @click.stop="deleteModule(module.id)"
                              >
                                <IconifyIcon icon="lucide:trash-2" />
                              </a-button>
                            </a-tooltip>
                          </div>
                        </div>

                        <!-- 模块字段区域（占位模块不显示字段区域） -->
                        <div v-show="!module.collapsed && !module.isSpacer" class="module-content">
                          <VueDraggable
                            v-model="module.fields"
                            :group="{ name: 'module-fields', pull: true, put: true }"
                            :animation="200"
                            handle=".field-drag-handle"
                            item-key="field"
                            class="field-drop-zone"
                            :class="{ 'is-empty': !module.fields?.length }"
                          >
                            <template #item="{ element: field, index: fieldIndex }">
                              <div
                                class="module-field-item"
                                :class="{
                                  active: selectedMasterField?.field === field.field,
                                  selected: batchSelectMode && selectedFieldIds.includes(field.field)
                                }"
                                :style="{ width: `calc(${field.widthPercent || 50}% - 8px)` }"
                                @click.stop="batchSelectMode ? toggleFieldSelection(field.field) : selectMasterField(field)"
                              >
                                <a-checkbox
                                  v-if="batchSelectMode"
                                  :checked="selectedFieldIds.includes(field.field)"
                                  class="field-checkbox"
                                  @click.stop
                                  @change="toggleFieldSelection(field.field)"
                                />
                                <div v-else class="field-drag-handle">
                                  <IconifyIcon icon="lucide:grip-vertical" />
                                </div>
                                <div class="field-info">
                                  <span class="field-label">{{ field.label }}</span>
                                  <span class="field-name">{{ field.field }}</span>
                                </div>
                                <a-dropdown :trigger="['click']" @click.stop>
                                  <div class="field-width-badge">{{ field.widthPercent || 50 }}%</div>
                                  <template #overlay>
                                    <a-menu @click="({ key }) => field.widthPercent = Number(key)">
                                      <a-menu-item key="25">25% (1/4)</a-menu-item>
                                      <a-menu-item key="33">33% (1/3)</a-menu-item>
                                      <a-menu-item key="50">50% (1/2)</a-menu-item>
                                      <a-menu-item key="75">75% (3/4)</a-menu-item>
                                      <a-menu-item key="100">100% (整行)</a-menu-item>
                                    </a-menu>
                                  </template>
                                </a-dropdown>
                                <a-button
                                  type="text"
                                  size="small"
                                  class="field-close-btn"
                                  @click.stop="removeFieldFromModule(module.id, fieldIndex)"
                                >
                                  <IconifyIcon icon="lucide:x" />
                                </a-button>
                              </div>
                            </template>
                          </VueDraggable>
                          <div v-if="!module.fields?.length" class="empty-tip">
                            从左侧拖入字段或点击添加
                          </div>
                        </div>
                      </div>
                    </template>
                  </VueDraggable>
                </div>
              </div>
            </a-tab-pane>

            <!-- 从表配置 -->
            <a-tab-pane key="detail" tab="从表配置">
              <div class="canvas-section">
                <div class="section-header">
                  <a-space>
                    <a-select v-model:value="selectedDetailIndex" size="small" style="width: 150px" @change="switchDetail">
                      <a-select-option v-for="(detail, idx) in currentConfig.details" :key="idx" :value="idx">
                        {{ detail.title }}
                      </a-select-option>
                    </a-select>
                    <a-button size="small" @click="addDetail" style="margin-left: 8px">
                      <IconifyIcon icon="lucide:plus" /> 添加从表
                    </a-button>
                    <a-button size="small" danger @click="removeDetail(selectedDetailIndex)" style="margin-left: 8px">
                      <IconifyIcon icon="lucide:trash-2" /> 删除
                    </a-button>
                  </a-space>
                </div>

                <div v-if="currentConfig.details?.[selectedDetailIndex]" class="detail-config">
                  <!-- 从表配置Tab -->
                  <a-tabs v-model:activeKey="detailConfigTab" size="small" style="margin-bottom: 12px">
                    <a-tab-pane key="info" tab="信息配置" />
                    <a-tab-pane key="columns" tab="列配置" />
                  </a-tabs>

                  <!-- 信息配置内容 -->
                  <div v-show="detailConfigTab === 'info'" class="detail-info-content">
                    <!-- 从表基础信息卡片 -->
                    <div class="detail-info-card">
                    <div class="card-header">
                      <IconifyIcon icon="lucide:table-2" class="card-icon" />
                      <span>从表基础信息</span>
                    </div>
                    <a-row :gutter="12">
                      <a-col :span="8">
                        <a-form-item label="从表标题" style="margin-bottom: 8px">
                          <a-input v-model:value="currentConfig.details[selectedDetailIndex].title" size="small" placeholder="从表名称" />
                        </a-form-item>
                      </a-col>
                      <a-col :span="8">
                        <a-form-item label="数据表名" style="margin-bottom: 8px">
                          <a-input v-model:value="currentConfig.details[selectedDetailIndex].tableName" size="small" placeholder="detail_table" />
                        </a-form-item>
                      </a-col>
                      <a-col :span="8">
                        <a-form-item label="API路径" style="margin-bottom: 8px">
                          <a-input v-model:value="currentConfig.details[selectedDetailIndex].apiPath" size="small" placeholder="/api/detail" />
                        </a-form-item>
                      </a-col>
                    </a-row>
                  </div>

                  <!-- 主从关联配置卡片 -->
                  <div class="detail-relation-card">
                    <div class="card-header">
                      <IconifyIcon icon="lucide:link" class="card-icon" style="color: #1890ff" />
                      <span>主从关联配置</span>
                      <a-tag color="blue" size="small">数据联动</a-tag>
                    </div>
                    <a-row :gutter="12">
                      <a-col :span="8">
                        <a-form-item label="主表关联字段" style="margin-bottom: 8px">
                          <a-select
                            v-model:value="currentConfig.details[selectedDetailIndex].relationField"
                            size="small"
                            placeholder="选择主表字段"
                            style="width: 100%"
                            allow-clear
                          >
                            <a-select-option v-for="f in masterFields" :key="f.field" :value="f.field">
                              {{ f.label }} ({{ f.field }})
                            </a-select-option>
                          </a-select>
                        </a-form-item>
                      </a-col>
                      <a-col :span="8">
                        <a-form-item label="从表外键字段" style="margin-bottom: 8px">
                          <a-input v-model:value="currentConfig.details[selectedDetailIndex].foreignKey" size="small" placeholder="如: master_id" />
                        </a-form-item>
                      </a-col>
                      <a-col :span="8">
                        <a-form-item label="关联类型" style="margin-bottom: 8px">
                          <a-select v-model:value="currentConfig.details[selectedDetailIndex].relationType" size="small" style="width: 100%">
                            <a-select-option value="oneToMany">一对多</a-select-option>
                            <a-select-option value="manyToMany">多对多</a-select-option>
                          </a-select>
                        </a-form-item>
                      </a-col>
                    </a-row>
                  </div>

                  <!-- 从表行为配置 -->
                  <div class="detail-behavior-card">
                    <div class="card-header">
                      <IconifyIcon icon="lucide:settings-2" class="card-icon" style="color: #52c41a" />
                      <span>行为配置</span>
                    </div>
                    <a-row :gutter="[12, 8]">
                      <a-col :span="6">
                        <div class="behavior-item">
                          <span class="behavior-label">可编辑</span>
                          <a-switch v-model:checked="currentConfig.details[selectedDetailIndex].editable" size="small" />
                        </div>
                      </a-col>
                      <a-col :span="6">
                        <div class="behavior-item">
                          <span class="behavior-label">可新增行</span>
                          <a-switch v-model:checked="currentConfig.details[selectedDetailIndex].canAddRow" size="small" />
                        </div>
                      </a-col>
                      <a-col :span="6">
                        <div class="behavior-item">
                          <span class="behavior-label">可删除行</span>
                          <a-switch v-model:checked="currentConfig.details[selectedDetailIndex].canDeleteRow" size="small" />
                        </div>
                      </a-col>
                      <a-col :span="6">
                        <div class="behavior-item">
                          <span class="behavior-label">可排序</span>
                          <a-switch v-model:checked="currentConfig.details[selectedDetailIndex].sortable" size="small" />
                        </div>
                      </a-col>
                      <a-col :span="6">
                        <div class="behavior-item">
                          <span class="behavior-label">显示序号</span>
                          <a-switch v-model:checked="currentConfig.details[selectedDetailIndex].showIndex" size="small" />
                        </div>
                      </a-col>
                      <a-col :span="6">
                        <div class="behavior-item">
                          <span class="behavior-label">显示选择</span>
                          <a-switch v-model:checked="currentConfig.details[selectedDetailIndex].showSelection" size="small" />
                        </div>
                      </a-col>
                      <a-col :span="6">
                        <div class="behavior-item">
                          <span class="behavior-label">行复制</span>
                          <a-switch v-model:checked="currentConfig.details[selectedDetailIndex].canCopyRow" size="small" />
                        </div>
                      </a-col>
                      <a-col :span="6">
                        <div class="behavior-item">
                          <span class="behavior-label">批量导入</span>
                          <a-switch v-model:checked="currentConfig.details[selectedDetailIndex].canImport" size="small" />
                        </div>
                      </a-col>
                    </a-row>
                  </div>
                  </div>

                  <!-- 列配置内容 -->
                  <div v-show="detailConfigTab === 'columns'" class="detail-columns-content">
                    <a-empty v-if="!currentConfig.details[selectedDetailIndex]?.columns?.length" description="点击左侧添加从表列" />
                    <VueDraggable
                      v-else
                      v-model="currentConfig.details[selectedDetailIndex].columns"
                      :animation="200"
                      handle=".drag-handle"
                      item-key="field"
                      class="items-container"
                    >
                      <template #item="{ element: column, index }">
                        <div
                          class="config-item"
                          :class="{ selected: selectedDetailColumn?.field === column.field }"
                          @click="selectDetailColumn(column)"
                        >
                          <div class="item-header">
                            <IconifyIcon icon="lucide:grip-vertical" class="drag-handle" />
                            <span class="item-label">{{ column.title }}</span>
                            <a-tag size="small">{{ column.type }}</a-tag>
                            <a-tag size="small" color="blue">{{ column.width }}px</a-tag>
                          </div>
                          <div class="item-actions">
                            <a-button type="text" size="small" danger @click.stop="removeDetailColumn(index)">
                              <IconifyIcon icon="lucide:trash-2" />
                            </a-button>
                          </div>
                        </div>
                      </template>
                    </VueDraggable>
                  </div>
                </div>
              </div>
            </a-tab-pane>

            <!-- API配置 -->
            <a-tab-pane key="api" tab="API配置">
              <div class="api-config">
                <a-form layout="vertical" size="small">
                  <a-form-item label="获取详情接口">
                    <a-input v-model:value="currentConfig.api.get" placeholder="/api/xxx/get" />
                  </a-form-item>
                  <a-form-item label="保存接口">
                    <a-input v-model:value="currentConfig.api.save" placeholder="/api/xxx/save" />
                  </a-form-item>
                </a-form>
              </div>
            </a-tab-pane>

            <!-- 联动规则 -->
            <a-tab-pane key="linkage" tab="联动规则">
              <LinkageRuleDesigner
                :fields="linkageFields"
                :rules="currentConfig.linkageRules || []"
                @update:rules="(rules) => currentConfig.linkageRules = rules"
              />
            </a-tab-pane>

            <!-- Tab管理 -->
            <a-tab-pane key="tabs" tab="Tab管理">
              <TabManager
                :tabs="tabList"
                :active-key="activeTab"
                :enable-multi-tab="currentConfig.enableMultiTab ?? true"
                @update:tabs="(tabs) => tabList = tabs"
                @update:active-key="(key) => activeTab = key"
                @update:enable-multi-tab="(v) => currentConfig.enableMultiTab = v"
                @add="addDetailTab"
                @remove="removeDetailTab"
              />
            </a-tab-pane>

            <!-- 生命周期钩子 -->
            <a-tab-pane key="hooks" tab="生命周期">
              <LifecycleHooks
                :hooks="currentConfig.lifecycleHooks || {}"
                @update:hooks="(hooks) => currentConfig.lifecycleHooks = hooks"
              />
            </a-tab-pane>

            <!-- 操作按钮 -->
            <a-tab-pane key="buttons" tab="操作按钮">
              <div class="form-buttons-config">
                <div class="section-header">
                  <span>表单操作按钮</span>
                  <a-dropdown>
                    <a-button size="small" type="primary">
                      <IconifyIcon icon="lucide:plus" /> 添加按钮
                    </a-button>
                    <template #overlay>
                      <a-menu @click="({key}) => addFormButton(key)">
                        <a-menu-item key="save">保存</a-menu-item>
                        <a-menu-item key="submit">提交审批</a-menu-item>
                        <a-menu-item key="auditStatus">审批情况</a-menu-item>
                        <a-menu-item key="cancelEffective">申请撤销</a-menu-item>
                        <a-menu-item key="delete">删除</a-menu-item>
                        <a-menu-item key="cancel">取消</a-menu-item>
                        <a-menu-item key="back">返回</a-menu-item>
                        <a-menu-item key="print">打印</a-menu-item>
                        <a-menu-item key="export">导出</a-menu-item>
                        <a-menu-item key="custom">自定义</a-menu-item>
                      </a-menu>
                    </template>
                  </a-dropdown>
                </div>
                <VueDraggable
                  v-model="currentConfig.formButtons"
                  item-key="key"
                  handle=".drag-handle"
                  class="buttons-list"
                >
                  <template #item="{ element: btn, index }">
                    <div class="button-item" :class="{ selected: selectedFormButton?.key === btn.key }" @click="selectFormButton(btn)">
                      <div class="item-info">
                        <IconifyIcon icon="lucide:grip-vertical" class="drag-handle" />
                        <IconifyIcon v-if="btn.icon" :icon="btn.icon" />
                        <span class="item-label">{{ btn.label }}</span>
                        <a-tag size="small" :color="btn.type === 'primary' ? 'blue' : btn.type === 'danger' ? 'red' : 'default'">{{ btn.type }}</a-tag>
                      </div>
                      <div class="item-actions">
                        <a-button type="text" size="small" danger @click.stop="removeFormButton(index)">
                          <IconifyIcon icon="lucide:trash-2" />
                        </a-button>
                      </div>
                    </div>
                  </template>
                </VueDraggable>
                <a-empty v-if="!currentConfig.formButtons?.length" description="暂无按钮" />
              </div>
            </a-tab-pane>
          </a-tabs>

          <!-- 添加模块弹窗 -->
          <a-modal
            v-model:open="showAddModuleModal"
            title="添加模块"
            @ok="confirmAddModule"
          >
            <a-form layout="vertical">
              <a-form-item label="模块名称" required>
                <a-input v-model:value="newModuleForm.name" placeholder="请输入模块名称" />
              </a-form-item>
              <a-form-item label="模块ID">
                <a-input v-model:value="newModuleForm.id" placeholder="自动生成或手动输入" />
              </a-form-item>
            </a-form>
          </a-modal>
        </div>

        <!-- 右侧属性面板 -->
        <div class="property-panel">
          <div class="panel-header">
            <span class="panel-title">属性配置</span>
          </div>

          <!-- 空状态提示 -->
          <div v-if="!selectedMasterField && !selectedDetailColumn && !selectedFormButton && !activeModuleId" class="empty-tip">
            <IconifyIcon icon="lucide:mouse-pointer-click" class="empty-icon" />
            <p>请选择一个配置项</p>
          </div>

          <!-- 模块属性 -->
          <div v-else-if="activeModuleId && !selectedMasterField && !selectedFormButton" class="property-content">
            <div class="property-form">
              <a-form layout="vertical" size="small">
                <a-collapse :bordered="false" :default-active-key="['module-basic']">
                  <a-collapse-panel key="module-basic" header="模块配置">
                    <a-form-item label="模块名称">
                      <a-input v-model:value="activeModule.name" placeholder="请输入模块名称" />
                    </a-form-item>
                    <a-form-item label="模块ID">
                      <a-input v-model:value="activeModule.id" disabled />
                    </a-form-item>
                    <a-form-item label="是否固定">
                      <a-switch v-model:checked="activeModule.fixed" :disabled="activeModule.isSpacer" />
                      <span style="margin-left: 8px; color: #999; font-size: 12px">固定模块不可删除</span>
                    </a-form-item>
                    <a-form-item v-if="activeModule.isSpacer" label="占位模式">
                      <a-switch v-model:checked="activeModule.hidden" checked-children="不占位" un-checked-children="占位" />
                      <div style="color: #999; font-size: 12px; margin-top: 4px">
                        占位：前端不可见但占用空间；不占位：完全隐藏
                      </div>
                    </a-form-item>
                    <a-form-item label="默认折叠">
                      <a-switch v-model:checked="activeModule.collapsed" :disabled="activeModule.isSpacer" />
                    </a-form-item>
                  </a-collapse-panel>
                  <a-collapse-panel v-if="!activeModule.isSpacer" key="module-fields" header="字段操作">
                    <div class="field-stats-row">
                      <span class="stats-label">字段数量</span>
                      <span class="stats-value">{{ activeModule.fields?.length || 0 }}</span>
                    </div>
                    <div class="field-width-actions">
                      <span class="action-label">统一宽度</span>
                      <a-button-group size="small">
                        <a-button @click="setAllFieldsWidth(25)">25%</a-button>
                        <a-button @click="setAllFieldsWidth(33)">33%</a-button>
                        <a-button @click="setAllFieldsWidth(50)">50%</a-button>
                        <a-button @click="setAllFieldsWidth(100)">100%</a-button>
                      </a-button-group>
                    </div>
                    <a-button size="small" danger block style="margin-top: 12px" @click="clearModuleFields">清空模块字段</a-button>
                  </a-collapse-panel>
                </a-collapse>
              </a-form>
            </div>
          </div>

          <!-- 属性内容区域 -->
          <div v-else class="property-content">
            <!-- 主表字段属性 -->
            <div v-if="selectedMasterField" class="property-form">
            <a-form layout="vertical" size="small">
              <a-collapse :bordered="false" :default-active-key="['basic', 'validate', 'data']">
                <a-collapse-panel key="basic" header="基础配置">
                  <a-form-item label="字段名（数据库）">
                    <div class="field-name-input">
                      <a-auto-complete
                        v-model:value="selectedMasterField.field"
                        :options="dbFieldOptions"
                        placeholder="输入或选择数据库字段"
                        style="flex: 1"
                        @focus="loadDbFields"
                      />
                      <a-button size="small" @click="loadDbFields" :loading="loadingDbFields" title="刷新字段列表">
                        <IconifyIcon icon="lucide:refresh-cw" />
                      </a-button>
                    </div>
                    <div class="field-status">
                      <a-tag v-if="isFieldExistsInDb" size="small" color="success">✓ 数据库已存在</a-tag>
                      <a-tag v-else-if="selectedMasterField.field" size="small" color="warning">⚠ 待创建字段</a-tag>
                    </div>
                  </a-form-item>
                  <a-form-item label="组件类型">
                    <a-select v-model:value="selectedMasterField.type" :options="fieldTypeOptions" show-search :filter-option="pinyinFilterOption" style="width: 100%" />
                  </a-form-item>
                  <a-form-item label="标签">
                    <a-input v-model:value="selectedMasterField.label" />
                  </a-form-item>
                  <a-form-item label="占位符">
                    <a-input v-model:value="selectedMasterField.placeholder" />
                  </a-form-item>
                  <a-form-item label="栅格宽度">
                    <a-slider v-model:value="selectedMasterField.span" :min="1" :max="24" :marks="{6: '6', 8: '8', 12: '12', 24: '24'}" />
                  </a-form-item>
                  <a-form-item label="默认值类型">
                    <a-radio-group v-model:value="selectedMasterField.defaultValueType" size="small" class="inline-radio-group">
                      <a-radio value="fixed">固定值</a-radio>
                      <a-radio value="dynamic">动态值</a-radio>
                      <a-radio value="expression">表达式</a-radio>
                    </a-radio-group>
                  </a-form-item>
                  <a-form-item v-if="selectedMasterField.defaultValueType === 'fixed'" label="固定值">
                    <a-select
                      v-if="selectedMasterField.dataSource === 'dict' && selectedMasterField.dictType"
                      v-model:value="selectedMasterField.defaultValue"
                      :options="getDictOptions(selectedMasterField.dictType)"
                      placeholder="选择默认值"
                      allow-clear
                      show-search
                      :filter-option="(input: string, option: any) => (option?.label || '').toLowerCase().includes(input.toLowerCase())"
                      size="small"
                    />
                    <a-input v-else v-model:value="selectedMasterField.defaultValue" placeholder="输入固定默认值" />
                  </a-form-item>
                  <a-form-item v-else-if="selectedMasterField.defaultValueType === 'dynamic'" label="动态来源">
                    <a-select v-model:value="selectedMasterField.defaultValue" placeholder="选择动态值来源" size="small">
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
                      <a-select-option value="{uuid}">
                        <div class="dynamic-option"><IconifyIcon icon="lucide:key" /><span>UUID</span></div>
                      </a-select-option>
                    </a-select>
                    <div class="dynamic-hint">
                      <span class="hint-icon">💡</span>
                      <span class="hint-text">动态值会在表单加载时自动填充</span>
                    </div>
                  </a-form-item>
                  <template v-else-if="selectedMasterField.defaultValueType === 'expression'">
                    <a-form-item label="表达式">
                      <a-textarea v-model:value="selectedMasterField.defaultValue" :rows="3" placeholder="输入JavaScript表达式，使用 {fieldName} 引用其他字段" />
                    </a-form-item>

                    <!-- 可用字段 -->
                    <div v-if="currentConfig.master?.fields?.length" class="field-refs">
                      <div class="section-label">可用字段：</div>
                      <div class="field-tags">
                        <a-tag
                          v-for="f in currentConfig.master?.fields || []"
                          :key="f.field"
                          color="blue"
                          class="field-tag"
                          @click="selectedMasterField.defaultValue = (selectedMasterField.defaultValue || '') + `{${f.field}}`"
                        >
                          {{ f.label || f.field }}
                        </a-tag>
                      </div>
                    </div>

                    <!-- 表达式示例 -->
                    <div class="expression-examples">
                      <div class="section-label">表达式示例：</div>
                      <div class="example-list">
                        <div class="example-item" @click="selectedMasterField.defaultValue = '{today}'">
                          <span class="example-label">当前日期</span>
                          <code class="example-code">{today}</code>
                        </div>
                        <div class="example-item" @click="selectedMasterField.defaultValue = '{now}'">
                          <span class="example-label">当前时间</span>
                          <code class="example-code">{now}</code>
                        </div>
                        <div class="example-item" @click="selectedMasterField.defaultValue = '{uuid}'">
                          <span class="example-label">随机UUID</span>
                          <code class="example-code">{uuid}</code>
                        </div>
                        <div class="example-item" @click="selectedMasterField.defaultValue = '{price} * {quantity}'">
                          <span class="example-label">字段计算</span>
                          <code class="example-code">{price} * {quantity}</code>
                        </div>
                      </div>
                    </div>
                  </template>
                </a-collapse-panel>
                <a-collapse-panel key="validate" header="状态与校验">
                  <!-- 状态开关组 -->
                  <div class="validate-section">
                    <div class="section-title">
                      <IconifyIcon icon="lucide:toggle-left" style="margin-right: 6px" />
                      字段状态
                    </div>
                    <a-row :gutter="[8, 8]">
                      <a-col :span="12">
                        <div class="status-switch-item">
                          <span class="switch-label">必填</span>
                          <a-switch v-model:checked="selectedMasterField.required" size="small" />
                        </div>
                      </a-col>
                      <a-col :span="12">
                        <div class="status-switch-item">
                          <span class="switch-label">只读</span>
                          <a-switch v-model:checked="selectedMasterField.readonly" size="small" />
                        </div>
                      </a-col>
                      <a-col :span="12">
                        <div class="status-switch-item">
                          <span class="switch-label">禁用</span>
                          <a-switch v-model:checked="selectedMasterField.disabled" size="small" />
                        </div>
                      </a-col>
                      <a-col :span="12">
                        <div class="status-switch-item">
                          <span class="switch-label">隐藏</span>
                          <a-switch v-model:checked="selectedMasterField.hidden" size="small" />
                        </div>
                      </a-col>
                    </a-row>
                  </div>

                  <!-- 校验规则组 -->
                  <div class="validate-section">
                    <div class="section-title">
                      <IconifyIcon icon="lucide:shield-check" style="margin-right: 6px" />
                      校验规则
                    </div>

                    <!-- 文本类型校验 -->
                    <template v-if="['input', 'textarea'].includes(selectedMasterField.type)">
                      <a-row :gutter="8">
                        <a-col :span="12">
                          <a-form-item label="最小长度">
                            <a-input-number v-model:value="selectedMasterField.minLength" :min="0" :max="500" placeholder="0" style="width: 100%" />
                          </a-form-item>
                        </a-col>
                        <a-col :span="12">
                          <a-form-item label="最大长度">
                            <a-input-number v-model:value="selectedMasterField.maxLength" :min="1" :max="5000" placeholder="无限制" style="width: 100%" />
                          </a-form-item>
                        </a-col>
                      </a-row>
                      <a-form-item label="内置校验">
                        <a-select v-model:value="selectedMasterField.pattern" placeholder="选择校验规则" allow-clear>
                          <a-select-option value="phone">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:phone" />
                              <span>手机号</span>
                            </div>
                          </a-select-option>
                          <a-select-option value="email">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:mail" />
                              <span>邮箱</span>
                            </div>
                          </a-select-option>
                          <a-select-option value="idcard">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:credit-card" />
                              <span>身份证</span>
                            </div>
                          </a-select-option>
                          <a-select-option value="url">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:link" />
                              <span>网址</span>
                            </div>
                          </a-select-option>
                          <a-select-option value="number">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:hash" />
                              <span>纯数字</span>
                            </div>
                          </a-select-option>
                          <a-select-option value="letter">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:case-sensitive" />
                              <span>纯字母</span>
                            </div>
                          </a-select-option>
                          <a-select-option value="letterNumber">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:text" />
                              <span>字母+数字</span>
                            </div>
                          </a-select-option>
                          <a-select-option value="custom">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:regex" />
                              <span>自定义正则</span>
                            </div>
                          </a-select-option>
                        </a-select>
                      </a-form-item>
                      <a-form-item v-if="selectedMasterField.pattern === 'custom'" label="正则表达式">
                        <a-input v-model:value="selectedMasterField.customPattern" placeholder="如: ^[A-Z]{2}\d{6}$" />
                      </a-form-item>
                    </template>

                    <!-- 数字类型校验 -->
                    <template v-if="selectedMasterField.type === 'number'">
                      <a-row :gutter="8">
                        <a-col :span="12">
                          <a-form-item label="最小值">
                            <a-input-number v-model:value="selectedMasterField.min" placeholder="无限制" style="width: 100%" />
                          </a-form-item>
                        </a-col>
                        <a-col :span="12">
                          <a-form-item label="最大值">
                            <a-input-number v-model:value="selectedMasterField.max" placeholder="无限制" style="width: 100%" />
                          </a-form-item>
                        </a-col>
                      </a-row>
                      <a-form-item label="数值类型">
                        <a-radio-group v-model:value="selectedMasterField.numberType" button-style="solid" size="small">
                          <a-radio-button value="integer">整数</a-radio-button>
                          <a-radio-button value="decimal">小数</a-radio-button>
                          <a-radio-button value="positive">正数</a-radio-button>
                          <a-radio-button value="negative">负数</a-radio-button>
                        </a-radio-group>
                      </a-form-item>
                    </template>

                    <!-- 日期类型校验 -->
                    <template v-if="['date', 'dateRange', 'datetime'].includes(selectedMasterField.type)">
                      <a-row :gutter="8">
                        <a-col :span="12">
                          <a-form-item label="最早日期">
                            <a-select v-model:value="selectedMasterField.minDateType" placeholder="选择限制" allow-clear>
                              <a-select-option value="today">今天</a-select-option>
                              <a-select-option value="tomorrow">明天</a-select-option>
                              <a-select-option value="thisWeek">本周</a-select-option>
                              <a-select-option value="thisMonth">本月</a-select-option>
                              <a-select-option value="fixed">固定日期</a-select-option>
                            </a-select>
                          </a-form-item>
                        </a-col>
                        <a-col :span="12">
                          <a-form-item label="最晚日期">
                            <a-select v-model:value="selectedMasterField.maxDateType" placeholder="选择限制" allow-clear>
                              <a-select-option value="today">今天</a-select-option>
                              <a-select-option value="tomorrow">明天</a-select-option>
                              <a-select-option value="thisWeek">本周末</a-select-option>
                              <a-select-option value="thisMonth">本月末</a-select-option>
                              <a-select-option value="fixed">固定日期</a-select-option>
                            </a-select>
                          </a-form-item>
                        </a-col>
                      </a-row>
                    </template>

                    <!-- 通用错误提示 -->
                    <a-form-item label="校验失败提示">
                      <a-input v-model:value="selectedMasterField.validateMessage" placeholder="请输入正确的格式" />
                    </a-form-item>
                  </div>
                </a-collapse-panel>
                <a-collapse-panel key="data" header="数据配置">
                  <!-- 选择类组件的数据来源 -->
                  <template v-if="['select', 'multiSelect', 'radio', 'checkbox'].includes(selectedMasterField.type)">
                    <a-form-item label="数据来源">
                      <a-radio-group v-model:value="selectedMasterField.dataSource" button-style="solid" size="small">
                        <a-radio-button value="static">静态</a-radio-button>
                        <a-radio-button value="dict">字典</a-radio-button>
                        <a-radio-button value="business">业务数据</a-radio-button>
                        <a-radio-button value="api">接口</a-radio-button>
                      </a-radio-group>
                    </a-form-item>
                    <a-form-item v-if="selectedMasterField.dataSource === 'dict'" label="字典类型">
                      <a-select
                        v-model:value="selectedMasterField.dictType"
                        placeholder="搜索或选择字典编码"
                        show-search
                        :options="dictTypeList"
                        :filter-option="dictTypeFilterOption"
                        allow-clear
                        @focus="loadDictTypeList"
                      />
                    </a-form-item>
                    <a-form-item v-if="selectedMasterField.dataSource === 'business'" label="业务数据">
                      <a-select
                        v-model:value="selectedMasterField.businessKey"
                        placeholder="搜索或选择业务数据"
                        show-search
                        :options="businessDsOptions"
                        :filter-option="businessDsFilterOption"
                        allow-clear
                        @change="(val: string) => onBusinessKeyChange(selectedMasterField, val)"
                      />
                    </a-form-item>
                    <a-form-item v-if="selectedMasterField.dataSource === 'api'" label="接口地址">
                      <a-input v-model:value="selectedMasterField.apiUrl" placeholder="/api/xxx/list" />
                    </a-form-item>
                    <a-form-item v-if="selectedMasterField.dataSource === 'static'" label="静态选项">
                      <a-textarea v-model:value="selectedMasterField.staticOptions" :rows="3" placeholder="每行一个选项，格式: 值|标签&#10;如: 1|男&#10;2|女" />
                    </a-form-item>
                  </template>
                  <!-- 日期类组件 -->
                  <template v-else-if="['date', 'dateRange', 'datetime'].includes(selectedMasterField.type)">
                    <a-form-item label="日期格式">
                      <a-select v-model:value="selectedMasterField.format" placeholder="选择格式">
                        <a-select-option value="YYYY-MM-DD">YYYY-MM-DD</a-select-option>
                        <a-select-option value="YYYY-MM-DD HH:mm:ss">YYYY-MM-DD HH:mm:ss</a-select-option>
                        <a-select-option value="YYYY/MM/DD">YYYY/MM/DD</a-select-option>
                        <a-select-option value="YYYY年MM月DD日">YYYY年MM月DD日</a-select-option>
                      </a-select>
                    </a-form-item>
                    <a-form-item label="显示时间">
                      <a-switch v-model:checked="selectedMasterField.showTime" size="small" />
                    </a-form-item>
                  </template>
                  <!-- 上传类组件 -->
                  <template v-else-if="selectedMasterField.type === 'upload' || selectedMasterField.type === 'uploadImage'">
                    <a-form-item label="最大文件数">
                      <a-input-number v-model:value="selectedMasterField.maxCount" :min="1" :max="10" style="width: 100%" />
                    </a-form-item>
                    <a-form-item label="文件大小限制(MB)">
                      <a-input-number v-model:value="selectedMasterField.maxSize" :min="1" :max="100" style="width: 100%" />
                    </a-form-item>
                    <a-form-item label="允许的文件类型">
                      <a-input v-model:value="selectedMasterField.acceptTypes" placeholder="如: .jpg,.png,.pdf" />
                    </a-form-item>
                  </template>
                  <!-- 数字类组件 -->
                  <template v-else-if="selectedMasterField.type === 'number'">
                    <a-form-item label="步进值">
                      <a-input-number v-model:value="selectedMasterField.step" :min="0.01" style="width: 100%" />
                    </a-form-item>
                    <a-form-item label="数值前缀">
                      <a-input v-model:value="selectedMasterField.prefix" placeholder="如: ¥" />
                    </a-form-item>
                    <a-form-item label="数值后缀">
                      <a-input v-model:value="selectedMasterField.suffix" placeholder="如: 元、%、kg" />
                    </a-form-item>
                  </template>
                  <!-- 用户选择/部门选择组件 -->
                  <template v-else-if="['user', 'dept'].includes(selectedMasterField.type)">
                    <a-form-item label="显示样式">
                      <a-select v-model:value="selectedMasterField.displayStyle" placeholder="选择显示样式">
                        <a-select-option value="treeSelect">
                          <div class="display-style-option">
                            <IconifyIcon icon="lucide:folder-tree" />
                            <span>树形下拉</span>
                          </div>
                        </a-select-option>
                        <a-select-option value="cascader">
                          <div class="display-style-option">
                            <IconifyIcon icon="lucide:git-branch" />
                            <span>级联选择</span>
                          </div>
                        </a-select-option>
                        <a-select-option value="select">
                          <div class="display-style-option">
                            <IconifyIcon icon="lucide:list" />
                            <span>下拉选择</span>
                          </div>
                        </a-select-option>
                      </a-select>
                      <div class="form-item-tip">
                        树形下拉：树状结构展开选择；级联选择：多级联动；下拉选择：扁平列表
                      </div>
                    </a-form-item>
                    <a-form-item label="是否多选">
                      <a-switch v-model:checked="selectedMasterField.multiple" size="small" />
                    </a-form-item>
                    <a-form-item v-if="selectedMasterField.type === 'user'" label="用户范围">
                      <a-select v-model:value="selectedMasterField.userScope" placeholder="选择用户范围">
                        <a-select-option value="all">全部用户</a-select-option>
                        <a-select-option value="dept">本部门用户</a-select-option>
                        <a-select-option value="deptAndSub">本部门及下级用户</a-select-option>
                      </a-select>
                    </a-form-item>
                    <a-form-item v-if="selectedMasterField.type === 'dept'" label="部门范围">
                      <a-select v-model:value="selectedMasterField.deptScope" placeholder="选择部门范围">
                        <a-select-option value="all">全部部门</a-select-option>
                        <a-select-option value="current">本部门及下级</a-select-option>
                        <a-select-option value="custom">指定部门</a-select-option>
                      </a-select>
                    </a-form-item>
                  </template>
                  <!-- 其他类型提示 -->
                  <template v-else>
                    <div class="empty-data-tip">
                      <IconifyIcon icon="lucide:info" style="margin-right: 6px" />
                      当前字段类型（{{ selectedMasterField.type }}）无需特殊数据配置
                    </div>
                  </template>
                </a-collapse-panel>
                <a-collapse-panel key="linkage" header="字段联动">
                  <a-form-item label="联动目标">
                    <a-input v-model:value="selectedMasterField.linkTarget" placeholder="目标字段名，如: deptName" />
                    <div class="form-item-tip">选择本字段后，自动填充目标字段</div>
                  </a-form-item>
                  <a-form-item v-if="selectedMasterField.linkTarget" label="联动属性">
                    <a-input v-model:value="selectedMasterField.linkProperty" placeholder="从选项数据中取的属性" />
                    <div class="form-item-tip">将选中项的此属性值赋给目标字段</div>
                  </a-form-item>
                  <a-form-item v-if="selectedMasterField.linkTarget" label="联动URL">
                    <a-input v-model:value="selectedMasterField.linkUrl" placeholder="/api/xxx?id={value}" />
                    <div class="form-item-tip">可选，若需额外查询填写接口地址</div>
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="formula" header="公式计算">
                  <div class="formula-field">
                    <div class="formula-enable-card">
                      <div class="enable-left">
                        <IconifyIcon icon="lucide:calculator" class="enable-icon" />
                        <div class="enable-info">
                          <span class="enable-title">启用公式计算</span>
                          <span class="enable-desc">开启后该字段值将由公式自动计算</span>
                        </div>
                      </div>
                      <a-switch v-model:checked="selectedMasterField.formulaEnabled" />
                    </div>

                    <template v-if="selectedMasterField.formulaEnabled">
                      <!-- 公式编辑器 -->
                      <div class="formula-editor-section">
                        <div class="editor-header">
                          <span class="editor-title">
                            <IconifyIcon icon="lucide:code-2" style="margin-right: 6px" />
                            公式表达式
                          </span>
                          <a-button size="small" type="link" @click="selectedMasterField.formula = ''">
                            <IconifyIcon icon="lucide:trash-2" /> 清空
                          </a-button>
                        </div>
                        <a-textarea
                          v-model:value="selectedMasterField.formula"
                          :rows="3"
                          placeholder="使用 {字段名} 引用字段&#10;示例: {price} * {quantity} * (1 - {discount}/100)"
                          class="formula-textarea"
                        />
                      </div>

                      <!-- 运算符工具栏 -->
                      <div class="operator-toolbar">
                        <div class="toolbar-group">
                          <span class="group-label">算术</span>
                          <a-button-group size="small">
                            <a-button @click="selectedMasterField.formula = (selectedMasterField.formula || '') + ' + '">+</a-button>
                            <a-button @click="selectedMasterField.formula = (selectedMasterField.formula || '') + ' - '">−</a-button>
                            <a-button @click="selectedMasterField.formula = (selectedMasterField.formula || '') + ' * '">×</a-button>
                            <a-button @click="selectedMasterField.formula = (selectedMasterField.formula || '') + ' / '">÷</a-button>
                            <a-button @click="selectedMasterField.formula = (selectedMasterField.formula || '') + ' % '">%</a-button>
                          </a-button-group>
                        </div>
                        <div class="toolbar-group">
                          <span class="group-label">比较</span>
                          <a-button-group size="small">
                            <a-button @click="selectedMasterField.formula = (selectedMasterField.formula || '') + ' > '">＞</a-button>
                            <a-button @click="selectedMasterField.formula = (selectedMasterField.formula || '') + ' < '">＜</a-button>
                            <a-button @click="selectedMasterField.formula = (selectedMasterField.formula || '') + ' >= '">≥</a-button>
                            <a-button @click="selectedMasterField.formula = (selectedMasterField.formula || '') + ' <= '">≤</a-button>
                            <a-button @click="selectedMasterField.formula = (selectedMasterField.formula || '') + ' == '">＝</a-button>
                          </a-button-group>
                        </div>
                        <div class="toolbar-group">
                          <span class="group-label">逻辑</span>
                          <a-button-group size="small">
                            <a-button @click="selectedMasterField.formula = (selectedMasterField.formula || '') + ' && '">AND</a-button>
                            <a-button @click="selectedMasterField.formula = (selectedMasterField.formula || '') + ' || '">OR</a-button>
                            <a-button @click="selectedMasterField.formula = (selectedMasterField.formula || '') + '('">(</a-button>
                            <a-button @click="selectedMasterField.formula = (selectedMasterField.formula || '') + ')'">)</a-button>
                          </a-button-group>
                        </div>
                      </div>

                      <!-- 可用字段面板 -->
                      <div class="field-panel">
                        <div class="panel-header">
                          <IconifyIcon icon="lucide:database" class="panel-icon" />
                          <span>可用字段</span>
                          <span class="panel-hint">点击插入</span>
                        </div>
                        <div class="field-tags">
                          <a-tag
                            v-for="f in masterFields"
                            :key="f.field"
                            :color="['number', 'money', 'percent'].includes(f.type) ? 'blue' : 'default'"
                            class="field-tag"
                            @click="selectedMasterField.formula = (selectedMasterField.formula || '') + `{${f.field}}`"
                          >
                            <IconifyIcon :icon="getFieldIcon(f.type)" style="margin-right: 4px" />
                            {{ f.label || f.field }}
                          </a-tag>
                          <a-empty v-if="!masterFields.length" :image="null" description="暂无可用字段" style="padding: 12px 0" />
                        </div>
                      </div>

                      <!-- 内置函数 -->
                      <a-collapse :bordered="false" class="formula-collapse" :default-active-key="[]">
                        <a-collapse-panel key="functions">
                          <template #header>
                            <div class="collapse-header">
                              <IconifyIcon icon="lucide:function-square" />
                              <span>内置函数</span>
                              <a-tag color="blue" size="small">12个</a-tag>
                            </div>
                          </template>
                          <div class="function-grid">
                            <div class="fn-item" @click="selectedMasterField.formula = (selectedMasterField.formula || '') + 'SUM()'">
                              <span class="fn-name">SUM()</span>
                              <span class="fn-desc">求和</span>
                            </div>
                            <div class="fn-item" @click="selectedMasterField.formula = (selectedMasterField.formula || '') + 'AVG()'">
                              <span class="fn-name">AVG()</span>
                              <span class="fn-desc">平均值</span>
                            </div>
                            <div class="fn-item" @click="selectedMasterField.formula = (selectedMasterField.formula || '') + 'MAX()'">
                              <span class="fn-name">MAX()</span>
                              <span class="fn-desc">最大值</span>
                            </div>
                            <div class="fn-item" @click="selectedMasterField.formula = (selectedMasterField.formula || '') + 'MIN()'">
                              <span class="fn-name">MIN()</span>
                              <span class="fn-desc">最小值</span>
                            </div>
                            <div class="fn-item" @click="selectedMasterField.formula = (selectedMasterField.formula || '') + 'COUNT()'">
                              <span class="fn-name">COUNT()</span>
                              <span class="fn-desc">计数</span>
                            </div>
                            <div class="fn-item" @click="selectedMasterField.formula = (selectedMasterField.formula || '') + 'ROUND(, 2)'">
                              <span class="fn-name">ROUND()</span>
                              <span class="fn-desc">四舍五入</span>
                            </div>
                            <div class="fn-item" @click="selectedMasterField.formula = (selectedMasterField.formula || '') + 'FLOOR()'">
                              <span class="fn-name">FLOOR()</span>
                              <span class="fn-desc">向下取整</span>
                            </div>
                            <div class="fn-item" @click="selectedMasterField.formula = (selectedMasterField.formula || '') + 'CEIL()'">
                              <span class="fn-name">CEIL()</span>
                              <span class="fn-desc">向上取整</span>
                            </div>
                            <div class="fn-item" @click="selectedMasterField.formula = (selectedMasterField.formula || '') + 'ABS()'">
                              <span class="fn-name">ABS()</span>
                              <span class="fn-desc">绝对值</span>
                            </div>
                            <div class="fn-item" @click="selectedMasterField.formula = (selectedMasterField.formula || '') + 'IF(, , )'">
                              <span class="fn-name">IF()</span>
                              <span class="fn-desc">条件判断</span>
                            </div>
                            <div class="fn-item" @click="selectedMasterField.formula = (selectedMasterField.formula || '') + 'CONCAT(, )'">
                              <span class="fn-name">CONCAT()</span>
                              <span class="fn-desc">字符串连接</span>
                            </div>
                            <div class="fn-item" @click="selectedMasterField.formula = (selectedMasterField.formula || '') + 'NOW()'">
                              <span class="fn-name">NOW()</span>
                              <span class="fn-desc">当前时间</span>
                            </div>
                          </div>
                        </a-collapse-panel>
                      </a-collapse>

                      <!-- 公式示例 -->
                      <a-collapse :bordered="false" class="formula-collapse" :default-active-key="[]">
                        <a-collapse-panel key="examples">
                          <template #header>
                            <div class="collapse-header">
                              <IconifyIcon icon="lucide:lightbulb" />
                              <span>常用公式模板</span>
                            </div>
                          </template>
                          <div class="template-list">
                            <div class="template-item" @click="selectedMasterField.formula = '{price} * {quantity}'">
                              <div class="tpl-header">
                                <IconifyIcon icon="lucide:calculator" />
                                <span>金额计算</span>
                              </div>
                              <code class="tpl-code">{price} * {quantity}</code>
                            </div>
                            <div class="template-item" @click="selectedMasterField.formula = '{amount} * (1 + {taxRate} / 100)'">
                              <div class="tpl-header">
                                <IconifyIcon icon="lucide:receipt" />
                                <span>含税金额</span>
                              </div>
                              <code class="tpl-code">{amount} * (1 + {taxRate} / 100)</code>
                            </div>
                            <div class="template-item" @click="selectedMasterField.formula = '{price} * (1 - {discount} / 100)'">
                              <div class="tpl-header">
                                <IconifyIcon icon="lucide:percent" />
                                <span>折扣价</span>
                              </div>
                              <code class="tpl-code">{price} * (1 - {discount} / 100)</code>
                            </div>
                            <div class="template-item" @click="selectedMasterField.formula = 'IF({quantity} > 100, {price} * 0.9, {price})'">
                              <div class="tpl-header">
                                <IconifyIcon icon="lucide:git-branch" />
                                <span>条件定价</span>
                              </div>
                              <code class="tpl-code">IF({quantity} > 100, {price} * 0.9, {price})</code>
                            </div>
                            <div class="template-item" @click="selectedMasterField.formula = 'SUM(detail.amount)'">
                              <div class="tpl-header">
                                <IconifyIcon icon="lucide:sigma" />
                                <span>从表汇总</span>
                              </div>
                              <code class="tpl-code">SUM(detail.amount)</code>
                            </div>
                          </div>
                        </a-collapse-panel>
                      </a-collapse>

                      <!-- 高级设置 -->
                      <div class="formula-advanced">
                        <div class="advanced-title">
                          <IconifyIcon icon="lucide:settings" style="margin-right: 6px" />
                          高级设置
                        </div>
                        <a-row :gutter="12">
                          <a-col :span="12">
                            <a-form-item label="小数位数">
                              <a-input-number v-model:value="selectedMasterField.formulaPrecision" :min="0" :max="10" style="width: 100%" placeholder="默认2位" />
                            </a-form-item>
                          </a-col>
                          <a-col :span="12">
                            <a-form-item label="空值处理">
                              <a-select v-model:value="selectedMasterField.formulaNullHandler" placeholder="选择处理方式">
                                <a-select-option value="zero">视为0</a-select-option>
                                <a-select-option value="skip">跳过计算</a-select-option>
                                <a-select-option value="error">抛出错误</a-select-option>
                              </a-select>
                            </a-form-item>
                          </a-col>
                        </a-row>
                        <a-form-item label="触发时机">
                          <a-checkbox-group v-model:value="selectedMasterField.formulaTrigger" class="trigger-checkboxes">
                            <a-checkbox value="change">
                              <span class="checkbox-content">
                                <IconifyIcon icon="lucide:edit-3" />
                                字段变更时
                              </span>
                            </a-checkbox>
                            <a-checkbox value="blur">
                              <span class="checkbox-content">
                                <IconifyIcon icon="lucide:log-out" />
                                字段失焦时
                              </span>
                            </a-checkbox>
                            <a-checkbox value="submit">
                              <span class="checkbox-content">
                                <IconifyIcon icon="lucide:save" />
                                表单提交时
                              </span>
                            </a-checkbox>
                          </a-checkbox-group>
                        </a-form-item>
                      </div>
                    </template>
                  </div>
                </a-collapse-panel>
                <a-collapse-panel key="permission" header="权限控制">
                  <div class="permission-panel">
                    <!-- 权限启用卡片 -->
                    <div class="permission-enable-card">
                      <div class="enable-left">
                        <IconifyIcon icon="lucide:shield" class="enable-icon" />
                        <div class="enable-info">
                          <span class="enable-title">启用权限控制</span>
                          <span class="enable-desc">根据角色/权限控制字段的可见性和编辑性</span>
                        </div>
                      </div>
                      <a-switch v-model:checked="selectedMasterField.permissionEnabled" />
                    </div>

                    <template v-if="selectedMasterField.permissionEnabled">
                      <!-- 可见权限 -->
                      <div class="permission-section">
                        <div class="section-header">
                          <IconifyIcon icon="lucide:eye" />
                          <span>可见权限</span>
                          <a-tag size="small" color="blue">谁能看</a-tag>
                        </div>
                        <a-form-item label="权限模式">
                          <a-radio-group v-model:value="selectedMasterField.viewPermissionMode" size="small">
                            <a-radio-button value="all">所有人</a-radio-button>
                            <a-radio-button value="roles">指定角色</a-radio-button>
                            <a-radio-button value="permissions">指定权限</a-radio-button>
                          </a-radio-group>
                        </a-form-item>
                        <a-form-item v-if="selectedMasterField.viewPermissionMode === 'roles'" label="允许角色">
                          <a-select
                            v-model:value="selectedMasterField.viewRoles"
                            mode="multiple"
                            placeholder="选择可查看的角色"
                            style="width: 100%"
                          >
                            <a-select-option value="admin">管理员</a-select-option>
                            <a-select-option value="manager">部门经理</a-select-option>
                            <a-select-option value="finance">财务人员</a-select-option>
                            <a-select-option value="hr">人事专员</a-select-option>
                            <a-select-option value="user">普通用户</a-select-option>
                          </a-select>
                        </a-form-item>
                        <a-form-item v-if="selectedMasterField.viewPermissionMode === 'permissions'" label="所需权限">
                          <a-input v-model:value="selectedMasterField.viewPermissions" placeholder="权限标识，如: order:price:view" />
                        </a-form-item>
                      </div>

                      <!-- 编辑权限 -->
                      <div class="permission-section">
                        <div class="section-header">
                          <IconifyIcon icon="lucide:edit" />
                          <span>编辑权限</span>
                          <a-tag size="small" color="orange">谁能改</a-tag>
                        </div>
                        <a-form-item label="权限模式">
                          <a-radio-group v-model:value="selectedMasterField.editPermissionMode" size="small">
                            <a-radio-button value="all">所有人</a-radio-button>
                            <a-radio-button value="roles">指定角色</a-radio-button>
                            <a-radio-button value="permissions">指定权限</a-radio-button>
                            <a-radio-button value="none">禁止编辑</a-radio-button>
                          </a-radio-group>
                        </a-form-item>
                        <a-form-item v-if="selectedMasterField.editPermissionMode === 'roles'" label="允许角色">
                          <a-select
                            v-model:value="selectedMasterField.editRoles"
                            mode="multiple"
                            placeholder="选择可编辑的角色"
                            style="width: 100%"
                          >
                            <a-select-option value="admin">管理员</a-select-option>
                            <a-select-option value="manager">部门经理</a-select-option>
                            <a-select-option value="finance">财务人员</a-select-option>
                            <a-select-option value="hr">人事专员</a-select-option>
                          </a-select>
                        </a-form-item>
                        <a-form-item v-if="selectedMasterField.editPermissionMode === 'permissions'" label="所需权限">
                          <a-input v-model:value="selectedMasterField.editPermissions" placeholder="权限标识，如: order:price:edit" />
                        </a-form-item>
                      </div>

                      <!-- 状态联动权限 -->
                      <div class="permission-section">
                        <div class="section-header">
                          <IconifyIcon icon="lucide:workflow" />
                          <span>状态联动</span>
                          <a-tag size="small" color="purple">按状态控制</a-tag>
                        </div>
                        <a-form-item label="启用状态控制">
                          <a-switch v-model:checked="selectedMasterField.statusPermissionEnabled" />
                        </a-form-item>
                        <template v-if="selectedMasterField.statusPermissionEnabled">
                          <a-form-item label="可编辑状态">
                            <a-select
                              v-model:value="selectedMasterField.editableStatus"
                              mode="multiple"
                              placeholder="选择可编辑的单据状态"
                              style="width: 100%"
                            >
                              <a-select-option value="draft">草稿</a-select-option>
                              <a-select-option value="pending">待审核</a-select-option>
                              <a-select-option value="rejected">已驳回</a-select-option>
                            </a-select>
                          </a-form-item>
                          <a-form-item label="只读状态">
                            <a-select
                              v-model:value="selectedMasterField.readonlyStatus"
                              mode="multiple"
                              placeholder="选择只读的单据状态"
                              style="width: 100%"
                            >
                              <a-select-option value="approved">已审核</a-select-option>
                              <a-select-option value="completed">已完成</a-select-option>
                              <a-select-option value="cancelled">已取消</a-select-option>
                            </a-select>
                          </a-form-item>
                        </template>
                      </div>
                    </template>
                  </div>
                </a-collapse-panel>
                <a-collapse-panel key="style" header="样式设置">
                  <a-form-item label="标题提示">
                    <a-input v-model:value="selectedMasterField.headerTooltip" placeholder="鼠标悬停显示的提示" />
                    <div class="form-item-tip">设置后标签旁显示 <IconifyIcon icon="lucide:help-circle" style="vertical-align: middle" /> 图标</div>
                  </a-form-item>
                  <a-divider style="margin: 8px 0">对齐方式</a-divider>
                  <a-row :gutter="8">
                    <a-col :span="12">
                      <a-form-item label="表头对齐">
                        <a-radio-group v-model:value="selectedMasterField.headerAlign" button-style="solid" size="small">
                          <a-radio-button value="left">左</a-radio-button>
                          <a-radio-button value="center">中</a-radio-button>
                          <a-radio-button value="right">右</a-radio-button>
                        </a-radio-group>
                      </a-form-item>
                    </a-col>
                    <a-col :span="12">
                      <a-form-item label="内容对齐">
                        <a-radio-group v-model:value="selectedMasterField.textAlign" button-style="solid" size="small">
                          <a-radio-button value="left">左</a-radio-button>
                          <a-radio-button value="center">中</a-radio-button>
                          <a-radio-button value="right">右</a-radio-button>
                        </a-radio-group>
                      </a-form-item>
                    </a-col>
                  </a-row>
                  <a-divider style="margin: 8px 0">颜色配置</a-divider>
                  <a-row :gutter="8">
                    <a-col :span="12">
                      <a-form-item label="文字颜色">
                        <div class="color-picker-wrapper">
                          <input type="color" v-model="selectedMasterField.textColor" class="color-input" />
                          <a-input v-model:value="selectedMasterField.textColor" placeholder="#000000" size="small" style="flex: 1" />
                        </div>
                      </a-form-item>
                    </a-col>
                    <a-col :span="12">
                      <a-form-item label="背景颜色">
                        <div class="color-picker-wrapper">
                          <input type="color" v-model="selectedMasterField.backgroundColor" class="color-input" />
                          <a-input v-model:value="selectedMasterField.backgroundColor" placeholder="#ffffff" size="small" style="flex: 1" />
                        </div>
                      </a-form-item>
                    </a-col>
                  </a-row>
                  <a-form-item label="表头样式">
                    <a-input v-model:value="selectedMasterField.headerStyle" placeholder="如: font-weight: bold; color: #1890ff;" size="small" />
                  </a-form-item>
                  <a-form-item label="内容样式">
                    <a-input v-model:value="selectedMasterField.cellStyle" placeholder="如: font-style: italic;" size="small" />
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="list" header="列表配置">
                  <a-row :gutter="[8, 0]">
                    <a-col :span="8">
                      <a-form-item label="可搜索">
                        <a-switch v-model:checked="selectedMasterField.searchable" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="8">
                      <a-form-item label="可排序">
                        <a-switch v-model:checked="selectedMasterField.sortable" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="8">
                      <a-form-item label="自定义渲染">
                        <a-switch v-model:checked="selectedMasterField.useSlot" size="small" />
                      </a-form-item>
                    </a-col>
                  </a-row>
                  <a-form-item v-if="selectedMasterField.searchable" label="搜索组件">
                    <a-select v-model:value="selectedMasterField.searchComponent" placeholder="搜索时使用的组件" allowClear size="small">
                      <a-select-option value="input">输入框</a-select-option>
                      <a-select-option value="select">下拉选择</a-select-option>
                      <a-select-option value="dateRange">日期范围</a-select-option>
                      <a-select-option value="numberRange">数字范围</a-select-option>
                    </a-select>
                  </a-form-item>
                  <a-form-item label="列表宽度">
                    <a-input-number v-model:value="selectedMasterField.listWidth" :min="50" :max="400" placeholder="列表中显示宽度" style="width: 100%" size="small" />
                  </a-form-item>
                  <a-form-item label="列表对齐">
                    <a-radio-group v-model:value="selectedMasterField.listAlign" button-style="solid" size="small">
                      <a-radio-button value="left">左</a-radio-button>
                      <a-radio-button value="center">中</a-radio-button>
                      <a-radio-button value="right">右</a-radio-button>
                    </a-radio-group>
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="advanced" header="高级选项">
                  <a-row :gutter="[8, 0]">
                    <a-col :span="8">
                      <a-form-item label="可编辑">
                        <a-switch v-model:checked="selectedMasterField.editable" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="8">
                      <a-form-item label="复选框">
                        <a-switch v-model:checked="selectedMasterField.checkbox" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="8">
                      <a-form-item label="自动聚焦">
                        <a-switch v-model:checked="selectedMasterField.autoFocus" size="small" />
                      </a-form-item>
                    </a-col>
                  </a-row>
                  <a-row :gutter="[8, 0]">
                    <a-col :span="8">
                      <a-form-item label="隐藏标题">
                        <a-switch v-model:checked="selectedMasterField.hideTitle" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="8">
                      <a-form-item label="启用筛选">
                        <a-switch v-model:checked="selectedMasterField.enableFilter" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="8">
                      <a-form-item label="保留历史">
                        <a-switch v-model:checked="selectedMasterField.keepHistory" size="small" />
                      </a-form-item>
                    </a-col>
                  </a-row>
                  <a-divider style="margin: 8px 0">复制与精度</a-divider>
                  <a-form-item v-if="selectedMasterField.type === 'number'" label="小数位数">
                    <a-input-number v-model:value="selectedMasterField.decimalPlaces" :min="0" :max="6" style="width: 100%" size="small" />
                  </a-form-item>
                  <a-form-item label="自动复制">
                    <a-select v-model:value="selectedMasterField.autoCopyMode" placeholder="选择自动复制模式" allowClear size="small">
                      <a-select-option value="none">不复制</a-select-option>
                      <a-select-option value="down">向下复制</a-select-option>
                      <a-select-option value="all">全部复制</a-select-option>
                    </a-select>
                    <div class="form-item-tip">输入值后自动复制到其他行</div>
                  </a-form-item>
                  <a-form-item label="拖拽复制">
                    <a-switch v-model:checked="selectedMasterField.dragCopy" size="small" />
                    <span class="form-item-tip" style="margin-left: 8px">同Excel右下角下拉</span>
                  </a-form-item>
                </a-collapse-panel>
              </a-collapse>
            </a-form>
          </div>

          <!-- 从表列属性 -->
          <div v-else-if="selectedDetailColumn" class="property-form">
            <a-form layout="vertical" size="small">
              <a-collapse :bordered="false" :default-active-key="['basic', 'validate', 'data']">
                <a-collapse-panel key="basic" header="基础配置">
                  <a-form-item label="字段名（数据库）">
                    <div class="field-name-input">
                      <a-auto-complete
                        v-model:value="selectedDetailColumn.field"
                        :options="dbFieldOptions"
                        placeholder="输入或选择数据库字段"
                        style="flex: 1"
                        @focus="loadDbFields"
                      />
                      <a-button size="small" @click="loadDbFields" :loading="loadingDbFields" title="刷新字段列表">
                        <IconifyIcon icon="lucide:refresh-cw" />
                      </a-button>
                    </div>
                    <div class="field-status">
                      <a-tag v-if="isDetailFieldExistsInDb" size="small" color="success">✓ 数据库已存在</a-tag>
                      <a-tag v-else-if="selectedDetailColumn.field" size="small" color="warning">⚠ 待创建字段</a-tag>
                    </div>
                  </a-form-item>
                  <a-form-item label="组件类型">
                    <a-select v-model:value="selectedDetailColumn.type" :options="fieldTypeOptions" show-search :filter-option="pinyinFilterOption" style="width: 100%" />
                  </a-form-item>
                  <a-form-item label="标题">
                    <a-input v-model:value="selectedDetailColumn.title" />
                  </a-form-item>
                  <a-form-item label="占位符">
                    <a-input v-model:value="selectedDetailColumn.placeholder" />
                  </a-form-item>
                  <a-form-item label="列宽度">
                    <a-input-number v-model:value="selectedDetailColumn.width" :min="50" :max="500" style="width: 100%" />
                  </a-form-item>
                  <a-form-item label="默认值类型">
                    <a-radio-group v-model:value="selectedDetailColumn.defaultValueType" size="small" class="inline-radio-group">
                      <a-radio value="fixed">固定值</a-radio>
                      <a-radio value="dynamic">动态值</a-radio>
                      <a-radio value="expression">表达式</a-radio>
                    </a-radio-group>
                  </a-form-item>
                  <a-form-item v-if="selectedDetailColumn.defaultValueType === 'fixed'" label="固定值">
                    <a-select
                      v-if="selectedDetailColumn.dataSource === 'dict' && selectedDetailColumn.dictType"
                      v-model:value="selectedDetailColumn.defaultValue"
                      :options="getDictOptions(selectedDetailColumn.dictType)"
                      placeholder="选择默认值"
                      allow-clear
                      show-search
                      :filter-option="(input: string, option: any) => (option?.label || '').toLowerCase().includes(input.toLowerCase())"
                      size="small"
                    />
                    <a-select
                      v-else-if="selectedDetailColumn.dataSource === 'business' && selectedDetailColumn.businessKey"
                      v-model:value="selectedDetailColumn.defaultValue"
                      placeholder="选择默认值"
                      allow-clear
                      size="small"
                    >
                      <a-select-option v-for="ds in businessDsList.filter(d => d.key === selectedDetailColumn.businessKey)" :key="ds.key" :value="ds.key">
                        {{ ds.name }}
                      </a-select-option>
                    </a-select>
                    <a-input v-else v-model:value="selectedDetailColumn.defaultValue" placeholder="输入固定默认值" />
                  </a-form-item>
                  <a-form-item v-else-if="selectedDetailColumn.defaultValueType === 'dynamic'" label="动态来源">
                    <a-select v-model:value="selectedDetailColumn.defaultValue" placeholder="选择动态值来源" size="small">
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
                      <a-select-option value="{uuid}">
                        <div class="dynamic-option"><IconifyIcon icon="lucide:key" /><span>UUID</span></div>
                      </a-select-option>
                    </a-select>
                    <div class="dynamic-hint">
                      <span class="hint-icon">💡</span>
                      <span class="hint-text">动态值会在表单加载时自动填充</span>
                    </div>
                  </a-form-item>
                  <template v-else-if="selectedDetailColumn.defaultValueType === 'expression'">
                    <a-form-item label="表达式">
                      <a-textarea v-model:value="selectedDetailColumn.defaultValue" :rows="3" placeholder="输入JavaScript表达式，使用 {fieldName} 引用其他列" />
                    </a-form-item>

                    <!-- 可用字段 -->
                    <div v-if="currentConfig.details[selectedDetailIndex]?.columns?.length" class="field-refs">
                      <div class="section-label">可用字段：</div>
                      <div class="field-tags">
                        <a-tag
                          v-for="col in currentConfig.details[selectedDetailIndex]?.columns || []"
                          :key="col.field"
                          color="blue"
                          class="field-tag"
                          @click="selectedDetailColumn.defaultValue = (selectedDetailColumn.defaultValue || '') + `{${col.field}}`"
                        >
                          {{ col.title || col.field }}
                        </a-tag>
                      </div>
                    </div>

                    <!-- 表达式示例 -->
                    <div class="expression-examples">
                      <div class="section-label">表达式示例：</div>
                      <div class="example-list">
                        <div class="example-item" @click="selectedDetailColumn.defaultValue = '{today}'">
                          <span class="example-label">当前日期</span>
                          <code class="example-code">{today}</code>
                        </div>
                        <div class="example-item" @click="selectedDetailColumn.defaultValue = '{now}'">
                          <span class="example-label">当前时间</span>
                          <code class="example-code">{now}</code>
                        </div>
                        <div class="example-item" @click="selectedDetailColumn.defaultValue = '{uuid}'">
                          <span class="example-label">随机UUID</span>
                          <code class="example-code">{uuid}</code>
                        </div>
                        <div class="example-item" @click="selectedDetailColumn.defaultValue = '{price} * {quantity}'">
                          <span class="example-label">字段计算</span>
                          <code class="example-code">{price} * {quantity}</code>
                        </div>
                      </div>
                    </div>
                  </template>
                </a-collapse-panel>
                <a-collapse-panel key="validate" header="状态与校验">
                  <!-- 状态开关组 -->
                  <div class="validate-section">
                    <div class="section-title">
                      <IconifyIcon icon="lucide:toggle-left" style="margin-right: 6px" />
                      字段状态
                    </div>
                    <a-row :gutter="[8, 8]">
                      <a-col :span="12">
                        <div class="status-switch-item">
                          <span class="switch-label">必填</span>
                          <a-switch v-model:checked="selectedDetailColumn.required" size="small" />
                        </div>
                      </a-col>
                      <a-col :span="12">
                        <div class="status-switch-item">
                          <span class="switch-label">只读</span>
                          <a-switch v-model:checked="selectedDetailColumn.readonly" size="small" />
                        </div>
                      </a-col>
                      <a-col :span="12">
                        <div class="status-switch-item">
                          <span class="switch-label">禁用</span>
                          <a-switch v-model:checked="selectedDetailColumn.disabled" size="small" />
                        </div>
                      </a-col>
                      <a-col :span="12">
                        <div class="status-switch-item">
                          <span class="switch-label">隐藏</span>
                          <a-switch v-model:checked="selectedDetailColumn.hidden" size="small" />
                        </div>
                      </a-col>
                    </a-row>
                  </div>

                  <!-- 校验规则组 -->
                  <div class="validate-section">
                    <div class="section-title">
                      <IconifyIcon icon="lucide:shield-check" style="margin-right: 6px" />
                      校验规则
                    </div>

                    <!-- 文本类型校验 -->
                    <template v-if="['input', 'textarea'].includes(selectedDetailColumn.type)">
                      <a-row :gutter="8">
                        <a-col :span="12">
                          <a-form-item label="最小长度">
                            <a-input-number v-model:value="selectedDetailColumn.minLength" :min="0" :max="500" placeholder="0" style="width: 100%" />
                          </a-form-item>
                        </a-col>
                        <a-col :span="12">
                          <a-form-item label="最大长度">
                            <a-input-number v-model:value="selectedDetailColumn.maxLength" :min="1" :max="5000" placeholder="无限制" style="width: 100%" />
                          </a-form-item>
                        </a-col>
                      </a-row>
                      <a-form-item label="内置校验">
                        <a-select v-model:value="selectedDetailColumn.pattern" placeholder="选择校验规则" allow-clear>
                          <a-select-option value="phone">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:phone" />
                              <span>手机号</span>
                            </div>
                          </a-select-option>
                          <a-select-option value="email">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:mail" />
                              <span>邮箱</span>
                            </div>
                          </a-select-option>
                          <a-select-option value="idcard">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:credit-card" />
                              <span>身份证</span>
                            </div>
                          </a-select-option>
                          <a-select-option value="url">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:link" />
                              <span>网址</span>
                            </div>
                          </a-select-option>
                          <a-select-option value="number">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:hash" />
                              <span>纯数字</span>
                            </div>
                          </a-select-option>
                          <a-select-option value="letter">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:case-sensitive" />
                              <span>纯字母</span>
                            </div>
                          </a-select-option>
                          <a-select-option value="letterNumber">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:text" />
                              <span>字母+数字</span>
                            </div>
                          </a-select-option>
                          <a-select-option value="custom">
                            <div class="pattern-option">
                              <IconifyIcon icon="lucide:regex" />
                              <span>自定义正则</span>
                            </div>
                          </a-select-option>
                        </a-select>
                      </a-form-item>
                      <a-form-item v-if="selectedDetailColumn.pattern === 'custom'" label="正则表达式">
                        <a-input v-model:value="selectedDetailColumn.customPattern" placeholder="如: ^[A-Z]{2}\d{6}$" />
                      </a-form-item>
                    </template>

                    <!-- 数字类型校验 -->
                    <template v-if="['number', 'inputNumber'].includes(selectedDetailColumn.type)">
                      <a-row :gutter="8">
                        <a-col :span="12">
                          <a-form-item label="最小值">
                            <a-input-number v-model:value="selectedDetailColumn.min" placeholder="无限制" style="width: 100%" />
                          </a-form-item>
                        </a-col>
                        <a-col :span="12">
                          <a-form-item label="最大值">
                            <a-input-number v-model:value="selectedDetailColumn.max" placeholder="无限制" style="width: 100%" />
                          </a-form-item>
                        </a-col>
                      </a-row>
                      <a-form-item label="数值类型">
                        <a-radio-group v-model:value="selectedDetailColumn.numberType" button-style="solid" size="small">
                          <a-radio-button value="integer">整数</a-radio-button>
                          <a-radio-button value="decimal">小数</a-radio-button>
                          <a-radio-button value="positive">正数</a-radio-button>
                          <a-radio-button value="negative">负数</a-radio-button>
                        </a-radio-group>
                      </a-form-item>
                    </template>

                    <!-- 日期类型校验 -->
                    <template v-if="['date', 'dateRange', 'datetime', 'inputDate'].includes(selectedDetailColumn.type)">
                      <a-row :gutter="8">
                        <a-col :span="12">
                          <a-form-item label="最早日期">
                            <a-select v-model:value="selectedDetailColumn.minDateType" placeholder="选择限制" allow-clear>
                              <a-select-option value="today">今天</a-select-option>
                              <a-select-option value="tomorrow">明天</a-select-option>
                              <a-select-option value="thisWeek">本周</a-select-option>
                              <a-select-option value="thisMonth">本月</a-select-option>
                              <a-select-option value="fixed">固定日期</a-select-option>
                            </a-select>
                          </a-form-item>
                        </a-col>
                        <a-col :span="12">
                          <a-form-item label="最晚日期">
                            <a-select v-model:value="selectedDetailColumn.maxDateType" placeholder="选择限制" allow-clear>
                              <a-select-option value="today">今天</a-select-option>
                              <a-select-option value="tomorrow">明天</a-select-option>
                              <a-select-option value="thisWeek">本周末</a-select-option>
                              <a-select-option value="thisMonth">本月末</a-select-option>
                              <a-select-option value="fixed">固定日期</a-select-option>
                            </a-select>
                          </a-form-item>
                        </a-col>
                      </a-row>
                    </template>

                    <!-- 通用错误提示 -->
                    <a-form-item label="校验失败提示">
                      <a-input v-model:value="selectedDetailColumn.validateMessage" placeholder="请输入正确的格式" />
                    </a-form-item>
                  </div>
                </a-collapse-panel>
                <a-collapse-panel key="data" header="数据配置">
                  <!-- 选择类组件的数据来源 -->
                  <template v-if="['select', 'multiSelect', 'radio', 'checkbox', 'inputSelect'].includes(selectedDetailColumn.type)">
                    <a-form-item label="数据来源">
                      <a-radio-group v-model:value="selectedDetailColumn.dataSource" button-style="solid" size="small">
                        <a-radio-button value="static">静态</a-radio-button>
                        <a-radio-button value="dict">字典</a-radio-button>
                        <a-radio-button value="business">业务数据</a-radio-button>
                        <a-radio-button value="api">接口</a-radio-button>
                      </a-radio-group>
                    </a-form-item>
                    <a-form-item v-if="selectedDetailColumn.dataSource === 'dict'" label="字典类型">
                      <a-select
                        v-model:value="selectedDetailColumn.dictType"
                        placeholder="搜索或选择字典编码"
                        show-search
                        :options="dictTypeList"
                        :filter-option="dictTypeFilterOption"
                        allow-clear
                        @focus="loadDictTypeList"
                      />
                    </a-form-item>
                    <a-form-item v-if="selectedDetailColumn.dataSource === 'business'" label="业务数据">
                      <a-select
                        v-model:value="selectedDetailColumn.businessKey"
                        placeholder="搜索或选择业务数据"
                        show-search
                        :options="businessDsOptions"
                        :filter-option="businessDsFilterOption"
                        allow-clear
                        @change="(val: string) => onBusinessKeyChange(selectedDetailColumn, val)"
                      />
                    </a-form-item>
                    <a-form-item v-if="selectedDetailColumn.dataSource === 'api'" label="接口地址">
                      <a-input v-model:value="selectedDetailColumn.apiUrl" placeholder="/api/xxx/list" />
                    </a-form-item>
                    <a-form-item v-if="selectedDetailColumn.dataSource === 'static'" label="静态选项">
                      <a-textarea v-model:value="selectedDetailColumn.staticOptions" :rows="3" placeholder="每行一个选项，格式: 值|标签&#10;如: 1|男&#10;2|女" />
                    </a-form-item>
                  </template>
                  <!-- 日期类组件 -->
                  <template v-else-if="['date', 'dateRange', 'datetime', 'inputDate'].includes(selectedDetailColumn.type)">
                    <a-form-item label="日期格式">
                      <a-select v-model:value="selectedDetailColumn.format" placeholder="选择格式">
                        <a-select-option value="YYYY-MM-DD">YYYY-MM-DD</a-select-option>
                        <a-select-option value="YYYY-MM-DD HH:mm:ss">YYYY-MM-DD HH:mm:ss</a-select-option>
                        <a-select-option value="YYYY/MM/DD">YYYY/MM/DD</a-select-option>
                        <a-select-option value="YYYY年MM月DD日">YYYY年MM月DD日</a-select-option>
                      </a-select>
                    </a-form-item>
                    <a-form-item label="显示时间">
                      <a-switch v-model:checked="selectedDetailColumn.showTime" size="small" />
                    </a-form-item>
                  </template>
                  <!-- 上传类组件 -->
                  <template v-else-if="selectedDetailColumn.type === 'upload' || selectedDetailColumn.type === 'uploadImage'">
                    <a-form-item label="最大文件数">
                      <a-input-number v-model:value="selectedDetailColumn.maxCount" :min="1" :max="10" style="width: 100%" />
                    </a-form-item>
                    <a-form-item label="文件大小限制(MB)">
                      <a-input-number v-model:value="selectedDetailColumn.maxSize" :min="1" :max="100" style="width: 100%" />
                    </a-form-item>
                    <a-form-item label="允许的文件类型">
                      <a-input v-model:value="selectedDetailColumn.acceptTypes" placeholder="如: .jpg,.png,.pdf" />
                    </a-form-item>
                  </template>
                  <!-- 数字类组件 -->
                  <template v-else-if="['number', 'inputNumber', 'money'].includes(selectedDetailColumn.type)">
                    <a-form-item label="步进值">
                      <a-input-number v-model:value="selectedDetailColumn.step" :min="0.01" style="width: 100%" />
                    </a-form-item>
                    <a-form-item label="数值前缀">
                      <a-input v-model:value="selectedDetailColumn.prefix" placeholder="如: ¥" />
                    </a-form-item>
                    <a-form-item label="数值后缀">
                      <a-input v-model:value="selectedDetailColumn.suffix" placeholder="如: 元、%、kg" />
                    </a-form-item>
                  </template>
                  <!-- 其他类型提示 -->
                  <template v-else>
                    <div class="empty-data-tip">
                      <IconifyIcon icon="lucide:info" style="margin-right: 6px" />
                      当前列类型（{{ selectedDetailColumn.type }}）无需特殊数据配置
                    </div>
                  </template>
                </a-collapse-panel>
                <a-collapse-panel key="linkage" header="字段联动">
                  <a-form-item label="联动目标">
                    <a-input v-model:value="selectedDetailColumn.linkTarget" placeholder="目标列名，如: productName" />
                    <div class="form-item-tip">选择本列后，自动填充目标列</div>
                  </a-form-item>
                  <a-form-item v-if="selectedDetailColumn.linkTarget" label="联动属性">
                    <a-input v-model:value="selectedDetailColumn.linkProperty" placeholder="从选项数据中取的属性" />
                    <div class="form-item-tip">将选中项的此属性值赋给目标列</div>
                  </a-form-item>
                  <a-form-item v-if="selectedDetailColumn.linkTarget" label="联动URL">
                    <a-input v-model:value="selectedDetailColumn.linkUrl" placeholder="/api/xxx?id={value}" />
                    <div class="form-item-tip">可选，若需额外查询填写接口地址</div>
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="formula" header="公式计算">
                  <div class="formula-field">
                    <div class="formula-enable-card">
                      <div class="enable-left">
                        <IconifyIcon icon="lucide:calculator" class="enable-icon" />
                        <div class="enable-info">
                          <span class="enable-title">启用公式计算</span>
                          <span class="enable-desc">开启后该列值将由公式自动计算</span>
                        </div>
                      </div>
                      <a-switch v-model:checked="selectedDetailColumn.formulaEnabled" />
                    </div>

                    <template v-if="selectedDetailColumn.formulaEnabled">
                      <!-- 公式编辑器 -->
                      <div class="formula-editor-section">
                        <div class="editor-header">
                          <span class="editor-title">
                            <IconifyIcon icon="lucide:code-2" style="margin-right: 6px" />
                            公式表达式
                          </span>
                          <a-button size="small" type="link" @click="selectedDetailColumn.formula = ''">
                            <IconifyIcon icon="lucide:trash-2" /> 清空
                          </a-button>
                        </div>
                        <a-textarea
                          v-model:value="selectedDetailColumn.formula"
                          :rows="3"
                          placeholder="使用 {字段名} 引用同行其他列&#10;示例: {price} * {quantity} * (1 - {discount}/100)"
                          class="formula-textarea"
                        />
                      </div>

                      <!-- 运算符工具栏 -->
                      <div class="operator-toolbar">
                        <div class="toolbar-group">
                          <span class="group-label">算术</span>
                          <a-button-group size="small">
                            <a-button @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + ' + '">+</a-button>
                            <a-button @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + ' - '">−</a-button>
                            <a-button @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + ' * '">×</a-button>
                            <a-button @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + ' / '">÷</a-button>
                            <a-button @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + ' % '">%</a-button>
                          </a-button-group>
                        </div>
                        <div class="toolbar-group">
                          <span class="group-label">比较</span>
                          <a-button-group size="small">
                            <a-button @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + ' > '">＞</a-button>
                            <a-button @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + ' < '">＜</a-button>
                            <a-button @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + ' >= '">≥</a-button>
                            <a-button @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + ' <= '">≤</a-button>
                            <a-button @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + ' == '">＝</a-button>
                          </a-button-group>
                        </div>
                        <div class="toolbar-group">
                          <span class="group-label">逻辑</span>
                          <a-button-group size="small">
                            <a-button @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + ' && '">AND</a-button>
                            <a-button @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + ' || '">OR</a-button>
                            <a-button @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + '('">(</a-button>
                            <a-button @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + ')'">)</a-button>
                          </a-button-group>
                        </div>
                      </div>

                      <!-- 可用字段面板 -->
                      <div class="field-panel">
                        <div class="panel-header">
                          <IconifyIcon icon="lucide:database" class="panel-icon" />
                          <span>可用字段</span>
                          <span class="panel-hint">点击插入</span>
                        </div>
                        <div class="field-tags">
                          <a-tag
                            v-for="col in currentConfig.details[selectedDetailIndex]?.columns || []"
                            :key="col.field"
                            :color="['number', 'money', 'percent', 'inputNumber'].includes(col.type) ? 'blue' : 'default'"
                            class="field-tag"
                            @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + `{${col.field}}`"
                          >
                            <IconifyIcon :icon="getFieldIcon(col.type)" style="margin-right: 4px" />
                            {{ col.title || col.field }}
                          </a-tag>
                          <a-empty v-if="!currentConfig.details[selectedDetailIndex]?.columns?.length" :image="null" description="暂无可用字段" style="padding: 12px 0" />
                        </div>
                      </div>

                      <!-- 内置函数 -->
                      <a-collapse :bordered="false" class="formula-collapse" :default-active-key="[]">
                        <a-collapse-panel key="functions">
                          <template #header>
                            <div class="collapse-header">
                              <IconifyIcon icon="lucide:function-square" />
                              <span>内置函数</span>
                              <a-tag color="blue" size="small">12个</a-tag>
                            </div>
                          </template>
                          <div class="function-grid">
                            <div class="fn-item" @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + 'SUM()'">
                              <span class="fn-name">SUM()</span>
                              <span class="fn-desc">求和</span>
                            </div>
                            <div class="fn-item" @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + 'AVG()'">
                              <span class="fn-name">AVG()</span>
                              <span class="fn-desc">平均值</span>
                            </div>
                            <div class="fn-item" @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + 'MAX()'">
                              <span class="fn-name">MAX()</span>
                              <span class="fn-desc">最大值</span>
                            </div>
                            <div class="fn-item" @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + 'MIN()'">
                              <span class="fn-name">MIN()</span>
                              <span class="fn-desc">最小值</span>
                            </div>
                            <div class="fn-item" @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + 'COUNT()'">
                              <span class="fn-name">COUNT()</span>
                              <span class="fn-desc">计数</span>
                            </div>
                            <div class="fn-item" @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + 'ROUND(, 2)'">
                              <span class="fn-name">ROUND()</span>
                              <span class="fn-desc">四舍五入</span>
                            </div>
                            <div class="fn-item" @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + 'FLOOR()'">
                              <span class="fn-name">FLOOR()</span>
                              <span class="fn-desc">向下取整</span>
                            </div>
                            <div class="fn-item" @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + 'CEIL()'">
                              <span class="fn-name">CEIL()</span>
                              <span class="fn-desc">向上取整</span>
                            </div>
                            <div class="fn-item" @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + 'ABS()'">
                              <span class="fn-name">ABS()</span>
                              <span class="fn-desc">绝对值</span>
                            </div>
                            <div class="fn-item" @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + 'IF(, , )'">
                              <span class="fn-name">IF()</span>
                              <span class="fn-desc">条件判断</span>
                            </div>
                            <div class="fn-item" @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + 'CONCAT(, )'">
                              <span class="fn-name">CONCAT()</span>
                              <span class="fn-desc">字符串连接</span>
                            </div>
                            <div class="fn-item" @click="selectedDetailColumn.formula = (selectedDetailColumn.formula || '') + 'NOW()'">
                              <span class="fn-name">NOW()</span>
                              <span class="fn-desc">当前时间</span>
                            </div>
                          </div>
                        </a-collapse-panel>
                      </a-collapse>

                      <!-- 公式示例 -->
                      <a-collapse :bordered="false" class="formula-collapse" :default-active-key="[]">
                        <a-collapse-panel key="examples">
                          <template #header>
                            <div class="collapse-header">
                              <IconifyIcon icon="lucide:lightbulb" />
                              <span>常用公式模板</span>
                            </div>
                          </template>
                          <div class="template-list">
                            <div class="template-item" @click="selectedDetailColumn.formula = '{price} * {quantity}'">
                              <div class="tpl-header">
                                <IconifyIcon icon="lucide:calculator" />
                                <span>金额计算</span>
                              </div>
                              <code class="tpl-code">{price} * {quantity}</code>
                            </div>
                            <div class="template-item" @click="selectedDetailColumn.formula = '{amount} * (1 + {taxRate} / 100)'">
                              <div class="tpl-header">
                                <IconifyIcon icon="lucide:receipt" />
                                <span>含税金额</span>
                              </div>
                              <code class="tpl-code">{amount} * (1 + {taxRate} / 100)</code>
                            </div>
                            <div class="template-item" @click="selectedDetailColumn.formula = '{price} * (1 - {discount} / 100)'">
                              <div class="tpl-header">
                                <IconifyIcon icon="lucide:percent" />
                                <span>折扣价</span>
                              </div>
                              <code class="tpl-code">{price} * (1 - {discount} / 100)</code>
                            </div>
                            <div class="template-item" @click="selectedDetailColumn.formula = 'IF({quantity} > 100, {price} * 0.9, {price})'">
                              <div class="tpl-header">
                                <IconifyIcon icon="lucide:git-branch" />
                                <span>条件定价</span>
                              </div>
                              <code class="tpl-code">IF({quantity} > 100, {price} * 0.9, {price})</code>
                            </div>
                            <div class="template-item" @click="selectedDetailColumn.formula = 'SUM(detail.amount)'">
                              <div class="tpl-header">
                                <IconifyIcon icon="lucide:sigma" />
                                <span>从表汇总</span>
                              </div>
                              <code class="tpl-code">SUM(detail.amount)</code>
                            </div>
                          </div>
                        </a-collapse-panel>
                      </a-collapse>

                      <!-- 高级设置 -->
                      <div class="formula-advanced">
                        <div class="advanced-title">
                          <IconifyIcon icon="lucide:settings" style="margin-right: 6px" />
                          高级设置
                        </div>
                        <a-row :gutter="12">
                          <a-col :span="12">
                            <a-form-item label="小数位数">
                              <a-input-number v-model:value="selectedDetailColumn.formulaPrecision" :min="0" :max="10" style="width: 100%" placeholder="默认2位" />
                            </a-form-item>
                          </a-col>
                          <a-col :span="12">
                            <a-form-item label="空值处理">
                              <a-select v-model:value="selectedDetailColumn.formulaNullHandler" placeholder="选择处理方式">
                                <a-select-option value="zero">视为0</a-select-option>
                                <a-select-option value="skip">跳过计算</a-select-option>
                                <a-select-option value="error">抛出错误</a-select-option>
                              </a-select>
                            </a-form-item>
                          </a-col>
                        </a-row>
                        <a-form-item label="触发时机">
                          <a-checkbox-group v-model:value="selectedDetailColumn.formulaTrigger" class="trigger-checkboxes">
                            <a-checkbox value="change">
                              <span class="checkbox-content">
                                <IconifyIcon icon="lucide:edit-3" />
                                字段变更时
                              </span>
                            </a-checkbox>
                            <a-checkbox value="blur">
                              <span class="checkbox-content">
                                <IconifyIcon icon="lucide:log-out" />
                                字段失焦时
                              </span>
                            </a-checkbox>
                            <a-checkbox value="submit">
                              <span class="checkbox-content">
                                <IconifyIcon icon="lucide:save" />
                                表单提交时
                              </span>
                            </a-checkbox>
                          </a-checkbox-group>
                        </a-form-item>
                      </div>
                    </template>

                    <!-- 合计方式 -->
                    <a-form-item label="列合计方式" style="margin-top: 12px">
                      <a-select v-model:value="selectedDetailColumn.summaryFormula" placeholder="选择列合计方式" allowClear>
                        <a-select-option value="SUM">求和 SUM</a-select-option>
                        <a-select-option value="AVG">平均 AVG</a-select-option>
                        <a-select-option value="COUNT">计数 COUNT</a-select-option>
                        <a-select-option value="MAX">最大 MAX</a-select-option>
                        <a-select-option value="MIN">最小 MIN</a-select-option>
                      </a-select>
                    </a-form-item>
                  </div>
                </a-collapse-panel>
                <a-collapse-panel key="permission" header="权限控制">
                  <div class="permission-panel">
                    <div class="permission-enable-card">
                      <div class="enable-left">
                        <IconifyIcon icon="lucide:shield" class="enable-icon" />
                        <div class="enable-info">
                          <span class="enable-title">启用权限控制</span>
                          <span class="enable-desc">根据角色/权限控制列的可见性和编辑性</span>
                        </div>
                      </div>
                      <a-switch v-model:checked="selectedDetailColumn.permissionEnabled" />
                    </div>
                    <template v-if="selectedDetailColumn.permissionEnabled">
                      <div class="permission-section">
                        <div class="section-header">
                          <IconifyIcon icon="lucide:eye" />
                          <span>可见权限</span>
                          <a-tag size="small" color="blue">谁能看</a-tag>
                        </div>
                        <a-form-item label="权限模式">
                          <a-radio-group v-model:value="selectedDetailColumn.viewPermissionMode" size="small">
                            <a-radio-button value="all">所有人</a-radio-button>
                            <a-radio-button value="roles">指定角色</a-radio-button>
                            <a-radio-button value="permissions">指定权限</a-radio-button>
                          </a-radio-group>
                        </a-form-item>
                        <a-form-item v-if="selectedDetailColumn.viewPermissionMode === 'roles'" label="允许角色">
                          <a-select v-model:value="selectedDetailColumn.viewRoles" mode="multiple" placeholder="选择可查看的角色" style="width: 100%">
                            <a-select-option value="admin">管理员</a-select-option>
                            <a-select-option value="manager">部门经理</a-select-option>
                            <a-select-option value="finance">财务人员</a-select-option>
                            <a-select-option value="hr">人事专员</a-select-option>
                            <a-select-option value="user">普通用户</a-select-option>
                          </a-select>
                        </a-form-item>
                        <a-form-item v-if="selectedDetailColumn.viewPermissionMode === 'permissions'" label="所需权限">
                          <a-input v-model:value="selectedDetailColumn.viewPermissions" placeholder="权限标识，如: order:price:view" />
                        </a-form-item>
                      </div>
                      <div class="permission-section">
                        <div class="section-header">
                          <IconifyIcon icon="lucide:edit" />
                          <span>编辑权限</span>
                          <a-tag size="small" color="orange">谁能改</a-tag>
                        </div>
                        <a-form-item label="权限模式">
                          <a-radio-group v-model:value="selectedDetailColumn.editPermissionMode" size="small">
                            <a-radio-button value="all">所有人</a-radio-button>
                            <a-radio-button value="roles">指定角色</a-radio-button>
                            <a-radio-button value="permissions">指定权限</a-radio-button>
                            <a-radio-button value="none">禁止编辑</a-radio-button>
                          </a-radio-group>
                        </a-form-item>
                        <a-form-item v-if="selectedDetailColumn.editPermissionMode === 'roles'" label="允许角色">
                          <a-select v-model:value="selectedDetailColumn.editRoles" mode="multiple" placeholder="选择可编辑的角色" style="width: 100%">
                            <a-select-option value="admin">管理员</a-select-option>
                            <a-select-option value="manager">部门经理</a-select-option>
                            <a-select-option value="finance">财务人员</a-select-option>
                            <a-select-option value="hr">人事专员</a-select-option>
                          </a-select>
                        </a-form-item>
                        <a-form-item v-if="selectedDetailColumn.editPermissionMode === 'permissions'" label="所需权限">
                          <a-input v-model:value="selectedDetailColumn.editPermissions" placeholder="权限标识，如: order:price:edit" />
                        </a-form-item>
                      </div>
                      <!-- 状态联动权限 -->
                      <div class="permission-section">
                        <div class="section-header">
                          <IconifyIcon icon="lucide:workflow" />
                          <span>状态联动</span>
                          <a-tag size="small" color="purple">按状态控制</a-tag>
                        </div>
                        <a-form-item label="启用状态控制">
                          <a-switch v-model:checked="selectedDetailColumn.statusPermissionEnabled" />
                        </a-form-item>
                        <template v-if="selectedDetailColumn.statusPermissionEnabled">
                          <a-form-item label="可编辑状态">
                            <a-select
                              v-model:value="selectedDetailColumn.editableStatus"
                              mode="multiple"
                              placeholder="选择可编辑的单据状态"
                              style="width: 100%"
                            >
                              <a-select-option value="draft">草稿</a-select-option>
                              <a-select-option value="pending">待审核</a-select-option>
                              <a-select-option value="rejected">已驳回</a-select-option>
                            </a-select>
                          </a-form-item>
                          <a-form-item label="只读状态">
                            <a-select
                              v-model:value="selectedDetailColumn.readonlyStatus"
                              mode="multiple"
                              placeholder="选择只读的单据状态"
                              style="width: 100%"
                            >
                              <a-select-option value="approved">已审核</a-select-option>
                              <a-select-option value="completed">已完成</a-select-option>
                              <a-select-option value="cancelled">已取消</a-select-option>
                            </a-select>
                          </a-form-item>
                        </template>
                      </div>
                    </template>
                  </div>
                </a-collapse-panel>
                <a-collapse-panel key="style" header="样式设置">
                  <a-form-item label="标题提示">
                    <a-input v-model:value="selectedDetailColumn.headerTooltip" placeholder="鼠标悬停显示的提示" />
                    <div class="form-item-tip">设置后标题旁显示 <IconifyIcon icon="lucide:help-circle" style="vertical-align: middle" /> 图标</div>
                  </a-form-item>
                  <a-divider style="margin: 8px 0">对齐方式</a-divider>
                  <a-row :gutter="8">
                    <a-col :span="12">
                      <a-form-item label="表头对齐">
                        <a-radio-group v-model:value="selectedDetailColumn.headerAlign" button-style="solid" size="small">
                          <a-radio-button value="left">左</a-radio-button>
                          <a-radio-button value="center">中</a-radio-button>
                          <a-radio-button value="right">右</a-radio-button>
                        </a-radio-group>
                      </a-form-item>
                    </a-col>
                    <a-col :span="12">
                      <a-form-item label="内容对齐">
                        <a-radio-group v-model:value="selectedDetailColumn.textAlign" button-style="solid" size="small">
                          <a-radio-button value="left">左</a-radio-button>
                          <a-radio-button value="center">中</a-radio-button>
                          <a-radio-button value="right">右</a-radio-button>
                        </a-radio-group>
                      </a-form-item>
                    </a-col>
                  </a-row>
                  <a-divider style="margin: 8px 0">颜色配置</a-divider>
                  <a-row :gutter="8">
                    <a-col :span="12">
                      <a-form-item label="文字颜色">
                        <div class="color-picker-wrapper">
                          <input type="color" v-model="selectedDetailColumn.textColor" class="color-input" />
                          <a-input v-model:value="selectedDetailColumn.textColor" placeholder="#000000" size="small" style="flex: 1" />
                        </div>
                      </a-form-item>
                    </a-col>
                    <a-col :span="12">
                      <a-form-item label="背景颜色">
                        <div class="color-picker-wrapper">
                          <input type="color" v-model="selectedDetailColumn.backgroundColor" class="color-input" />
                          <a-input v-model:value="selectedDetailColumn.backgroundColor" placeholder="#ffffff" size="small" style="flex: 1" />
                        </div>
                      </a-form-item>
                    </a-col>
                  </a-row>
                  <a-form-item label="表头样式">
                    <a-input v-model:value="selectedDetailColumn.headerStyle" placeholder="如: font-weight: bold; color: #1890ff;" size="small" />
                  </a-form-item>
                  <a-form-item label="内容样式">
                    <a-input v-model:value="selectedDetailColumn.cellStyle" placeholder="如: font-style: italic;" size="small" />
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="list" header="列表配置">
                  <a-row :gutter="[8, 0]">
                    <a-col :span="8">
                      <a-form-item label="可搜索">
                        <a-switch v-model:checked="selectedDetailColumn.searchable" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="8">
                      <a-form-item label="可排序">
                        <a-switch v-model:checked="selectedDetailColumn.sortable" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="8">
                      <a-form-item label="自定义渲染">
                        <a-switch v-model:checked="selectedDetailColumn.useSlot" size="small" />
                      </a-form-item>
                    </a-col>
                  </a-row>
                  <a-form-item v-if="selectedDetailColumn.searchable" label="搜索组件">
                    <a-select v-model:value="selectedDetailColumn.searchComponent" placeholder="搜索时使用的组件" allowClear size="small">
                      <a-select-option value="input">输入框</a-select-option>
                      <a-select-option value="select">下拉选择</a-select-option>
                      <a-select-option value="dateRange">日期范围</a-select-option>
                      <a-select-option value="numberRange">数字范围</a-select-option>
                    </a-select>
                  </a-form-item>
                  <a-form-item label="列表宽度">
                    <a-input-number v-model:value="selectedDetailColumn.listWidth" :min="50" :max="400" placeholder="列表中显示宽度" style="width: 100%" size="small" />
                  </a-form-item>
                  <a-form-item label="列表对齐">
                    <a-radio-group v-model:value="selectedDetailColumn.listAlign" button-style="solid" size="small">
                      <a-radio-button value="left">左</a-radio-button>
                      <a-radio-button value="center">中</a-radio-button>
                      <a-radio-button value="right">右</a-radio-button>
                    </a-radio-group>
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="advanced" header="高级选项">
                  <a-row :gutter="[8, 0]">
                    <a-col :span="8">
                      <a-form-item label="可编辑">
                        <a-switch v-model:checked="selectedDetailColumn.editable" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="8">
                      <a-form-item label="复选框">
                        <a-switch v-model:checked="selectedDetailColumn.checkbox" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="8">
                      <a-form-item label="自动聚焦">
                        <a-switch v-model:checked="selectedDetailColumn.autoFocus" size="small" />
                      </a-form-item>
                    </a-col>
                  </a-row>
                  <a-row :gutter="[8, 0]">
                    <a-col :span="8">
                      <a-form-item label="隐藏标题">
                        <a-switch v-model:checked="selectedDetailColumn.hideTitle" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="8">
                      <a-form-item label="启用筛选">
                        <a-switch v-model:checked="selectedDetailColumn.enableFilter" size="small" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="8">
                      <a-form-item label="保留历史">
                        <a-switch v-model:checked="selectedDetailColumn.keepHistory" size="small" />
                      </a-form-item>
                    </a-col>
                  </a-row>
                  <a-divider style="margin: 8px 0">复制与精度</a-divider>
                  <a-form-item v-if="['number', 'money', 'inputNumber'].includes(selectedDetailColumn.type)" label="小数位数">
                    <a-input-number v-model:value="selectedDetailColumn.decimalPlaces" :min="0" :max="6" style="width: 100%" size="small" />
                  </a-form-item>
                  <a-form-item label="自动复制">
                    <a-select v-model:value="selectedDetailColumn.autoCopyMode" placeholder="选择自动复制模式" allowClear size="small">
                      <a-select-option value="none">不复制</a-select-option>
                      <a-select-option value="down">向下复制</a-select-option>
                      <a-select-option value="all">全部复制</a-select-option>
                    </a-select>
                    <div class="form-item-tip">输入值后自动复制到其他行</div>
                  </a-form-item>
                  <a-form-item label="拖拽复制">
                    <a-switch v-model:checked="selectedDetailColumn.dragCopy" size="small" />
                    <span class="form-item-tip" style="margin-left: 8px">同Excel右下角下拉</span>
                  </a-form-item>
                </a-collapse-panel>
              </a-collapse>
            </a-form>
          </div>

          <!-- 按钮属性 -->
          <div v-else-if="selectedFormButton" class="property-form">
            <a-form layout="vertical" size="small">
              <a-collapse :bordered="false" :default-active-key="['basic', 'action']">
                <a-collapse-panel key="basic" header="基础配置">
                  <a-form-item label="按钮文字">
                    <a-input v-model:value="selectedFormButton.label" placeholder="按钮显示文字" />
                  </a-form-item>
                  <a-form-item label="按钮类型">
                    <a-radio-group v-model:value="selectedFormButton.type" button-style="solid" size="small">
                      <a-radio-button value="primary">主要</a-radio-button>
                      <a-radio-button value="default">默认</a-radio-button>
                      <a-radio-button value="dashed">虚线</a-radio-button>
                      <a-radio-button value="danger">危险</a-radio-button>
                    </a-radio-group>
                  </a-form-item>
                  <a-form-item label="按钮图标">
                    <a-input v-model:value="selectedFormButton.icon" placeholder="如: lucide:save" />
                  </a-form-item>
                  <a-form-item label="按钮顺序">
                    <a-input-number v-model:value="selectedFormButton.order" :min="0" style="width: 100%" />
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="action" header="行为配置">
                  <a-form-item label="操作类型">
                    <a-select v-model:value="selectedFormButton.action" placeholder="选择操作类型">
                      <a-select-option value="save">保存</a-select-option>
                      <a-select-option value="submit">提交审批</a-select-option>
                      <a-select-option value="auditStatus">审批情况</a-select-option>
                      <a-select-option value="cancelEffective">申请撤销</a-select-option>
                      <a-select-option value="delete">删除</a-select-option>
                      <a-select-option value="cancel">取消</a-select-option>
                      <a-select-option value="back">返回</a-select-option>
                      <a-select-option value="print">打印</a-select-option>
                      <a-select-option value="export">导出</a-select-option>
                      <a-select-option value="custom">自定义</a-select-option>
                    </a-select>
                  </a-form-item>
                  <a-form-item v-if="selectedFormButton.action === 'custom'" label="自定义事件">
                    <a-input v-model:value="selectedFormButton.customAction" placeholder="自定义事件名称" />
                  </a-form-item>
                  <a-form-item label="确认提示">
                    <a-switch v-model:checked="selectedFormButton.confirmEnabled" size="small" />
                    <span class="form-item-tip" style="margin-left: 8px">点击前弹出确认框</span>
                  </a-form-item>
                  <a-form-item v-if="selectedFormButton.confirmEnabled" label="确认文字">
                    <a-input v-model:value="selectedFormButton.confirmText" placeholder="确定要执行此操作吗？" />
                  </a-form-item>
                </a-collapse-panel>
                <a-collapse-panel key="permission" header="权限控制">
                  <a-form-item label="权限标识">
                    <a-input v-model:value="selectedFormButton.permission" placeholder="如: order:save" />
                  </a-form-item>
                  <a-form-item label="可见状态">
                    <a-select v-model:value="selectedFormButton.visibleStatus" mode="multiple" placeholder="哪些单据状态下可见" style="width: 100%">
                      <a-select-option value="draft">草稿</a-select-option>
                      <a-select-option value="pending">待审核</a-select-option>
                      <a-select-option value="approved">已审核</a-select-option>
                      <a-select-option value="rejected">已驳回</a-select-option>
                    </a-select>
                    <div class="form-item-tip">留空表示所有状态都可见</div>
                  </a-form-item>
                  <a-form-item label="隐藏按钮">
                    <a-switch v-model:checked="selectedFormButton.hidden" size="small" />
                  </a-form-item>
                  <a-form-item label="禁用按钮">
                    <a-switch v-model:checked="selectedFormButton.disabled" size="small" />
                  </a-form-item>
                </a-collapse-panel>
              </a-collapse>
            </a-form>
          </div>

          </div>
        </div>
      </div>
    </div>
  </Page>
</template>

<style scoped lang="scss">
.master-detail-designer {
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

.master-detail-designer.is-dark {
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

  :deep(.ant-tabs-nav) {
    margin: 0 0 0 12px;
  }

  :deep(.ant-tabs-tab + .ant-tabs-tab) {
    margin: 0 0 0 12px;
  }
}

.field-target-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  margin: 10px 10px 0;
  background: linear-gradient(135deg, #e6f7ff 0%, #f0f5ff 100%);
  border-radius: 6px;
  font-size: 13px;
  color: #1890ff;
  border: 1px solid #91d5ff;

  strong {
    font-weight: 600;
  }
}

.field-search-box {
  padding: 6px 10px 0;

  :deep(.ant-input-affix-wrapper) {
    border-radius: 6px;
    background: var(--designer-hover-bg);
    border-color: transparent;

    &:focus, &:hover {
      border-color: var(--designer-primary);
      background: #fff;
    }

    .ant-input {
      &::placeholder {
        font-size: 12px;
      }
    }
  }
}

.field-category-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px 10px;
  border-bottom: 1px solid var(--designer-border-light);

  .category-tag {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 5px 10px;
    font-size: 12px;
    border-radius: 4px;
    cursor: pointer;
    color: #555;
    background: #f5f5f5;
    transition: all 0.2s;

    &:hover {
      background: #e6f7ff;
      color: #1890ff;
    }

    &.active {
      background: var(--designer-primary);
      color: #fff;
    }
  }
}

.component-list {
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 400px;
  overflow-y: auto;

  &::-webkit-scrollbar {
    width: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: var(--designer-border);
    border-radius: 2px;
  }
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

  .component-icon {
    color: var(--designer-primary);
    font-size: 16px;
    flex-shrink: 0;
  }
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
  padding-top: 12px;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #f5f7fa;
  border-radius: 6px;
  font-size: 13px;
  white-space: nowrap;
  flex-wrap: nowrap;
  overflow-x: auto;

  :deep(.ant-divider-vertical) {
    margin: 0 4px;
    height: 20px;
    flex-shrink: 0;
  }

  :deep(.ant-btn) {
    margin: 0;
    flex-shrink: 0;
  }

  :deep(.ant-input-number) {
    flex-shrink: 0;
  }

  span {
    flex-shrink: 0;
  }
}

.detail-config {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.detail-info-content {
  flex-shrink: 0;
}

.detail-columns-content {
  flex: 1;
  overflow-y: auto;
  max-height: calc(100vh - 400px);
  padding-right: 4px;

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 3px;
  }

  &::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 3px;

    &:hover {
      background: #a8a8a8;
    }
  }
}

.detail-info-card,
.detail-relation-card,
.detail-behavior-card {
  padding: 12px;
  background: var(--designer-hover-bg);
  border-radius: 8px;
  margin-bottom: 12px;
  border: 1px solid var(--designer-border-light);

  .card-header {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 500;
    color: var(--designer-text);
    margin-bottom: 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--designer-border-light);

    .card-icon {
      font-size: 16px;
      color: var(--designer-primary);
    }
  }
}

.detail-relation-card {
  background: linear-gradient(135deg, #f0f5ff 0%, #fff 100%);
  border-color: #d6e4ff;
}

.detail-behavior-card {
  background: linear-gradient(135deg, #f6ffed 0%, #fff 100%);
  border-color: #b7eb8f;
}

.behavior-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 6px;
  border: 1px solid var(--designer-border-light);

  .behavior-label {
    font-size: 12px;
    color: var(--designer-text);
  }
}

.detail-form {
  margin-bottom: 8px;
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

.api-config {
  padding: 16px;
}

.form-buttons-config {
  padding: 8px 0;
}

.buttons-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}

.button-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border: 1px solid var(--designer-border-light);
  border-radius: 6px;
  background: var(--designer-panel-bg);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--designer-primary);
  }

  &.selected {
    border-color: var(--designer-primary);
    background: var(--designer-hover-bg);
  }
}

.item-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.property-panel {
  width: 280px;
  background: var(--designer-panel-bg);
  border-radius: 6px;
  border: 1px solid var(--designer-border);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.panel-header {
  padding: 12px 16px;
  background: var(--designer-title-bg);
  border-bottom: 1px solid var(--designer-border);

  .panel-title {
    font-weight: 500;
    font-size: 14px;
    color: var(--designer-text);
  }
}

.empty-tip {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--designer-text-secondary);
  padding: 40px 20px;

  .empty-icon {
    font-size: 48px;
    margin-bottom: 16px;
    opacity: 0.5;
  }

  p {
    margin: 0;
    font-size: 13px;
  }
}

.property-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow-y: auto;

  :deep(.ant-collapse) {
    border: none;
    background: transparent;
  }

  :deep(.ant-collapse-item) {
    border-bottom: 1px solid var(--designer-border-light);
  }

  :deep(.ant-collapse-header) {
    padding: 10px 12px !important;
    font-size: 13px;
  }

  :deep(.ant-collapse-content-box) {
    padding: 12px !important;
  }
}

.property-form {
  padding: 0;
  flex: 1;
  overflow-y: auto;

  :deep(.ant-form-item) {
    margin-bottom: 12px;
  }

  :deep(.ant-form-item-label > label) {
    font-size: 12px;
    color: var(--designer-text-secondary);
  }
}

.form-item-tip {
  font-size: 12px;
  color: var(--designer-text-secondary);
  margin-top: 4px;
}

// 动态值选项样式
.dynamic-option {
  display: flex;
  align-items: center;
  gap: 8px;
}

// 显示样式选项
.display-style-option {
  display: flex;
  align-items: center;
  gap: 8px;
}

// 动态值提示
.dynamic-hint {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 8px;
  padding: 8px 10px;
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: 4px;
  font-size: 12px;

  .hint-icon {
    flex-shrink: 0;
  }

  .hint-text {
    color: #52c41a;
    line-height: 1.4;
  }
}

// 表达式提示
.expression-hint {
  margin-top: 8px;
  padding: 8px;
  background: #f5f5f5;
  border-radius: 4px;

  .section-label {
    font-size: 12px;
    color: #666;
    margin-bottom: 6px;
  }

  .hint-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
}

// 公式启用卡片
.formula-enable-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: linear-gradient(135deg, #f0f5ff 0%, #e6f4ff 100%);
  border-radius: 8px;
  margin-bottom: 16px;
  border: 1px solid #d6e4ff;

  .enable-left {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .enable-icon {
    font-size: 24px;
    color: var(--designer-primary);
  }

  .enable-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .enable-title {
    font-size: 14px;
    font-weight: 500;
    color: var(--designer-text);
  }

  .enable-desc {
    font-size: 12px;
    color: var(--designer-text-secondary);
  }
}

// 公式编辑器区域
.formula-editor-section {
  margin-bottom: 12px;

  .editor-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  .editor-title {
    display: flex;
    align-items: center;
    font-size: 13px;
    font-weight: 500;
    color: var(--designer-text);
  }

  .formula-textarea {
    font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
    font-size: 13px;
    background: #fafafa;
    border-color: var(--designer-border-light);

    &:focus {
      background: #fff;
    }
  }
}

// 运算符工具栏
.operator-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 10px 12px;
  background: var(--designer-hover-bg);
  border-radius: 8px;
  margin-bottom: 12px;

  .toolbar-group {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .group-label {
    font-size: 11px;
    color: var(--designer-text-secondary);
    min-width: 28px;
  }

  :deep(.ant-btn) {
    min-width: 32px;
    padding: 0 8px;
    font-weight: 500;
  }
}

// 公式字段组件
.formula-field {
  :deep(.ant-form-item) {
    margin-bottom: 12px;
  }

  :deep(.ant-form-item-label > label) {
    font-size: 12px;
  }
}

// 可用字段面板
.field-panel {
  margin-bottom: 12px;
  padding: 12px;
  background: #f0f5ff;
  border-radius: 8px;
  border: 1px solid #d6e4ff;

  .panel-header {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--designer-primary);
    margin-bottom: 10px;

    .panel-icon {
      font-size: 16px;
    }

    .panel-hint {
      font-size: 11px;
      color: var(--designer-text-secondary);
      margin-left: auto;
    }
  }

  .field-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .field-tag {
    cursor: pointer;
    display: flex;
    align-items: center;
    transition: all 0.2s;

    &:hover {
      transform: translateY(-1px);
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
  }
}

// 公式折叠面板
.formula-collapse {
  margin-bottom: 8px;
  background: transparent;
  border: 1px solid var(--designer-border-light);
  border-radius: 8px;
  overflow: hidden;

  :deep(.ant-collapse-header) {
    padding: 10px 12px !important;
    background: var(--designer-hover-bg);
  }

  :deep(.ant-collapse-content-box) {
    padding: 12px !important;
  }

  .collapse-header {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
  }
}

// 函数网格
.function-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.fn-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 10px;
  background: #fafafa;
  border-radius: 6px;
  cursor: pointer;
  font-size: 11px;
  transition: all 0.2s;
  border: 1px solid transparent;

  &:hover {
    background: #e6f7ff;
    border-color: var(--designer-primary);
  }

  .fn-name {
    font-family: 'Monaco', 'Menlo', monospace;
    font-weight: 600;
    color: var(--designer-primary);
  }

  .fn-desc {
    color: var(--designer-text-secondary);
  }
}

// 公式模板列表
.template-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.template-item {
  padding: 10px 12px;
  background: #fafafa;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid transparent;

  &:hover {
    background: #fff;
    border-color: var(--designer-primary);
    box-shadow: 0 2px 8px rgba(0,0,0,0.06);
  }

  .tpl-header {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 500;
    color: var(--designer-text);
    margin-bottom: 6px;
  }

  .tpl-code {
    display: block;
    font-family: 'Monaco', 'Menlo', monospace;
    font-size: 11px;
    color: var(--designer-primary);
    background: #e6f7ff;
    padding: 4px 8px;
    border-radius: 4px;
  }
}

// 高级设置区域
.formula-advanced {
  padding: 12px;
  background: var(--designer-hover-bg);
  border-radius: 8px;
  margin-top: 12px;

  .advanced-title {
    display: flex;
    align-items: center;
    font-size: 13px;
    font-weight: 500;
    color: var(--designer-text);
    margin-bottom: 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--designer-border-light);
  }
}

.trigger-checkboxes {
  display: flex;
  flex-direction: column;
  gap: 8px;

  .checkbox-content {
    display: flex;
    align-items: center;
    gap: 6px;
  }
}

// 权限控制面板
.permission-panel {
  padding: 4px;
}

.permission-enable-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: linear-gradient(135deg, #f6ffed 0%, #e6fffb 100%);
  border-radius: 8px;
  margin-bottom: 16px;
  border: 1px solid #b7eb8f;

  .enable-left {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .enable-icon {
    font-size: 24px;
    color: #52c41a;
  }

  .enable-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .enable-title {
    font-size: 14px;
    font-weight: 500;
    color: var(--designer-text);
  }

  .enable-desc {
    font-size: 12px;
    color: var(--designer-text-secondary);
  }
}

.permission-section {
  margin-bottom: 16px;
  padding: 12px;
  background: var(--designer-hover-bg);
  border-radius: 8px;
  border: 1px solid var(--designer-border-light);

  &:last-child {
    margin-bottom: 0;
  }

  .section-header {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 500;
    color: var(--designer-text);
    margin-bottom: 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--designer-border-light);
  }

  :deep(.ant-form-item) {
    margin-bottom: 10px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  :deep(.ant-radio-button-wrapper) {
    font-size: 12px;
  }
}

// 旧样式保留兼容
.function-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  background: #fafafa;
  border-radius: 4px;
  cursor: pointer;
  font-size: 11px;

  &:hover {
    background: #e6f7ff;
  }

  .fn-name {
    font-weight: 500;
    color: #1890ff;
    min-width: 50px;
  }

  .fn-desc {
    color: #666;
  }
}

// 示例列表
.example-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.example-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 4px 8px;
  background: #fff;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;

  &:hover {
    background: #e6f7ff;
  }

  .ex-label {
    color: #666;
    flex-shrink: 0;
  }

  .ex-formula {
    color: #1890ff;
    font-family: monospace;
    font-size: 11px;
    text-align: right;
    word-break: break-all;
  }
}

// 内联 radio 组
.inline-radio-group {
  display: flex;
  gap: 8px;

  :deep(.ant-radio-wrapper) {
    margin-right: 0;
  }
}

// 可用字段面板（表达式配置）
.field-refs,
.expression-examples {
  margin-top: 12px;
  padding: 8px;
  background: #f5f5f5;
  border-radius: 4px;
}

.section-label {
  font-size: 12px;
  color: #666;
  margin-bottom: 8px;
}

.field-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.field-tag {
  cursor: pointer;
  &:hover {
    opacity: 0.8;
  }
}

.example-label {
  color: #666;
  flex-shrink: 0;
}

.example-code {
  color: #1890ff;
  font-family: monospace;
}

// 模块化布局样式
.module-canvas {
  padding-top: 12px;
}

.modules-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.module-block {
  border: 1px solid var(--designer-border);
  border-radius: 8px;
  background: var(--designer-panel-bg);
  transition: all 0.2s;

  &:hover {
    border-color: var(--designer-primary);
  }

  &.active {
    border-color: var(--designer-primary);
    box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.1);
  }

  &.is-fixed {
    border-style: dashed;
  }

  &.is-spacer {
    background: repeating-linear-gradient(
      45deg,
      transparent,
      transparent 10px,
      rgba(0, 0, 0, 0.02) 10px,
      rgba(0, 0, 0, 0.02) 20px
    );
    border-style: dashed;
    border-color: #d9d9d9;

    .module-header {
      background: rgba(0, 0, 0, 0.02);
    }
  }
}

.module-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: var(--designer-title-bg);
  border-bottom: 1px solid var(--designer-border-light);
  border-radius: 8px 8px 0 0;
}

.module-drag-handle {
  cursor: move;
  color: var(--designer-text-secondary);
  padding: 4px;

  &:hover {
    color: var(--designer-primary);
  }
}

.module-actions {
  margin-left: auto;
  display: flex;
  gap: 4px;
}

.module-content {
  padding: 12px;
  min-height: 60px;
}

.field-drop-zone {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 40px;

  &.is-empty {
    border: 1px dashed var(--designer-border-light);
    border-radius: 6px;
    background: transparent;
  }
}

.field-stats-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--designer-hover-bg);
  border-radius: 6px;
  margin-bottom: 12px;

  .stats-label {
    color: var(--designer-text-secondary);
    font-size: 13px;
  }

  .stats-value {
    font-size: 18px;
    font-weight: 600;
    color: var(--designer-primary);
  }
}

.field-width-actions {
  display: flex;
  align-items: center;
  gap: 12px;

  .action-label {
    color: var(--designer-text-secondary);
    font-size: 13px;
    white-space: nowrap;
  }
}

.module-field-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  background: #fff;
  border: 1px solid var(--designer-border-light);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--designer-primary);
  }

  &.active {
    border-color: var(--designer-primary);
    background: var(--designer-hover-bg);
  }

  &.selected {
    border-color: #1890ff;
    background: #e6f7ff;
  }

  .field-checkbox {
    margin-right: 4px;
  }
}

.batch-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
  background: linear-gradient(135deg, #e6f7ff 0%, #f0f5ff 100%);
  border-radius: 8px;
  margin-bottom: 12px;
  border: 1px solid #91d5ff;
}

.batch-info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #1890ff;

  strong {
    font-size: 16px;
  }
}

.batch-set-info {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  background: #e6f7ff;
  border-radius: 6px;
  font-size: 13px;
}

.field-drag-handle {
  cursor: move;
  color: var(--designer-text-secondary);
  font-size: 12px;

  &:hover {
    color: var(--designer-primary);
  }
}

.field-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  .field-label {
    font-size: 13px;
    font-weight: 500;
    color: var(--designer-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .field-name {
    font-size: 11px;
    color: var(--designer-text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.field-width-badge {
  padding: 2px 6px;
  background: #e6f7ff;
  color: #1890ff;
  border-radius: 4px;
  font-size: 11px;
  cursor: pointer;

  &:hover {
    background: #bae7ff;
  }
}

.field-close-btn {
  opacity: 0.5;
  transition: opacity 0.2s;

  &:hover {
    opacity: 1;
  }
}

// 多Tab布局样式
.multi-tab-config {
  margin-bottom: 8px;
}

.enable-switch {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;

  .switch-label {
    font-weight: 500;
    color: var(--designer-text);
  }
}

.tab-bar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 0;
  border-bottom: 1px solid var(--designer-border-light);
  margin-bottom: 8px;
}

.tab-list {
  display: flex;
  gap: 4px;
}

.tab-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  background: var(--designer-hover-bg);
  border: 1px solid var(--designer-border-light);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--designer-primary);
  }

  &.active {
    background: #e6f7ff;
    border-color: var(--designer-primary);
    color: var(--designer-primary);
  }

  .tab-drag-handle {
    cursor: move;
    color: var(--designer-text-secondary);
    display: flex;
    align-items: center;

    &:hover {
      color: var(--designer-primary);
    }
  }

  .tab-name {
    font-size: 13px;
  }

  .tab-close {
    display: flex;
    align-items: center;
    padding: 2px;
    border-radius: 2px;
    color: var(--designer-text-secondary);
    cursor: pointer;

    &:hover {
      background: rgba(0, 0, 0, 0.1);
      color: #ff4d4f;
    }
  }
}

.add-tab-btn {
  color: var(--designer-primary);
}

.tab-properties {
  padding: 10px 12px;
  background: var(--designer-hover-bg);
  border-radius: 6px;
  margin-bottom: 8px;
}

.tab-props-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.tab-prop-item {
  display: flex;
  align-items: center;
  gap: 6px;

  .prop-label {
    font-size: 12px;
    color: var(--designer-text-secondary);
    white-space: nowrap;
  }
}

.header-tools {
  display: flex;
  align-items: center;
}

.field-name-input {
  display: flex;
  gap: 4px;
}

.field-status {
  margin-top: 4px;
}

.color-picker-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
}

.color-input {
  width: 32px;
  height: 32px;
  padding: 2px;
  border: 1px solid var(--designer-border);
  border-radius: 4px;
  cursor: pointer;
  background: transparent;

  &::-webkit-color-swatch-wrapper {
    padding: 0;
  }

  &::-webkit-color-swatch {
    border: none;
    border-radius: 2px;
  }
}

.empty-data-tip {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: var(--designer-hover-bg);
  border-radius: 6px;
  color: var(--designer-text-secondary);
  font-size: 13px;
}

.validate-section {
  padding: 12px;
  background: var(--designer-hover-bg);
  border-radius: 8px;
  margin-bottom: 12px;

  &:last-child {
    margin-bottom: 0;
  }

  .section-title {
    display: flex;
    align-items: center;
    font-size: 13px;
    font-weight: 500;
    color: var(--designer-text);
    margin-bottom: 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--designer-border-light);
  }
}

.status-switch-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  background: #fff;
  border-radius: 6px;
  border: 1px solid var(--designer-border-light);

  .switch-label {
    font-size: 13px;
    color: var(--designer-text);
  }
}

.pattern-option {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
