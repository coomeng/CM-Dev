<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 主从表渲染器
 * 根据Schema动态渲染主从表页面
 */
import { ref, reactive, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useUserStore } from '@vben/stores'
import dayjs from 'dayjs'
import { message, Modal, Spin as ASpin, Empty as AEmpty, Tabs as ATabs, TabPane as ATabPane, Table as ATable, Button as AButton, Input as AInput, InputNumber as AInputNumber, Select as ASelect, Dropdown as ADropdown, Menu as AMenu, MenuItem as AMenuItem, Tooltip as ATooltip, Drawer as ADrawer, Timeline as ATimeline, TimelineItem as ATimelineItem, Tag as ATag, Descriptions as ADescriptions, DescriptionsItem as ADescriptionsItem, Checkbox as ACheckbox } from 'ant-design-vue'
import VueDraggable from 'vuedraggable'
import { IconifyIcon } from '@vben/icons'
import FormRenderer from './FormRenderer.vue'
import { useBillRuntime } from '#/composables/useBillRuntime'
import ButtonConfigModal from './components/ButtonConfigModal.vue'
import BillStatusTimeline from '#/components/bill/BillStatusTimeline.vue'
import ImageCell from './components/ImageCell.vue'
import type { MasterDetailSchema } from '../shared/types/master-detail'
import { getWorkflowStatus } from '../shared/api/lowcodeApi'
import { getDictOptions as loadDictOptionsList } from '../shared/utils/dictUtil'
import { requestClient } from '#/api/request'
import type { ApprovalRecord, ProcessInstance as WfProcessInstance } from '../shared/hooks/useWorkflow'

const ATableSummary = (ATable as any).Summary
const ATableSummaryRow = (ATable as any).Summary.Row
const ATableSummaryCell = (ATable as any).Summary.Cell

defineOptions({ name: 'CmLowcodeMasterDetailRenderer' })

const props = withDefaults(defineProps<{
  schema: MasterDetailSchema
  id?: string
  readonly?: boolean
  mode?: string
  billRuntimeConfigCode?: string
  apiHandler?: {
    get: (id: string) => Promise<any>
    save: (data: any) => Promise<{ id: string }>
    delete?: (id: string) => Promise<any>
  }
}>(), {
  readonly: false,
  mode: undefined,
  billRuntimeConfigCode: undefined,
})

const emit = defineEmits<{
  (e: 'save', data: any): void
  (e: 'delete'): void
  (e: 'cancel'): void
}>()

// 主表数据
const masterData = reactive<Record<string, any>>({})

// 从表数据
const detailsData = reactive<Record<string, any[]>>({})

// 当前激活的从表Tab
const activeDetailKey = ref('')

// 加载状态
const loading = ref(false)
const saving = ref(false)

// ========== P2-D: Bill Runtime 集成 ==========
const br = props.billRuntimeConfigCode
  ? useBillRuntime(props.billRuntimeConfigCode)
  : null
const brEnabled = !!br

/** 当前单据 status（从 masterData 中读取） */
const currentStatus = computed(() => {
  const s = masterData.status
  return (s !== undefined && s !== null) ? Number(s) : undefined
})

/**
 * 综合只读判断：
 * 1. props.readonly = true → 只读
 * 2. props.mode = 'view' → 只读
 * 3. brEnabled + status ≠ 0（非草稿）→ 只读
 * 4. 新建（无 id、无 status）→ 可编辑
 */
const effectiveReadonly = computed(() => {
  if (props.readonly) return true
  if (props.mode === 'view') return true
  if (brEnabled && currentStatus.value !== undefined && currentStatus.value !== null) {
    return currentStatus.value !== 0
  }
  return false
})

/** 当前状态下可见的 Bill Runtime 动作按钮 */
const visibleBrActions = computed(() => {
  if (!br?.loaded.value || !br.definition.value) return []
  if (currentStatus.value === undefined || currentStatus.value === null) return []
  if (props.mode === 'view') return []
  const def = br.definition.value
  return def.actions.filter(action => br.isActionVisible(action.name, currentStatus.value!))
})

/** 删除按钮是否可见 */
const showDeleteButton = computed(() => {
  if (!props.id) return false
  if (props.mode === 'view') return false
  if (brEnabled && br?.loaded.value) {
    const bv = br.definition.value?.buttonVisibility?.['delete']
    return bv ? bv.allowedStatus.includes(currentStatus.value ?? -1) : false
  }
  return !effectiveReadonly.value
})

/** 处理 Bill Runtime 状态动作按钮点击 */
async function handleBrAction(action: { name: string; label: string; dangerLevel?: string }) {
  if (!br || !props.id) return
  // 草稿状态下先保存再执行状态动作
  if (currentStatus.value === 0 && (action.name === 'submit' || action.name === 'void')) {
    const saveOk = await doSave()
    if (!saveOk) return
  }
  await br.executeAction(action.name, { id: props.id, status: currentStatus.value }, {
    onSuccess: () => loadData(),
  })
}

/** 保存并返回是否成功（供状态动作前调用） */
async function doSave(): Promise<boolean> {
  if (!props.apiHandler?.save) {
    message.warning('未配置保存接口')
    return false
  }
  saving.value = true
  try {
    const saveData = {
      master: { ...masterData },
      details: { ...detailsData },
    }
    await props.apiHandler.save(saveData)
    message.success('保存成功')
    return true
  } catch (error) {
    console.error('保存失败:', error)
    message.error('保存失败')
    return false
  } finally {
    saving.value = false
  }
}
// ========== P2-D END ==========

// 主表表单引用（多模块，每个模块一个 FormRenderer）
const masterFormRefs = ref<Record<string, any>>({})
function setMasterFormRef(moduleId: string) {
  return (el: any) => {
    if (el) masterFormRefs.value[moduleId] = el
  }
}

// 计算主表字段：只使用 modules 中的字段（设计器配置）
const masterFields = computed(() => {
  const master = props.schema.master as any
  const fields: any[] = []
  if (master?.modules?.length) {
    master.modules.forEach((m: any) => {
      if (!m.isSpacer && m.fields?.length) {
        m.fields.forEach((f: any) => fields.push(f))
      }
    })
  }
  return fields
})

// 主表模块列表（用于模块化布局渲染）
const masterModules = computed(() => {
  const master = props.schema.master as any
  return master?.modules || []
})

// ========== 顶部按钮功能 ==========
const showButtonConfig = ref(false)

// 打开配置中心（设计器）
function openDesigner() {
  const schema = props.schema as any
  const code = schema.code || schema.master?.code
  if (code) {
    window.open(`/cm-lowcode/designer/master-detail?code=${code}`, '_blank')
  } else {
    message.warning('未找到配置编码')
  }
}

// 刷新配置
function refreshConfig() {
  window.location.reload()
}

// 删除操作
function handleDelete() {
  if (!props.id) {
    message.warning('新建单据无需删除，直接返回即可')
    return
  }
  if (!props.apiHandler?.delete) {
    message.warning('未配置删除接口')
    return
  }
  Modal.confirm({
    title: '确认删除',
    content: '删除后数据不可恢复，确认要删除此单据吗？',
    okType: 'danger',
    okText: '删除',
    cancelText: '取消',
    async onOk() {
      loading.value = true
      try {
        await props.apiHandler!.delete!(props.id!)
        message.success('删除成功')
        emit('delete')
      } catch (e: any) {
        console.error('删除失败:', e)
        message.error(e?.message || '删除失败')
      } finally {
        loading.value = false
      }
    },
  })
}

// 提交操作（校验必填后保存）
async function handleSubmit() {
  if (!props.apiHandler?.save) {
    message.warning('未配置保存接口')
    return
  }

  // 校验所有主表 FormRenderer 模块
  const refs = Object.values(masterFormRefs.value)
  for (const formRef of refs) {
    try {
      await formRef?.validate()
    } catch (e) {
      message.warning('请检查主表填写是否正确')
      return
    }
  }

  // 校验从表必填列
  const detailError = validateDetailRequired()
  if (detailError) {
    message.warning(detailError)
    return
  }

  loading.value = true
  try {
    // 组装保存数据
    const saveData = {
      master: { ...masterData },
      details: { ...detailsData }
    }

    const result = await props.apiHandler.save(saveData)

    if (result?.id) {
      message.success('保存成功')
      emit('save', result)
    } else {
      message.success('保存成功')
      emit('save', saveData)
    }
  } catch (e: any) {
    console.error('保存失败:', e)
    message.error(e?.message || '保存失败')
  } finally {
    loading.value = false
  }
}

// ========== 审批情况 ==========
const approvalDrawerOpen = ref(false)
const approvalLoading = ref(false)
const approvalProcess = ref<WfProcessInstance | null>(null)
const approvalRecords = ref<ApprovalRecord[]>([])
const workflowEnabled = ref(false)

const approvalStatusMap: Record<string, { text: string; color: string }> = {
  running: { text: '审批中', color: 'processing' },
  completed: { text: '已完成', color: 'success' },
  cancelled: { text: '已取消', color: 'default' },
}

const approvalActionMap: Record<string, { text: string; color: string }> = {
  approve: { text: '通过', color: 'green' },
  reject: { text: '拒绝', color: 'red' },
  delegate: { text: '委派', color: 'blue' },
  transfer: { text: '转办', color: 'orange' },
}

async function showApprovalStatus() {
  if (!props.id) {
    message.info('请先保存单据后查看审批情况')
    return
  }

  approvalDrawerOpen.value = true
  approvalLoading.value = true
  approvalProcess.value = null
  approvalRecords.value = []

  try {
    const configCode = (props.schema as any).code || ''
    if (!configCode) {
      workflowEnabled.value = false
      return
    }

    // 检查工作流是否启用
    const wfStatus = await getWorkflowStatus(configCode)
    workflowEnabled.value = wfStatus?.enabled || false

    if (!wfStatus?.enabled) return

    // 通过businessKey获取流程实例
    const { requestClient } = await import('#/api/request')
    const processKey = wfStatus.processDefinitionKey

    const instance = await requestClient.get<WfProcessInstance>('/admin-api/bpm/process-instance/get-by-business-key', {
      params: { processDefinitionKey: processKey, businessKey: props.id },
    }).catch(() => null)

    if (instance) {
      approvalProcess.value = instance
      // 获取审批历史
      const history = await requestClient.get<ApprovalRecord[]>('/admin-api/bpm/task/list-by-process-instance-id', {
        params: { processInstanceId: instance.id },
      }).catch(() => [])
      approvalRecords.value = history || []
    }
  } catch (e) {
    console.error('获取审批情况失败:', e)
  } finally {
    approvalLoading.value = false
  }
}

// ========== P2-E: Bill Runtime 状态时间线 ==========
const statusTimelineOpen = ref(false)

function showStatusTimeline() {
  if (!props.id) return
  statusTimelineOpen.value = true
}

// ========== 布局配置功能 ==========
const isLayoutEditMode = ref(false)
const layoutConfig = reactive<Record<string, { width: string; order: number }>>({})
const moduleList = ref<any[]>([])  // 用于拖拽排序的模块列表

// 宽度选项
const widthOptions = [
  { label: '1/4', value: '25%' },
  { label: '1/3', value: '33.33%' },
  { label: '1/2', value: '50%' },
  { label: '2/3', value: '66.66%' },
  { label: '3/4', value: '75%' },
  { label: '100%', value: '100%' },
  { label: '自定义', value: 'custom' },
]

// 自定义宽度输入
const customWidthInput = reactive<Record<string, string>>({})
const showCustomInput = reactive<Record<string, boolean>>({})

function handleWidthChange(moduleId: string, val: any) {
  if (val === 'custom') {
    showCustomInput[moduleId] = true
    customWidthInput[moduleId] = '50'
  } else {
    showCustomInput[moduleId] = false
    setModuleWidth(moduleId, val)
  }
}

function applyCustomWidth(moduleId: string) {
  const val = customWidthInput[moduleId]
  if (val && !isNaN(Number(val)) && Number(val) > 0 && Number(val) <= 100) {
    setModuleWidth(moduleId, `${val}%`)
    showCustomInput[moduleId] = false
  } else {
    message.warning('请输入有效的百分比数值（1-100）')
  }
}

function isCustomWidth(moduleId: string): boolean {
  const w = getModuleWidth(moduleId)
  return !widthOptions.slice(0, -1).some(opt => opt.value === w)
}

function getDisplayWidth(moduleId: string): string {
  const w = getModuleWidth(moduleId)
  const opt = widthOptions.find(o => o.value === w)
  return opt ? opt.value : 'custom'
}

// 初始化布局配置
function initLayoutConfig() {
  const configCode = props.schema.code || 'default'
  const savedConfig = localStorage.getItem(`layout_config_${configCode}`)
  if (savedConfig) {
    Object.assign(layoutConfig, JSON.parse(savedConfig))
  }
  // 初始化模块列表用于拖拽
  moduleList.value = masterModules.value.map((m: any, idx: number) => ({
    ...m,
    _order: layoutConfig[m.id]?.order ?? idx
  })).sort((a: any, b: any) => a._order - b._order)
}

// 获取模块宽度（考虑gap间距）
function getModuleWidth(moduleId: string): string {
  const width = layoutConfig[moduleId]?.width || '100%'
  // 如果是100%，不需要减去gap
  if (width === '100%') return width
  // 对于非100%的宽度，使用calc减去gap的比例部分
  // 例如: 66.67% -> calc(66.67% - 8px), 33.33% -> calc(33.33% - 8px)
  // 这样两个模块加起来就是 100% - 16px，刚好等于容器宽度减去gap
  if (width.endsWith('%')) {
    return `calc(${width} - 8px)`
  }
  return width
}

// 设置模块宽度
function setModuleWidth(moduleId: string, width: string) {
  if (!layoutConfig[moduleId]) {
    layoutConfig[moduleId] = { width: '100%', order: 0 }
  }
  layoutConfig[moduleId].width = width
  saveLayoutConfig()
}

// 保存布局配置
function saveLayoutConfig() {
  const configCode = props.schema.code || 'default'
  // 更新排序
  moduleList.value.forEach((m: any, idx: number) => {
    if (!layoutConfig[m.id]) {
      layoutConfig[m.id] = { width: '100%', order: idx }
    }
    layoutConfig[m.id].order = idx
  })
  localStorage.setItem(`layout_config_${configCode}`, JSON.stringify(layoutConfig))
}

// 重置布局
function resetLayout() {
  const configCode = props.schema.code || 'default'
  localStorage.removeItem(`layout_config_${configCode}`)
  Object.keys(layoutConfig).forEach(key => delete layoutConfig[key])
  initLayoutConfig()
  message.success('布局已重置')
}

// 进入/退出编辑模式
function toggleLayoutEditMode() {
  isLayoutEditMode.value = !isLayoutEditMode.value
  if (!isLayoutEditMode.value) {
    saveLayoutConfig()
    message.success('布局已保存')
  }
}

// 排序后的模块列表
const sortedModules = computed(() => {
  if (isLayoutEditMode.value) {
    return moduleList.value
  }
  return masterModules.value.map((m: any, idx: number) => ({
    ...m,
    _order: layoutConfig[m.id]?.order ?? idx
  })).sort((a: any, b: any) => a._order - b._order)
})

// 初始化
const userStore = useUserStore()

// Ctrl+S 保存快捷键
function handleKeyDown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault()
    if (!effectiveReadonly.value) {
      handleSave()
    }
  }
}

onMounted(async () => {
  initDetailsData()
  initDetailSelection()
  initLayoutConfig()
  await loadAllDetailDictOptions()
  if (props.id) {
    await loadData()
    normalizeDetailValues()
  } else {
    // 新建单据时初始化默认值
    initDefaultValues()
  }
  // 默认激活第一个从表
  if (props.schema.details?.length) {
    activeDetailKey.value = props.schema.details[0].key
  }
  // 注册键盘事件
  window.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
})

// 初始化默认值（新建单据时）
function initDefaultValues() {
  // 遍历所有主表字段
  masterFields.value.forEach((field: any) => {
    // 状态字段默认值为'draft'（制单），与MG-A系统保持一致
    if (field.type === 'status' && masterData[field.field] === undefined) {
      masterData[field.field] = 'draft'
      return
    }

    // 单据号字段自动生成
    if ((field.field === 'billCd' || field.field === 'billNo' || field.field === 'bill_cd') && !masterData[field.field]) {
      masterData[field.field] = generateBillNo()
      return
    }

    // 处理配置的默认值
    if (field.defaultValue !== undefined && field.defaultValue !== '') {
      const value = resolveDefaultValue(field)
      if (value !== undefined) {
        masterData[field.field] = value
      }
    }
  })
}

// 解析默认值
function resolveDefaultValue(field: any): any {
  const { defaultValueType, defaultValue } = field

  // 固定值
  if (defaultValueType === 'fixed' || !defaultValueType) {
    return defaultValue
  }

  // 动态值
  if (defaultValueType === 'dynamic') {
    return resolveDynamicValue(defaultValue, field.type)
  }

  // 表达式
  if (defaultValueType === 'expression') {
    return resolveExpression(defaultValue)
  }

  return defaultValue
}

// 解析动态值
function resolveDynamicValue(value: string, fieldType?: string): any {
  const now = new Date()
  const userInfo = userStore.userInfo as any || {}

  console.log('[initDefaultValues] resolveDynamicValue:', value, 'userInfo:', userInfo)

  switch (value) {
    case '$currentUserId':
      return userInfo.id || ''
    case '$currentUserName':
      return userInfo.nickname || userInfo.username || ''
    case '$currentDeptId':
      return userInfo.deptId || ''
    case '$currentDeptName':
      return userInfo.deptName || ''
    case '$today':
    case '{today}':
      // 日期类型字段返回dayjs对象
      if (fieldType === 'date' || fieldType === 'datetime') {
        return dayjs()
      }
      return now.toISOString().split('T')[0]
    case '$now':
    case '{now}':
      // 日期时间类型字段返回dayjs对象
      if (fieldType === 'date' || fieldType === 'datetime') {
        return dayjs()
      }
      return now.toISOString().replace('T', ' ').substring(0, 19)
    case '$billNo':
    case '$autoNo':
    case '{billNo}':
      return generateBillNo()
    case '{uuid}':
      return crypto.randomUUID().replace(/-/g, '')
    default:
      return value
  }
}

// 生成单据号（YYRK+年月+四位数字）
function generateBillNo(): string {
  const now = new Date()
  const year = String(now.getFullYear()).slice(-2) // 取后两位
  const month = String(now.getMonth() + 1).padStart(2, '0')
  // 生成随机4位数字（实际应从后端获取流水号）
  const seq = String(Math.floor(Math.random() * 10000)).padStart(4, '0')
  return `YYRK${year}${month}${seq}`
}

// 解析表达式
function resolveExpression(expr: string): any {
  if (!expr) return undefined

  // 处理特殊表达式
  if (expr === '{today}') {
    return new Date().toISOString().split('T')[0]
  }
  if (expr === '{now}') {
    return new Date().toISOString().replace('T', ' ').substring(0, 19)
  }
  if (expr === '{uuid}') {
    return crypto.randomUUID().replace(/-/g, '')
  }
  if (expr === '{billNo}') {
    return generateBillNo()
  }

  // 替换字段引用
  let result = expr
  const fieldRefs = expr.match(/\{(\w+)\}/g)
  if (fieldRefs) {
    fieldRefs.forEach(ref => {
      const fieldName = ref.slice(1, -1)
      const value = masterData[fieldName]
      result = result.replace(ref, value ?? '')
    })
  }

  // 尝试计算表达式
  try {
    if (/^[\d\s+\-*/().]+$/.test(result)) {
      return eval(result)
    }
  } catch (e) {
    console.warn('表达式计算失败:', expr, e)
  }

  return result
}

// 初始化从表数据结构
function initDetailsData() {
  props.schema.details?.forEach(detail => {
    detailsData[detail.key] = []
  })
}

// 加载数据
async function loadData() {
  if (!props.id || !props.apiHandler?.get) return

  loading.value = true
  try {
    const res = await props.apiHandler.get(props.id)

    // 填充主表数据
    Object.assign(masterData, res.master || res)

    // 填充从表数据
    props.schema.details?.forEach(detail => {
      const rows = res[detail.key] || res.details?.[detail.key] || []
      // 确保每行都有seqNo
      rows.forEach((row: any, idx: number) => {
        if (!row.seqNo) row.seqNo = (idx + 1) * 10
      })
      detailsData[detail.key] = rows
    })
  } catch (error) {
    console.error('加载数据失败:', error)
    message.error('加载数据失败')
  } finally {
    loading.value = false
  }
}

// 校验从表必填列
function validateDetailRequired(): string | null {
  for (const detail of (props.schema.details || [])) {
    const rows = detailsData[detail.key!] || []
    const requiredCols = detail.columns?.filter(c => c.required) || []
    if (requiredCols.length === 0) continue
    for (let i = 0; i < rows.length; i++) {
      for (const col of requiredCols) {
        const val = rows[i][col.field]
        if (val === undefined || val === null || val === '') {
          return `从表「${detail.title || detail.key}」第${i + 1}行的「${col.title}」为必填项`
        }
      }
    }
  }
  return null
}

// 保存数据（不校验必填，仅保存当前录入内容）
async function handleSave() {
  saving.value = true
  try {
    const saveData = {
      master: { ...masterData },
      details: { ...detailsData },
    }

    if (props.apiHandler?.save) {
      const res = await props.apiHandler.save(saveData)
      message.success('保存成功')
      emit('save', res)
    } else {
      emit('save', saveData)
    }
  } catch (error) {
    console.error('保存失败:', error)
    message.error('保存失败')
  } finally {
    saving.value = false
  }
}

// 取消
function handleCancel() {
  emit('cancel')
}

// ========== 从表行选择 & 操作 ==========
const selectedDetailRows = reactive<Record<string, Set<number>>>({})

// 初始化选择状态
function initDetailSelection() {
  props.schema.details?.forEach(detail => {
    selectedDetailRows[detail.key] = new Set()
  })
}

// 切换行选择
function toggleSelectRow(detailKey: string, index: number) {
  const set = selectedDetailRows[detailKey]
  if (!set) return
  if (set.has(index)) {
    set.delete(index)
  } else {
    set.add(index)
  }
  // 触发响应式更新
  selectedDetailRows[detailKey] = new Set(set)
}

// ========== 复选框拖拽多选 ==========
let _dragSelecting = false
let _dragDetailKey = ''
let _dragTargetState = true // true=选中, false=取消选中

function onCheckboxMouseDown(detailKey: string, index: number, _e: MouseEvent) {
  _dragSelecting = true
  _dragDetailKey = detailKey
  const set = selectedDetailRows[detailKey]
  // 当前行是否已选中 → 拖拽目标状态取反
  _dragTargetState = !(set && set.has(index))
  // 立即应用到当前行
  applyDragSelect(detailKey, index)
}

function onCheckboxMouseEnter(detailKey: string, index: number) {
  if (!_dragSelecting || detailKey !== _dragDetailKey) return
  applyDragSelect(detailKey, index)
}

function applyDragSelect(detailKey: string, index: number) {
  const set = selectedDetailRows[detailKey]
  if (!set) return
  if (_dragTargetState) {
    set.add(index)
  } else {
    set.delete(index)
  }
  selectedDetailRows[detailKey] = new Set(set)
}

function onDocumentMouseUp() {
  _dragSelecting = false
}

onMounted(() => {
  document.addEventListener('mouseup', onDocumentMouseUp)
})
onUnmounted(() => {
  document.removeEventListener('mouseup', onDocumentMouseUp)
})

// 切换全选
function toggleSelectAll(detailKey: string) {
  const rows = detailsData[detailKey]
  const set = selectedDetailRows[detailKey]
  if (!set || !rows) return
  if (set.size === rows.length && rows.length > 0) {
    selectedDetailRows[detailKey] = new Set()
  } else {
    selectedDetailRows[detailKey] = new Set(rows.map((_, i) => i))
  }
}

// 是否全选
function isAllSelected(detailKey: string): boolean {
  const rows = detailsData[detailKey]
  const set = selectedDetailRows[detailKey]
  return !!set && !!rows && rows.length > 0 && set.size === rows.length
}

// 是否半选
function isIndeterminate(detailKey: string): boolean {
  const rows = detailsData[detailKey]
  const set = selectedDetailRows[detailKey]
  return !!set && set.size > 0 && set.size < (rows?.length || 0)
}

// 计算下一个10的倍数序号
function getNextSeqNo(rows: any[]): number {
  const maxSeqNo = rows.reduce((max, row) => Math.max(max, parseInt(row.seqNo) || 0), 0)
  return Math.ceil((maxSeqNo + 1) / 10) * 10
}

// 重新排序所有行序号为10的倍数
function reorderAllSeqNo(rows: any[]) {
  rows.forEach((row, index) => {
    row.seqNo = (index + 1) * 10
  })
}

// 检查行是否有实际内容（排除_id、seqNo等内部字段）
function isRowEmpty(row: Record<string, any>, detail: any): boolean {
  return !detail.columns?.some((col: any) => {
    const val = row[col.field]
    return val !== undefined && val !== null && val !== ''
  })
}

// 添加从表行（支持指定位置插入）
function addDetailRow(detailKey: string, afterIndex?: number) {
  const detail = props.schema.details?.find(d => d.key === detailKey)
  if (!detail) return

  const rows = detailsData[detailKey] || []

  // 如果最后一行是空行，不允许新增
  if (rows.length > 0 && isRowEmpty(rows[rows.length - 1], detail)) return

  const newRow: Record<string, any> = { _id: Date.now() + Math.random() }
  detail.columns?.forEach(col => {
    newRow[col.field] = resolveDefaultValue(col)
  })

  if (afterIndex !== undefined && afterIndex >= 0) {
    const isLastRow = afterIndex === rows.length - 1
    if (isLastRow) {
      newRow.seqNo = getNextSeqNo(rows)
      rows.push(newRow)
    } else {
      const currentSeqNo = parseInt(rows[afterIndex]?.seqNo) || 0
      const nextSeqNo = parseInt(rows[afterIndex + 1]?.seqNo) || 0
      const candidateSeqNo = Math.floor((currentSeqNo + nextSeqNo) / 2)
      if (candidateSeqNo <= currentSeqNo || candidateSeqNo >= nextSeqNo) {
        newRow.seqNo = 0
        rows.splice(afterIndex + 1, 0, newRow)
        reorderAllSeqNo(rows)
      } else {
        newRow.seqNo = candidateSeqNo
        rows.splice(afterIndex + 1, 0, newRow)
      }
    }
  } else {
    newRow.seqNo = getNextSeqNo(rows)
    rows.push(newRow)
  }
  selectedDetailRows[detailKey] = new Set()
}

// 删除从表行
function removeDetailRow(detailKey: string, index: number) {
  detailsData[detailKey].splice(index, 1)
  selectedDetailRows[detailKey] = new Set()
}

// 删除选中的行
function removeSelectedRows(detailKey: string) {
  const set = selectedDetailRows[detailKey]
  if (!set || set.size === 0) return
  // 从后往前删，避免索引偏移
  const indices = Array.from(set).sort((a, b) => b - a)
  indices.forEach(i => {
    detailsData[detailKey].splice(i, 1)
  })
  selectedDetailRows[detailKey] = new Set()
}

// ========== 列宽拖拽调整（前端临时） ==========
const columnWidthOverrides = reactive<Record<string, Record<string, number>>>({})

function handleResizeColumn(width: number, column: any, detailKey: string) {
  if (!column.dataIndex && !column.key) return
  const field = column.dataIndex || column.key
  if (!columnWidthOverrides[detailKey]) columnWidthOverrides[detailKey] = {}
  columnWidthOverrides[detailKey][field] = Math.max(width, 40)
}

// 从表列配置
function getDetailColumns(detailKey: string) {
  const detail = props.schema.details?.find(d => d.key === detailKey)
  if (!detail) return []

  const columns: any[] = []
  const overrides = columnWidthOverrides[detailKey] || {}

  // 可编辑时：前置复选框 / + / - 三列
  if (detail.editable && !effectiveReadonly.value) {
    columns.push(
      { title: 'checkbox', key: '_checkbox', width: 22, align: 'center', fixed: 'left' },
      { title: 'add', key: '_add', width: 18, align: 'center', fixed: 'left' },
      { title: 'remove', key: '_remove', width: 18, align: 'center', fixed: 'left' },
    )
  }

  // 序号列
  columns.push({
    title: '序号',
    dataIndex: 'seqNo',
    key: 'seqNo',
    width: overrides['seqNo'] || 60,
    align: 'center',
    resizable: true,
    minWidth: 40,
    maxWidth: 200,
  })

  // 数据列（过滤隐藏列 + 读取headerAlign/textAlign，默认居中）+ resizable
  detail.columns?.forEach(col => {
    if (col.hidden) return
    columns.push({
      title: col.title,
      dataIndex: col.field,
      key: col.field,
      width: overrides[col.field] || col.width || 150,
      align: col.textAlign || 'center',
      resizable: true,
      minWidth: 40,
      maxWidth: 800,
    })
  })

  return columns
}

// 获取从表配置
function getDetailConfig(detailKey: string) {
  return props.schema.details?.find(d => d.key === detailKey)
}

// 获取从表列的配置对象
function getColConfig(detailKey: string, field: string) {
  return getDetailConfig(detailKey)?.columns?.find(c => c.field === field)
}

// 判断从表列是否只读或禁用
function isColReadonly(detailKey: string, field: string): boolean {
  const col = getColConfig(detailKey, field)
  return !!(col?.readonly || col?.disabled)
}

// ========== 从表列字典选项加载 ==========
// 缓存结构: { detailKey: { field: options[] } }
const detailDictOptions = reactive<Record<string, Record<string, any[]>>>({})

// 预加载所有从表列的选项（字典/业务数据/静态/API）
async function loadAllDetailDictOptions() {
  for (const detail of (props.schema.details || [])) {
    for (const col of (detail.columns || [])) {
      if (!detailDictOptions[detail.key!]) detailDictOptions[detail.key!] = {}
      try {
        // 字典类型（dataSource='dict' 或 type='dict'）
        const dictType = col.dictType || (col.dataSource === 'dict' ? col.dictType : '')
        if (dictType) {
          const opts = await loadDictOptionsList(dictType)
          detailDictOptions[detail.key!][col.field] = opts.map(o => ({ label: o.label, value: o.value }))
        }
        // 业务数据源（优先使用冗余字段，兜底从后端查询配置）
        else if (col.dataSource === 'business' && ((col as any).businessApiUrl || (col as any).businessKey)) {
          let apiUrl = (col as any).businessApiUrl
          let labelField = (col as any).businessLabelField || 'name'
          let valueField = (col as any).businessValueField || 'id'
          // 兜底：旧schema只有businessKey没有冗余URL时，从后端查询
          if (!apiUrl && (col as any).businessKey) {
            try {
              const dsList = await requestClient.get<any[]>('/cm-lowcode/business-datasource/list-by-module')
              const found = (dsList || []).find((d: any) => d.key === (col as any).businessKey)
              if (found) {
                apiUrl = found.apiUrl
                labelField = found.labelField || labelField
                valueField = found.valueField || valueField
              }
            } catch (e) {
              console.warn(`[MasterDetailRenderer] 查询业务数据源配置失败(${(col as any).businessKey}):`, e)
            }
          }
          if (apiUrl) {
            const list = await requestClient.get<any[]>(apiUrl)
            detailDictOptions[detail.key!][col.field] = (list || []).map(item => ({
              label: item[labelField] || item.name || item.id,
              value: item[valueField] ?? item.id,
            }))
          }
        }
        // API 数据源
        else if (col.dataSource === 'api' && (col as any).apiUrl) {
          const list = await requestClient.get<any[]>((col as any).apiUrl)
          detailDictOptions[detail.key!][col.field] = (list || []).map(item => ({
            label: item.name || item.label || item.id,
            value: item.id ?? item.value,
          }))
        }
        // 静态选项（textarea 格式: 值|标签，或 options 数组）
        else if ((col as any).staticOptions) {
          const lines = ((col as any).staticOptions as string).split('\n').filter(Boolean)
          detailDictOptions[detail.key!][col.field] = lines.map(line => {
            const [value, label] = line.split('|')
            return { label: (label || value || '').trim(), value: (value || '').trim() }
          })
        } else if ((col as any).options?.length) {
          detailDictOptions[detail.key!][col.field] = (col as any).options
        }
      } catch (e) {
        console.warn(`[MasterDetailRenderer] 加载列 ${col.field} 选项失败:`, e)
      }
    }
  }
}

// 获取从表列的字典选项
function getColOptions(detailKey: string, field: string): any[] {
  return detailDictOptions[detailKey]?.[field] || []
}

// 规范化从表数据值的类型，使其与选项 value 类型一致（解决 number/string 不匹配导致 select 显示原始值）
function normalizeDetailValues() {
  for (const detail of (props.schema.details || [])) {
    const rows = detailsData[detail.key!] || []
    const optMap = detailDictOptions[detail.key!] || {}
    for (const row of rows) {
      for (const [field, opts] of Object.entries(optMap)) {
        if (!opts?.length || row[field] == null || row[field] === '') continue
        const cur = row[field]
        if (opts.some((o: any) => o.value === cur)) continue
        const match = opts.find((o: any) => String(o.value) === String(cur))
        if (match) row[field] = match.value
      }
    }
  }
}

// 判断从表是否有合计列
function hasSummaryColumns(detailKey: string): boolean {
  const detail = getDetailConfig(detailKey)
  return !!detail?.columns?.some(col => col.summaryFormula)
}

// 计算合计值（无数据或无输入时显示0）
function getSummaryValue(detailKey: string, field: string, formula: string): string {
  const rows = detailsData[detailKey] || []
  const values = rows.map(r => parseFloat(r[field]) || 0)
  const len = values.length
  switch (formula) {
    case 'SUM': return len === 0 ? '0' : values.reduce((a, b) => a + b, 0).toFixed(2)
    case 'AVG': return len === 0 ? '0' : (values.reduce((a, b) => a + b, 0) / len).toFixed(2)
    case 'COUNT': return String(len)
    case 'MAX': return len === 0 ? '0' : Math.max(...values).toFixed(2)
    case 'MIN': return len === 0 ? '0' : Math.min(...values).toFixed(2)
    default: return ''
  }
}

// 获取合计行前置操作列数量（checkbox + add + remove + 序号）
function getSummaryPrefixCount(detailKey: string): number {
  const detail = getDetailConfig(detailKey)
  let count = 1 // 序号列
  if (detail?.editable && !effectiveReadonly.value) count += 3 // checkbox + add + remove
  return count
}

// ========== 合计行固定底部：spacer 行方案 ==========
const detailsSectionRef = ref<HTMLElement | null>(null)
let _syncing = false

function syncDetailTableHeight() {
  if (_syncing) return
  _syncing = true
  try {
    const el = detailsSectionRef.value
    if (!el) return
    // 减去 tabs-nav(~46px) + 上下间距(~4px)
    const available = el.clientHeight - 50
    const h = Math.max(available, 120)

    el.querySelectorAll('.ant-table-content').forEach((node) => {
      const htmlNode = node as HTMLElement
      // 给容器固定高度 + 可滚动
      htmlNode.style.height = h + 'px'
      htmlNode.style.overflowY = 'auto'

      const table = htmlNode.querySelector('table') as HTMLTableElement | null
      if (!table) return
      const tbody = table.querySelector('tbody')
      const tfoot = table.querySelector('tfoot')
      if (!tbody) return

      // 没有合计行则清理 spacer 并跳过
      let spacerTbody = table.querySelector('.spacer-tbody') as HTMLElement | null
      if (!tfoot) {
        spacerTbody?.remove()
        return
      }

      // 创建或复用独立的 spacer tbody（不干扰 Vue 管理的主 tbody）
      if (!spacerTbody) {
        spacerTbody = document.createElement('tbody')
        spacerTbody.className = 'spacer-tbody'
        const tr = document.createElement('tr')
        const td = document.createElement('td')
        td.colSpan = 999
        td.style.cssText = 'padding:0;border:none;background:transparent;pointer-events:none'
        tr.appendChild(td)
        spacerTbody.appendChild(tr)
        table.insertBefore(spacerTbody, tfoot)
      }

      // 计算剩余空间
      const spacerTd = spacerTbody.querySelector('td') as HTMLElement
      spacerTd.style.height = '0px' // 先归零再测量
      const tableH = table.offsetHeight
      const remaining = h - tableH
      spacerTd.style.height = (remaining > 1 ? remaining : 0) + 'px'
    })
  } finally {
    _syncing = false
  }
}

let _resizeObs: ResizeObserver | null = null

onMounted(() => {
  nextTick(() => {
    syncDetailTableHeight()
    const el = detailsSectionRef.value
    if (el) {
      _resizeObs = new ResizeObserver(() => syncDetailTableHeight())
      _resizeObs.observe(el)
    }
  })
})
onUnmounted(() => {
  _resizeObs?.disconnect()
})

// tab 切换或数据行增减时重新计算 spacer
watch(activeDetailKey, () => nextTick(() => syncDetailTableHeight()))
watch(() => {
  // 监听每个从表的行数变化
  const counts: number[] = []
  for (const key in detailsData) {
    counts.push(detailsData[key]?.length || 0)
  }
  return counts.join(',')
}, () => nextTick(() => syncDetailTableHeight()))

</script>

<template>
  <a-spin :spinning="loading">
    <div class="master-detail-renderer">
      <!-- 顶部工具栏 -->
      <div class="top-toolbar">
        <div class="toolbar-left">
          <!-- P2-D: 状态标签 -->
          <a-tag
            v-if="brEnabled && br?.loaded.value && currentStatus !== undefined && currentStatus !== null"
            :color="br.getStatusColor(currentStatus)"
            class="status-tag"
          >
            {{ br.getStatusLabel(currentStatus) }}
          </a-tag>

          <!-- P2-D: Bill Runtime 状态动作按钮 -->
          <template v-if="brEnabled && br?.loaded.value && currentStatus !== undefined">
            <a-button
              v-for="btn in visibleBrActions"
              :key="btn.name"
              :type="btn.dangerLevel === 'danger' ? 'default' : 'primary'"
              :danger="btn.dangerLevel === 'danger'"
              class="br-action-btn"
              @click="handleBrAction(btn)"
            >
              {{ btn.label }}
            </a-button>
          </template>

          <!-- 非 BR 模式且可编辑时保留原提交按钮 -->
          <a-button v-if="!brEnabled && !effectiveReadonly" type="primary" class="submit-btn" @click="handleSubmit">
            <template #icon><IconifyIcon icon="lucide:arrow-up-left" /></template>
            提交
          </a-button>

          <a-button v-if="brEnabled" :disabled="!props.id" @click="showStatusTimeline">
            <template #icon><IconifyIcon icon="lucide:clock" /></template>
            状态记录
          </a-button>
          <a-button v-else @click="showApprovalStatus">
            <template #icon><IconifyIcon icon="lucide:file-check" /></template>
            审批情况
          </a-button>
        </div>
        <div class="toolbar-right">
          <a-dropdown placement="bottomRight">
            <a-button type="text" class="settings-btn">
              <IconifyIcon icon="lucide:settings" />
            </a-button>
            <template #overlay>
              <a-menu>
                <a-menu-item key="button-config" @click="showButtonConfig = true">
                  <IconifyIcon icon="lucide:layout-grid" /> 按钮配置
                </a-menu-item>
                <a-menu-item key="open-designer" @click="openDesigner">
                  <IconifyIcon icon="lucide:settings-2" /> 打开配置中心
                </a-menu-item>
                <a-menu-item key="refresh" @click="refreshConfig">
                  <IconifyIcon icon="lucide:refresh-cw" /> 刷新配置
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
          <a-button v-if="showDeleteButton" danger @click="handleDelete">
            <template #icon><IconifyIcon icon="lucide:trash-2" /></template>
            删除
          </a-button>
          <a-button v-if="!effectiveReadonly" type="primary" :loading="saving" @click="handleSave">
            <template #icon><IconifyIcon icon="lucide:save" /></template>
            保存
          </a-button>
          <a-button @click="handleCancel">
            <template #icon><IconifyIcon icon="lucide:corner-up-left" /></template>
            返回
          </a-button>
        </div>
      </div>

      <!-- 主表区域 - 模块化布局 -->
      <div class="master-section">
        <!-- 编辑模式工具栏 -->
        <div v-if="isLayoutEditMode" class="layout-edit-toolbar">
          <a-button size="small" @click="resetLayout">
            <IconifyIcon icon="lucide:rotate-ccw" /> 重置布局
          </a-button>
          <a-button type="primary" size="small" @click="toggleLayoutEditMode">
            <IconifyIcon icon="lucide:check" /> 完成编辑
          </a-button>
        </div>

        <!-- 模块容器 -->
        <div class="modules-container" :class="{ 'edit-mode': isLayoutEditMode }">
          <VueDraggable
            v-if="isLayoutEditMode"
            v-model="moduleList"
            :animation="200"
            handle=".module-drag-handle"
            item-key="id"
            class="modules-grid"
            @end="saveLayoutConfig"
          >
            <template #item="{ element: module }">
              <div
                v-if="!module.isSpacer"
                class="module-wrapper"
                :style="{ width: getModuleWidth(module.id) }"
              >
                <div class="module-card editing">
                  <div class="module-header">
                    <span class="module-drag-handle"><IconifyIcon icon="lucide:grip-vertical" /></span>
                    <span class="module-title">{{ module.name }}</span>
                    <div class="module-actions">
                      <a-select
                        :value="getDisplayWidth(module.id)"
                        size="small"
                        style="width: 80px"
                        @change="(val: any) => handleWidthChange(module.id, val)"
                      >
                        <a-select-option v-for="opt in widthOptions" :key="opt.value" :value="opt.value">
                          {{ opt.label }}
                        </a-select-option>
                      </a-select>
                      <template v-if="showCustomInput[module.id]">
                        <a-input-number
                          v-model:value="customWidthInput[module.id]"
                          size="small"
                          :min="1"
                          :max="100"
                          style="width: 60px"
                          placeholder="%"
                        />
                        <a-button size="small" type="primary" @click="applyCustomWidth(module.id)">
                          <IconifyIcon icon="lucide:check" />
                        </a-button>
                      </template>
                      <span v-else-if="isCustomWidth(module.id)" class="custom-width-label">
                        {{ getModuleWidth(module.id) }}
                      </span>
                    </div>
                  </div>
                  <div class="module-content placeholder">
                    <IconifyIcon icon="lucide:layout" /> 拖拽调整位置
                  </div>
                </div>
              </div>
            </template>
          </VueDraggable>

          <!-- 正常渲染模式 -->
          <template v-else>
            <div
              v-for="module in sortedModules"
              :key="module.id"
              v-show="!module.isSpacer"
              class="module-wrapper"
              :style="{ width: getModuleWidth(module.id) }"
            >
              <div class="module-card">
                <div class="module-header">
                  <span class="module-title">{{ module.name }}</span>
                  <a-tooltip title="布局设置">
                    <a-button type="text" size="small" class="layout-btn" @click="toggleLayoutEditMode">
                      <IconifyIcon icon="lucide:settings" />
                    </a-button>
                  </a-tooltip>
                </div>
                <div class="module-content">
                  <FormRenderer
                    :ref="setMasterFormRef(module.id)"
                    :schema="{
                      type: 'form',
                      layout: schema.master?.layout,
                      fields: module.fields || [],
                    }"
                    v-model="masterData"
                    :readonly="effectiveReadonly"
                  >
                    <template #footer><span></span></template>
                  </FormRenderer>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>

      <!-- 从表区域 -->
      <div ref="detailsSectionRef" class="details-section">
        <a-tabs v-model:activeKey="activeDetailKey" type="card">
          <a-tab-pane
            v-for="detail in schema.details"
            :key="detail.key"
            :tab="detail.title"
          >
            <!-- 从表表格 -->
            <a-table
              :columns="getDetailColumns(detail.key)"
              :data-source="detailsData[detail.key]"
              :pagination="false"
              :row-key="(record: any) => record._id || record.id"
              size="small"
              :scroll="{ x: 'max-content' }"
              class="detail-table"
              @resizeColumn="(w: number, col: any) => handleResizeColumn(w, col, detail.key)"
            >
              <!-- 表头自定义渲染 -->
              <template #headerCell="{ column }">
                <template v-if="column.key === '_checkbox'">
                  <a-checkbox
                    :checked="isAllSelected(detail.key)"
                    :indeterminate="isIndeterminate(detail.key)"
                    @change="toggleSelectAll(detail.key)"
                  />
                </template>
                <template v-else-if="column.key === '_add'">
                  <span class="op-header-btn" title="添加行" @click="addDetailRow(detail.key)">
                    <IconifyIcon icon="lucide:plus" />
                  </span>
                </template>
                <template v-else-if="column.key === '_remove'">
                  <span
                    class="op-header-btn"
                    :class="{ disabled: !selectedDetailRows[detail.key]?.size }"
                    title="删除选中行"
                    @click="removeSelectedRows(detail.key)"
                  >
                    <IconifyIcon icon="lucide:minus" />
                  </span>
                </template>
                <!-- 数据列：必填列显示红色星号 -->
                <template v-else-if="column.dataIndex && getDetailConfig(detail.key)?.columns?.find(c => c.field === column.dataIndex)?.required">
                  <span class="required-mark">*</span>{{ column.title }}
                </template>
              </template>

              <template #bodyCell="{ column, record, index }">
                <!-- 复选框列（支持拖拽多选） -->
                <template v-if="column.key === '_checkbox'">
                  <div
                    class="checkbox-drag-area"
                    @mousedown.prevent="onCheckboxMouseDown(detail.key!, index, $event)"
                    @mouseenter="onCheckboxMouseEnter(detail.key!, index)"
                  >
                    <a-checkbox
                      :checked="selectedDetailRows[detail.key!]?.has(index)"
                    />
                  </div>
                </template>

                <!-- + 添加行列 -->
                <template v-else-if="column.key === '_add'">
                  <span class="op-cell-btn add" title="在此行后插入" @click="addDetailRow(detail.key, index)">
                    <IconifyIcon icon="lucide:plus" />
                  </span>
                </template>

                <!-- - 删除行列 -->
                <template v-else-if="column.key === '_remove'">
                  <span class="op-cell-btn remove" title="删除此行" @click="removeDetailRow(detail.key, index)">
                    <IconifyIcon icon="lucide:minus" />
                  </span>
                </template>

                <!-- 可编辑单元格（支持 readonly/disabled） -->
                <template v-else-if="detail.editable && !effectiveReadonly && column.dataIndex">
                  <template v-if="isColReadonly(detail.key!, column.dataIndex)">
                    <span class="cell-readonly">{{ record[column.dataIndex] }}</span>
                  </template>
                  <template v-else>
                    <a-input
                      v-if="getColConfig(detail.key!, column.dataIndex)?.type === 'input'"
                      v-model:value="record[column.dataIndex]"
                      size="small"
                    />
                    <a-textarea
                      v-else-if="getColConfig(detail.key!, column.dataIndex)?.type === 'textarea'"
                      v-model:value="record[column.dataIndex]"
                      size="small"
                      :auto-size="{ minRows: 1, maxRows: 3 }"
                    />
                    <a-input-number
                      v-else-if="['inputNumber', 'number', 'money', 'percent'].includes(getColConfig(detail.key!, column.dataIndex)?.type || '')"
                      v-model:value="record[column.dataIndex]"
                      size="small"
                      style="width: 100%"
                      :precision="getColConfig(detail.key!, column.dataIndex)?.type === 'money' ? 2 : undefined"
                      :min="getColConfig(detail.key!, column.dataIndex)?.type === 'percent' ? 0 : undefined"
                      :max="getColConfig(detail.key!, column.dataIndex)?.type === 'percent' ? 100 : undefined"
                    />
                    <a-select
                      v-else-if="['select', 'dict', 'inputSelect'].includes(getColConfig(detail.key!, column.dataIndex)?.type || '') || ['business', 'dict', 'api', 'static'].includes(getColConfig(detail.key!, column.dataIndex)?.dataSource || '')"
                      v-model:value="record[column.dataIndex]"
                      :options="getColOptions(detail.key!, column.dataIndex)"
                      size="small"
                      style="width: 100%"
                      show-search
                      :filter-option="(input: string, option: any) => (option?.label || '').toLowerCase().includes(input.toLowerCase())"
                      allow-clear
                      placeholder="请选择"
                    />
                    <a-select
                      v-else-if="getColConfig(detail.key!, column.dataIndex)?.type === 'multiSelect'"
                      v-model:value="record[column.dataIndex]"
                      :options="getColOptions(detail.key!, column.dataIndex)"
                      mode="multiple"
                      size="small"
                      style="width: 100%"
                      show-search
                      :filter-option="(input: string, option: any) => (option?.label || '').toLowerCase().includes(input.toLowerCase())"
                      allow-clear
                      placeholder="请选择"
                    />
                    <a-date-picker
                      v-else-if="['date', 'inputDate'].includes(getColConfig(detail.key!, column.dataIndex)?.type || '')"
                      :value="record[column.dataIndex] ? dayjs(record[column.dataIndex]) : undefined"
                      size="small"
                      style="width: 100%"
                      value-format="YYYY-MM-DD"
                      @update:value="(val: any) => record[column.dataIndex] = val ? (typeof val === 'string' ? val : val.format('YYYY-MM-DD')) : undefined"
                    />
                    <a-date-picker
                      v-else-if="getColConfig(detail.key!, column.dataIndex)?.type === 'datetime'"
                      :value="record[column.dataIndex] ? dayjs(record[column.dataIndex]) : undefined"
                      :show-time="true"
                      size="small"
                      style="width: 100%"
                      value-format="YYYY-MM-DD HH:mm:ss"
                      @update:value="(val: any) => record[column.dataIndex] = val ? (typeof val === 'string' ? val : val.format('YYYY-MM-DD HH:mm:ss')) : undefined"
                    />
                    <a-checkbox
                      v-else-if="getColConfig(detail.key!, column.dataIndex)?.type === 'switch'"
                      :checked="!!record[column.dataIndex]"
                      @update:checked="(val: boolean) => record[column.dataIndex] = val"
                    />
                    <ImageCell
                      v-else-if="['uploadImage', 'image'].includes(getColConfig(detail.key!, column.dataIndex)?.type || '')"
                      :value="record[column.dataIndex]"
                      @update:value="(val: string) => record[column.dataIndex] = val"
                    />
                    <span v-else>{{ record[column.dataIndex] }}</span>
                  </template>
                </template>
              </template>

              <template #emptyText>
                <div class="detail-empty">
                  <span>暂无数据，</span>
                  <a v-if="detail.editable && !effectiveReadonly" @click="addDetailRow(detail.key)">点击添加</a>
                </div>
              </template>

              <!-- 合计行（固定底部） -->
              <template v-if="hasSummaryColumns(detail.key)" #summary>
                <ATableSummary>
                  <ATableSummaryRow class="summary-row">
                    <ATableSummaryCell
                      :index="0"
                      :col-span="getSummaryPrefixCount(detail.key)"
                      align="center"
                    >
                      <span class="summary-label">合计</span>
                    </ATableSummaryCell>
                    <template v-for="(col, colIdx) in (getDetailConfig(detail.key)?.columns || [])" :key="col.field">
                      <ATableSummaryCell :index="getSummaryPrefixCount(detail.key) + colIdx" align="center">
                        <span v-if="col.summaryFormula" class="summary-value">
                          {{ getSummaryValue(detail.key, col.field, col.summaryFormula) }}
                        </span>
                      </ATableSummaryCell>
                    </template>
                  </ATableSummaryRow>
                </ATableSummary>
              </template>
            </a-table>
          </a-tab-pane>
        </a-tabs>
      </div>

    </div>
  </a-spin>

  <!-- P2-E: Bill Runtime 状态时间线抽屉 -->
  <a-drawer
    v-model:open="statusTimelineOpen"
    title="状态变更记录"
    :width="480"
    placement="right"
    :destroyOnClose="true"
  >
    <BillStatusTimeline
      v-if="props.billRuntimeConfigCode && props.id"
      :config-code="props.billRuntimeConfigCode"
      :bill-id="props.id"
    />
  </a-drawer>

  <!-- 审批情况抽屉 -->
  <a-drawer
    v-model:open="approvalDrawerOpen"
    title="审批情况"
    :width="480"
    placement="right"
  >
    <a-spin :spinning="approvalLoading">
      <template v-if="!workflowEnabled">
        <a-empty description="此单据未启用工作流审批" />
      </template>
      <template v-else-if="!approvalProcess">
        <a-empty description="暂无审批记录（流程未发起）" />
      </template>
      <template v-else>
        <a-descriptions :column="1" bordered size="small" style="margin-bottom: 20px">
          <a-descriptions-item label="流程名称">{{ approvalProcess.processDefinitionName || '-' }}</a-descriptions-item>
          <a-descriptions-item label="流程状态">
            <a-tag :color="approvalStatusMap[approvalProcess.status]?.color || 'default'">
              {{ approvalStatusMap[approvalProcess.status]?.text || approvalProcess.status }}
            </a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="发起时间">{{ approvalProcess.startTime || '-' }}</a-descriptions-item>
          <a-descriptions-item v-if="approvalProcess.endTime" label="结束时间">{{ approvalProcess.endTime }}</a-descriptions-item>
        </a-descriptions>

        <div style="font-weight: 500; margin-bottom: 12px; font-size: 14px">审批记录</div>
        <a-timeline v-if="approvalRecords.length">
          <a-timeline-item
            v-for="record in approvalRecords"
            :key="record.id"
            :color="approvalActionMap[record.action]?.color || 'blue'"
          >
            <div style="font-weight: 500">{{ record.taskName }}</div>
            <div style="color: #666; font-size: 12px; margin-top: 4px">
              <span>{{ record.assigneeName || record.assignee }}</span>
              <a-tag :color="approvalActionMap[record.action]?.color || 'default'" size="small" style="margin-left: 8px">
                {{ approvalActionMap[record.action]?.text || record.action }}
              </a-tag>
            </div>
            <div v-if="record.comment" style="color: #999; font-size: 12px; margin-top: 4px">
              {{ record.comment }}
            </div>
            <div style="color: #bbb; font-size: 11px; margin-top: 2px">{{ record.createTime }}</div>
          </a-timeline-item>
        </a-timeline>
        <a-empty v-else description="暂无审批记录" :image-style="{ height: '40px' }" />
      </template>
    </a-spin>
  </a-drawer>

  <!-- 按钮配置弹窗 -->
  <ButtonConfigModal
    v-model:open="showButtonConfig"
    :config-code="(schema as any).code"
  />
</template>

<style scoped lang="scss">
.master-detail-renderer {
  padding: 16px;
  background: var(--component-background, #fff);
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  height: calc(100vh - 120px);
  overflow: hidden;
}

// 顶部工具栏
.top-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  margin-bottom: 16px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 6px;

  .toolbar-left {
    display: flex;
    gap: 8px;
    align-items: center;

    .status-tag {
      font-size: 13px;
      font-weight: 500;
      margin-right: 4px;
    }

    .submit-btn {
      background: #fa8c16;
      border-color: #fa8c16;
      &:hover {
        background: #ffa940;
        border-color: #ffa940;
      }
    }
  }

  .toolbar-right {
    display: flex;
    gap: 8px;
    align-items: center;

    .settings-btn {
      color: #666;
      &:hover {
        color: #1890ff;
      }
    }
  }
}

.master-section {
  margin-bottom: 24px;
  flex-shrink: 0;
  overflow: auto;
}

// 布局编辑工具栏
.layout-edit-toolbar {
  display: flex;
  gap: 8px;
  padding: 12px 16px;
  background: #e6f7ff;
  border: 1px dashed #1890ff;
  border-radius: 6px;
  margin-bottom: 12px;
}

// 模块容器
.modules-container {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;

  &.edit-mode {
    background: #f5f5f5;
    padding: 16px;
    border-radius: 6px;
    border: 2px dashed #d9d9d9;
  }
}

.modules-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  width: 100%;
}

.module-wrapper {
  flex-shrink: 0;
  box-sizing: border-box;
}

.module-card {
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  overflow: hidden;

  &.editing {
    border: 2px dashed #1890ff;
    background: #fafafa;
  }
}

.module-header {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  background: linear-gradient(135deg, #f0f5ff 0%, #e6f7ff 100%);
  border-bottom: 1px solid #e8e8e8;
  gap: 8px;
}

.module-drag-handle {
  cursor: move;
  color: #999;
  &:hover {
    color: #1890ff;
  }
}

.module-title {
  flex: 1;
  font-weight: 500;
  font-size: 14px;
  color: #1890ff;
}

.module-actions {
  display: flex;
  gap: 4px;
}

.layout-btn {
  opacity: 0.6;
  &:hover {
    opacity: 1;
  }
}

.module-content {
  padding: 16px;

  &.placeholder {
    min-height: 80px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #999;
    gap: 8px;
  }
}

.details-section {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  :deep(.ant-tabs) {
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  :deep(.ant-tabs-content) {
    flex: 1;
  }
  :deep(.ant-tabs-tabpane) {
    height: 100%;
  }
}

// 操作列按钮样式（表头 +/-）
.op-header-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: 1px solid #d9d9d9;
  border-radius: 2px;
  cursor: pointer;
  color: #595959;
  font-size: 13px;
  font-weight: 700;
  background: #fff;
  transition: all 0.2s;
  &:hover {
    color: #1890ff;
    border-color: #1890ff;
  }
  &.disabled {
    color: #d9d9d9;
    border-color: #e8e8e8;
    background: #f5f5f5;
    cursor: not-allowed;
  }
}

// 复选框拖拽区域
.checkbox-drag-area {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  margin: 0 auto;
  cursor: pointer;
  user-select: none;
}

// 子表复选框样式：与操作按钮对齐
:deep(.ant-table) .ant-checkbox-inner {
  width: 22px;
  height: 22px;
  border-radius: 0;
  border-width: 2px;
  &::after {
    left: 28%;
    top: 48%;
    width: 6px;
    height: 11px;
  }
}
// indeterminate 半选状态：蓝色填满整个方块
:deep(.ant-table) .ant-checkbox-indeterminate .ant-checkbox-inner::after {
  width: 100%;
  height: 100%;
  top: 0;
  left: 0;
  transform: none;
  border-radius: 0;
  background-color: #1677ff;
}

// 操作列按钮样式（单元格 +/-）
.op-cell-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: 1px solid #d9d9d9;
  border-radius: 2px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 700;
  background: #fff;
  transition: all 0.2s;
  &.add {
    color: #595959;
    &:hover { color: #1890ff; border-color: #1890ff; }
  }
  &.remove {
    color: #595959;
    &:hover { color: #ff4d4f; border-color: #ff4d4f; }
  }
}

// 空数据提示
.detail-empty {
  padding: 8px 0;
  color: #999;
  a {
    color: #1890ff;
    cursor: pointer;
    &:hover { text-decoration: underline; }
  }
}

// 子表样式
.detail-table {
  // 操作列紧凑
  :deep(.ant-table-cell) {
    &:nth-child(1),
    &:nth-child(2),
    &:nth-child(3) {
      padding: 4px 2px !important;
    }
  }
  // 输入框文本对齐继承列的align设置
  :deep(.ant-table-cell) {
    .ant-input,
    .ant-input-number-input {
      text-align: inherit;
    }
  }
  // 数据行固定行高30px + 竖向边框
  :deep(.ant-table) {
    .ant-table-tbody > tr > td {
      height: 30px;
      padding: 0 8px !important;
      border-right: 1px solid #f0f0f0;
      &:last-child {
        border-right: none;
      }
    }
    // 表头去掉竖向边框，保留底部横线
    .ant-table-thead > tr > th {
      border-right: none !important;
    }
    // 必填列红色星号
    .required-mark {
      color: #ff4d4f;
      margin-right: 2px;
      font-weight: bold;
    }
    // 只读/禁用单元格
    .cell-readonly {
      color: #999;
      cursor: not-allowed;
    }
  }
  // 让表格内容区域可垂直滚动
  :deep(.ant-table-content) {
    overflow-y: auto !important;
  }
  // 表头 sticky 吸顶
  :deep(.ant-table-thead) {
    position: sticky;
    top: 0;
    z-index: 5;
    th {
      background: #fafafa !important;
      position: relative;
    }
    // 列拖拽调整手柄
    .ant-table-column-resize-handle {
      position: absolute;
      top: 0;
      right: -3px;
      bottom: 0;
      width: 6px;
      cursor: col-resize;
      z-index: 1;
      &:hover,
      &:active {
        background: rgba(24, 144, 255, 0.2);
      }
    }
  }
  // 合计行 tfoot sticky 吸底，固定行高25px
  :deep(.ant-table-summary) {
    position: sticky;
    bottom: 0;
    z-index: 5;
    td {
      height: 25px;
      padding: 0 8px !important;
      background: #fafafa !important;
      border-right: 1px solid #f0f0f0;
      border-top: 2px solid #e0e0e0;
      &:last-child { border-right: none; }
    }
  }
}

// 合计行样式
.summary-label {
  color: #333;
  font-weight: 700;
  font-size: 13px;
}

.summary-value {
  color: #1890ff;
  font-weight: 700;
  font-size: 13px;
}

.footer-section {
  padding-top: 16px;
  border-top: 1px solid var(--border-color, #e8e8e8);
  text-align: center;
}

// ========== 统一按钮样式 ==========
// 按钮圆角
:deep(.ant-btn) {
  border-radius: 2px !important;
}

// 保存按钮 - 绿色（新建、保存、发布等）
:deep(.ant-btn-primary) {
  color: #52c41a !important;
  border-color: #52c41a !important;
  background: transparent !important;
  background-color: transparent !important;
  &:hover, &:focus {
    color: #73d13d !important;
    border-color: #73d13d !important;
    background: rgba(82, 196, 26, 0.06) !important;
    background-color: rgba(82, 196, 26, 0.06) !important;
  }
}

// 提交按钮 - 灰色
:deep(.submit-btn) {
  color: #595959 !important;
  border-color: #d9d9d9 !important;
  background: transparent !important;
  background-color: transparent !important;
  &:hover, &:focus {
    color: #1890ff !important;
    border-color: #1890ff !important;
    background: rgba(24, 144, 255, 0.06) !important;
    background-color: rgba(24, 144, 255, 0.06) !important;
  }
}

// 默认按钮 - 灰色
:deep(.ant-btn-default) {
  color: #595959 !important;
  border-color: #d9d9d9 !important;
  background: transparent !important;
  background-color: transparent !important;
  &:hover, &:focus {
    color: #1890ff !important;
    border-color: #1890ff !important;
    background: rgba(24, 144, 255, 0.06) !important;
    background-color: rgba(24, 144, 255, 0.06) !important;
  }
}

// 危险按钮 - 红色
:deep(.ant-btn-dangerous),
:deep(.ant-btn-danger) {
  color: #ff4d4f !important;
  border-color: #ff4d4f !important;
  background: transparent !important;
  background-color: transparent !important;
  &:hover, &:focus {
    color: #ff7875 !important;
    border-color: #ff7875 !important;
    background: rgba(255, 77, 79, 0.06) !important;
    background-color: rgba(255, 77, 79, 0.06) !important;
  }
}

// 链接按钮 - 蓝色
:deep(.ant-btn-link) {
  color: #1890ff !important;
  background: transparent !important;
  &:hover, &:focus {
    color: #40a9ff !important;
  }
}

// 文本按钮 - 透明
:deep(.ant-btn-text) {
  background: transparent !important;
  background-color: transparent !important;
}

// ========== 子表单元格无边框样式 ==========
.details-section {
  :deep(.ant-table-cell) {
    .ant-input,
    .ant-input-number,
    .ant-select .ant-select-selector,
    .ant-picker {
      border: none !important;
      box-shadow: none !important;
      background: transparent !important;
    }
    .ant-input-number {
      background: transparent !important;
    }
    .ant-input:focus,
    .ant-input-number-focused,
    .ant-select-focused .ant-select-selector {
      border: none !important;
      box-shadow: none !important;
    }
  }
}
</style>
