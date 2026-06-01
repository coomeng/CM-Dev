<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 列表渲染器
 * 根据Schema动态渲染列表页面
 */
import { ref, reactive, computed, onMounted, h } from 'vue'
import { message, Modal, Space, Tag } from 'ant-design-vue'
import { useRouter } from 'vue-router'
import { IconifyIcon } from '@vben/icons'
import DynamicField from './components/DynamicField.vue'
import ExcelImportDialog from './components/ExcelImportDialog.vue'
import OperationLogDrawer from './components/OperationLogDrawer.vue'
import VersionDiffDrawer from './components/VersionDiffDrawer.vue'
import DashboardRenderer from './components/DashboardRenderer.vue'
import PrintPreview from './components/PrintPreview.vue'
import { exportExcel, downloadTemplate } from '../shared/api/excelApi'
import { getPermissions } from '../shared/api/lowcodeApi'
import { preloadDict, getDictLabelSync, getDictColorType } from '../shared/utils/dictUtil'
import type { PermissionCheckResult } from '../shared/api/lowcodeApi'
import type { ListSchema, QueryFieldSchema, TableColumnSchema, ActionButtonSchema } from '../shared/types/list'
import { useBillRuntime } from '#/composables/useBillRuntime'

defineOptions({ name: 'CmLowcodeListRenderer' })

const props = withDefaults(defineProps<{
  schema: ListSchema
  configCode?: string
  configId?: number | string
  apiHandler?: {
    list: (params: any) => Promise<{ list: any[]; total: number }>
    delete?: (id: string) => Promise<void>
    export?: (params: any) => Promise<void>
  }
  billRuntimeConfigCode?: string
}>(), {})

// Excel导入对话框
const importDialogVisible = ref(false)
// 操作日志抽屉
const logDrawerVisible = ref(false)
// 版本对比抽屉
const versionDiffVisible = ref(false)
// 仪表盘显示
const dashboardVisible = ref(false)
// 打印预览
const printVisible = ref(false)
const printRow = ref<any>(null)

const emit = defineEmits<{
  (e: 'action', action: ActionButtonSchema, row?: any): void
  (e: 'rowClick', row: any): void
  (e: 'rowDblclick', row: any): void
}>()

const router = useRouter()

// 查询参数
const queryParams = reactive<Record<string, any>>({
  pageNo: 1,
  pageSize: (props.schema.table?.pagination as any)?.pageSize || 50,
})

// 表格数据
const tableData = ref<any[]>([])
const total = ref(0)
const loading = ref(false)

// 选中的行
const selectedRowKeys = ref<any[]>([])
const selectedRows = ref<any[]>([])

// 当前活动行（单击选中高亮）
const activeRow = ref<any>(null)

// 权限
const permissions = ref<PermissionCheckResult>({
  canView: true, canCreate: true, canEdit: true,
  canDelete: true, canExport: true,
  hiddenFields: [], readonlyFields: [], disabledButtons: [],
})

// P2-C: Bill Runtime 状态按钮集成（仅当传入 billRuntimeConfigCode 时启用）
const br = props.billRuntimeConfigCode
  ? useBillRuntime(props.billRuntimeConfigCode)
  : null
const brEnabled = !!br

/** 根据行 status 计算该行可见的 Bill Runtime 状态按钮 */
function getBillRuntimeRowButtons(row: any): Array<{ key: string; label: string; _actionName: string; _dangerLevel?: string }> {
  if (!br?.loaded.value || !br.definition.value) return []
  const currentStatus = row?.status
  if (currentStatus === undefined || currentStatus === null) return []
  const def = br.definition.value
  return def.actions
    .filter(action => br.isActionVisible(action.name, currentStatus))
    .map(action => ({
      key: `br-${action.name}`,
      label: action.label,
      _actionName: action.name,
      _dangerLevel: action.dangerLevel,
    }))
}

/** Bill Runtime 状态按钮样式 */
function getBrButtonClass(btn: any): string {
  const classes = ['row-action-btn']
  if (btn._dangerLevel === 'danger') {
    classes.push('row-btn-delete')
  } else {
    switch (btn._actionName) {
      case 'submit': classes.push('row-btn-view'); break
      case 'approve': classes.push('row-btn-edit'); break
      case 'revoke': classes.push('row-btn-warning'); break
      default: classes.push('row-btn-view'); break
    }
  }
  return classes.join(' ')
}

/** 处理 Bill Runtime 状态按钮点击 */
async function handleBillRuntimeAction(btn: any, row: any) {
  if (!br) return
  await br.executeAction(btn._actionName, row, {
    onSuccess: () => loadData(),
  })
}

// 初始化
onMounted(async () => {
  preloadDict()
  initQueryParams()
  if (props.configCode) {
    try {
      permissions.value = await getPermissions(props.configCode)
    } catch (_) { /* 权限加载失败时使用默认值（全部允许） */ }
  }
  loadData()
})

// 初始化查询参数
function initQueryParams() {
  props.schema.query?.fields?.forEach(field => {
    queryParams[field.field] = undefined
  })
}

// 加载数据
async function loadData() {
  if (!props.apiHandler?.list) {
    console.warn('未配置list接口')
    return
  }

  loading.value = true
  try {
    const res = await props.apiHandler.list(queryParams)
    tableData.value = res.list || []
    total.value = res.total || 0
  } catch (error) {
    console.error('加载数据失败:', error)
    message.error('加载数据失败')
  } finally {
    loading.value = false
  }
}

// 搜索
function handleSearch() {
  queryParams.pageNo = 1
  loadData()
}

// 重置查询
function handleReset() {
  initQueryParams()
  queryParams.pageNo = 1
  queryParams.pageSize = 10
  loadData()
}

// 分页变化
function handleTableChange(pagination: any) {
  queryParams.pageNo = pagination.current
  queryParams.pageSize = pagination.pageSize
  loadData()
}

// 选择变化
function handleSelectionChange(keys: any[], rows: any[]) {
  selectedRowKeys.value = keys
  selectedRows.value = rows
}

// 执行操作按钮
async function handleAction(action: ActionButtonSchema, row?: any) {
  // 确认提示
  if (action.confirm) {
    Modal.confirm({
      title: '确认',
      content: action.confirm,
      onOk: () => executeAction(action, row),
    })
  } else {
    executeAction(action, row)
  }
}

// 执行动作
async function executeAction(action: any, row?: any) {
  // 优先处理linkUrl跳转
  if (action.linkUrl) {
    let url = action.linkUrl
    // 支持动态参数替换，如 {id}
    if (row) {
      url = url.replace(/\{(\w+)\}/g, (_: string, key: string) => row[key] || '')
    }
    router.push(url)
    return
  }

  switch (action.type) {
    case 'delete':
      if (row && props.apiHandler?.delete) {
        try {
          await props.apiHandler.delete(row[props.schema.table?.rowKey || 'id'])
          message.success('删除成功')
          loadData()
        } catch (e) {
          message.error('删除失败')
        }
      }
      break
    case 'export':
      if (props.configCode) {
        try {
          await exportExcel(props.configCode, queryParams)
          message.success('导出成功')
        } catch (e) {
          message.error('导出失败')
        }
      } else if (props.apiHandler?.export) {
        await props.apiHandler.export(queryParams)
      }
      break
    case 'import':
      if (props.configCode) {
        importDialogVisible.value = true
      }
      break
    case 'template':
      if (props.configCode) {
        try {
          await downloadTemplate(props.configCode)
          message.success('模板下载成功')
        } catch (e) {
          message.error('模板下载失败')
        }
      }
      break
    case 'operationLog':
      if (props.configCode) {
        logDrawerVisible.value = true
      }
      break
    case 'versionDiff':
      if (props.configId) {
        versionDiffVisible.value = true
      }
      break
    case 'dashboard':
      dashboardVisible.value = !dashboardVisible.value
      break
    case 'print':
      if (row) {
        printRow.value = row
        printVisible.value = true
      }
      break
    default:
      emit('action', action, row)
  }
}

// 行点击
function handleRowClick(row: any) {
  activeRow.value = row
  emit('rowClick', row)
}

// 表格行属性（支持单击选中 + 双击打开）
function customRow(record: any) {
  const rowKey = props.schema.table?.rowKey || 'id'
  return {
    class: activeRow.value?.[rowKey] === record[rowKey] ? 'row-active' : '',
    onClick: () => handleRowClick(record),
    onDblclick: () => emit('rowDblclick', record),
  }
}

// 计算表格列
const tableColumns = computed(() => {
  const columns: any[] = []

  // 数据列（隐藏权限控制的字段）
  const visibleCols = (props.schema.table?.columns || []).filter(
    col => !permissions.value.hiddenFields.includes(col.field)
  )
  visibleCols.forEach((col) => {
    columns.push({
      title: col.title,
      dataIndex: col.field,
      key: col.field,
      width: col.width,
      fixed: col.fixed,
      sorter: col.sortable,
      align: col.align || 'left',
      ellipsis: col.ellipsis ?? true,
      customRender: ({ text, record }: any) => renderCell(col, text, record),
    })
  })

  // 操作列
  const rowActions = props.schema.toolbar?.buttons?.filter(btn => btn.position === 'row') || []
  const brActionCount = brEnabled ? (br?.definition.value?.actions?.length ?? 4) : 0
  if (rowActions.length > 0 || brActionCount > 0) {
    const brExtra = (brActionCount > 0 && rowActions.length > 0) ? 16 : 0
    columns.push({
      title: '操作',
      key: 'action',
      width: Math.max(100, (rowActions.length + brActionCount) * 60 + brExtra),
      fixed: 'right',
    })
  }

  return columns
})

// 计算表格横向滚动宽度（列宽总和）
const scrollX = computed(() => {
  const total = tableColumns.value.reduce((sum, col) => sum + (Number(col.width) || 150), 0)
  return total
})

// 状态选项映射（与MG-A系统/DynamicField保持一致）
const defaultStatusOptions = [
  { label: '制单', value: 'draft', color: 'success' },
  { label: '审批中', value: 'pending', color: '#fa8c16' },
  { label: '生效', value: 'effective', color: '#2ED573' },
  { label: '修改', value: 'modifying', color: '#eb2f96' },
  { label: '已驳回', value: 'rejected', color: 'error' },
  { label: '已作废', value: 'cancelled', color: 'default' },
  { label: '已确认', value: 'confirmed', color: 'processing' },
]

// 渲染单元格
function renderCell(col: TableColumnSchema, value: any, record: any) {
  if (value === null || value === undefined) return '-'

  switch (col.type) {
    case 'date':
      return formatDate(value)
    case 'datetime':
      return formatDateTime(value)
    case 'dict':
      return renderDict(value, col.dictType)
    case 'status':
      return renderStatus(value, col)
    case 'tag':
      return value
    case 'switch':
      return value ? '是' : '否'
    default:
      return value
  }
}

// 渲染状态标签
function renderStatus(value: any, col: TableColumnSchema) {
  const opts = (col as any).options || defaultStatusOptions
  const matched = opts.find((o: any) => String(o.value) === String(value))
  if (!matched) return String(value)
  return h(Tag, { color: matched.color }, () => matched.label)
}

// 格式化日期
function formatDate(value: any): string {
  if (!value) return '-'
  const d = new Date(value)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// 格式化日期时间
function formatDateTime(value: any): string {
  if (!value) return '-'
  const d = new Date(value)
  return `${formatDate(value)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// 渲染字典
function renderDict(value: any, dictType?: string): string {
  if (!dictType) return String(value ?? '')
  return getDictLabelSync(dictType, value)
}

// 工具栏按钮（权限过滤）
const toolbarButtons = computed(() => {
  const btns = props.schema.toolbar?.buttons?.filter(btn => btn.position !== 'row') || []
  return btns.filter(btn => isButtonAllowed(btn))
})

// 行操作按钮（权限过滤）
const rowButtons = computed(() => {
  const btns = props.schema.toolbar?.buttons?.filter(btn => btn.position === 'row') || []
  return btns.filter(btn => isButtonAllowed(btn))
})

// 按钮权限检查
function isButtonAllowed(btn: ActionButtonSchema): boolean {
  const p = permissions.value
  // 按钮级禁用
  if (p.disabledButtons.includes(btn.key)) return false
  // 页面级权限映射
  switch (btn.type) {
    case 'create': return p.canCreate
    case 'edit': return p.canEdit
    case 'delete': case 'batchDelete': return p.canDelete
    case 'export': return p.canExport
    default: return true
  }
}

// 获取按钮类型（参考MG-A系统）
function getButtonType(btn: any): 'primary' | 'default' | 'dashed' | 'text' | 'link' {
  // 优先使用配置的style
  if (btn.style === 'primary') return 'primary'
  if (btn.style === 'link') return 'link'
  if (btn.style === 'dashed') return 'dashed'
  // 根据按钮类型自动设置
  switch (btn.type) {
    case 'create':
    case 'save':
    case 'publish':
    case 'batchUpload':
      return 'primary'
    default:
      return 'default'
  }
}

// 获取工具栏按钮样式类
function getButtonClass(btn: any): string {
  switch (btn.type) {
    case 'create':
    case 'save':
    case 'publish':
      return 'btn-primary'  // 绿色（新建、保存、发布）
    case 'enable':
    case 'export':
      return 'btn-success'  // 绿色（启用、导出）
    case 'submit':
      return 'btn-default'  // 灰色（提交）
    case 'copy':
      return 'btn-purple'   // 紫色（复制）
    case 'delete':
    case 'batchDelete':
    case 'cancelEffective':
    case 'cancelWorkflow':
    case 'revoke':
      return 'btn-danger'   // 红色（删除、撤销、撤回、撤销生效）
    case 'disable':
      return 'btn-warning'  // 橙色（停用）
    case 'open':
    case 'import':
    case 'view':
      return 'btn-info'     // 蓝色（打开、导入、查看）
    case 'auditStatus':
    case 'back':
    case 'refresh':
    case 'batchDownload':
    case 'addRow':
    default:
      return 'btn-default'  // 灰色（审批情况、返回、刷新等默认按钮）
  }
}

// 获取行操作按钮样式类（参考MG-A系统）
function getRowButtonClass(btn: any): string {
  const classes: string[] = ['row-action-btn']
  switch (btn.type) {
    case 'open':
    case 'view':
      classes.push('row-btn-view')
      break
    case 'edit':
      classes.push('row-btn-edit')
      break
    case 'copy':
      classes.push('row-btn-copy')
      break
    case 'delete':
      classes.push('row-btn-delete')
      break
    case 'cancelEffective':
      classes.push('row-btn-warning')
      break
  }
  return classes.join(' ')
}

// 暴露方法
defineExpose({
  loadData,
  handleSearch,
  handleReset,
  selectedRows,
  selectedRowKeys,
  permissions,
})
</script>

<template>
  <div class="list-renderer">
    <!-- 查询区域 -->
    <div v-if="schema.query?.fields?.length" class="query-section">
      <a-form layout="inline" class="query-form">
        <div class="query-fields">
          <a-form-item
            v-for="field in schema.query.fields"
            :key="field.field"
            :label="field.label"
          >
            <DynamicField
              :schema="field"
              :value="queryParams[field.field]"
              @update:value="queryParams[field.field] = $event"
            />
          </a-form-item>
        </div>
        <div class="query-actions">
          <Space>
            <a-button type="primary" @click="handleSearch">
              <template #icon><IconifyIcon icon="lucide:search" /></template>
              查询
            </a-button>
            <a-button @click="handleReset">
              <template #icon><IconifyIcon icon="lucide:refresh-cw" /></template>
              重置
            </a-button>
          </Space>
        </div>
      </a-form>
    </div>

    <!-- 工具栏 -->
    <div class="toolbar-section">
      <Space>
        <a-button
          v-for="btn in toolbarButtons"
          :key="btn.key"
          :type="getButtonType(btn)"
          :danger="btn.type === 'delete' || btn.type === 'batchDelete'"
          :class="getButtonClass(btn)"
          @click="handleAction(btn, activeRow)"
        >
          <template v-if="btn.icon" #icon>
            <IconifyIcon :icon="btn.icon" />
          </template>
          {{ btn.label }}
        </a-button>
      </Space>
    </div>

    <!-- 表格 -->
    <a-table
      :columns="tableColumns"
      :data-source="tableData"
      :loading="loading"
      :pagination="{
        current: queryParams.pageNo,
        pageSize: queryParams.pageSize,
        total: total,
        showSizeChanger: true,
        showQuickJumper: true,
        showTotal: (t: number) => `共 ${t} 条`,
      }"
      :row-key="schema.table?.rowKey || 'id'"
      :row-selection="schema.table?.selection ? {
        selectedRowKeys: selectedRowKeys,
        onChange: handleSelectionChange,
      } : undefined"
      :scroll="{ x: scrollX }"
      :custom-row="customRow"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'action'">
          <Space :size="4">
            <a-button
              v-for="btn in rowButtons"
              :key="btn.key"
              type="link"
              size="small"
              :danger="btn.type === 'delete'"
              :class="getRowButtonClass(btn)"
              @click="handleAction(btn, record)"
            >
              {{ btn.label }}
            </a-button>
            <!-- P2-C: Bill Runtime 状态按钮 -->
            <template v-if="brEnabled && br?.loaded.value">
              <span v-if="getBillRuntimeRowButtons(record).length > 0 && rowButtons.length > 0" class="row-action-divider">|</span>
              <a-button
                v-for="brBtn in getBillRuntimeRowButtons(record)"
                :key="brBtn.key"
                type="link"
                size="small"
                :danger="brBtn._dangerLevel === 'danger'"
                :class="getBrButtonClass(brBtn)"
                @click="handleBillRuntimeAction(brBtn, record)"
              >
                {{ brBtn.label }}
              </a-button>
            </template>
          </Space>
        </template>
      </template>
    </a-table>

    <!-- Excel导入对话框 -->
    <ExcelImportDialog
      v-if="configCode"
      v-model:visible="importDialogVisible"
      :config-code="configCode"
      @success="loadData"
    />

    <!-- 操作日志抽屉 -->
    <OperationLogDrawer
      v-if="configCode"
      v-model:visible="logDrawerVisible"
      :config-code="configCode"
    />

    <!-- 版本对比抽屉 -->
    <VersionDiffDrawer
      v-if="configId"
      v-model:visible="versionDiffVisible"
      :config-id="configId"
    />

    <!-- 仪表盘 -->
    <DashboardRenderer
      v-if="configCode && dashboardVisible"
      :config-code="configCode"
      style="margin-bottom: 16px"
    />

    <!-- 打印预览 -->
    <PrintPreview
      v-if="printVisible"
      v-model:visible="printVisible"
      :title="schema.title || '数据详情'"
      :data="printRow"
      :fields="schema.table?.columns?.map(c => ({ field: c.field, label: c.title || c.field })) || []"
    />
  </div>
</template>

<style scoped lang="scss">
.list-renderer {
  padding: 16px;
  background: var(--component-background, #fff);
  border-radius: 6px;

  // 让表格列使用精确宽度，不拉伸填满容器
  :deep(.ant-table table) {
    min-width: unset !important;
  }

  // 表格单元格紧凑padding（排除测量行）
  :deep(.ant-table-thead > tr:not(.ant-table-measure-row) > th),
  :deep(.ant-table-tbody > tr:not(.ant-table-measure-row) > td),
  :deep(tfoot > tr > th),
  :deep(tfoot > tr > td) {
    padding: 8px 16px !important;
  }
  :deep(.ant-table-measure-row) {
    visibility: hidden !important;
    height: 0 !important;
    td { padding: 0 !important; }
  }

  // 行单击选中高亮
  :deep(.ant-table-tbody tr) {
    cursor: pointer;
  }
  :deep(.ant-table-tbody tr.row-active td) {
    background: #e6f7ff !important;
  }
}

.query-section {
  padding: 16px;
  background: var(--component-background-light, #fafafa);
  border-radius: 6px;
  margin-bottom: 16px;
}

.query-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.query-fields {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 16px;
}

.query-actions {
  display: flex;
  justify-content: center;
  padding-top: 8px;
  border-top: 1px dashed #e8e8e8;

  // 查询区域按钮样式（同步工具栏样式）
  :deep(.ant-btn) {
    border-radius: 2px;
  }

  // 查询按钮 - 蓝色
  :deep(.ant-btn-primary) {
    color: #1890ff;
    border-color: #1890ff;
    background: transparent;
    &:hover {
      color: #40a9ff;
      border-color: #40a9ff;
      background: rgba(24, 144, 255, 0.06);
    }
  }

  // 重置按钮 - 灰色
  :deep(.ant-btn-default) {
    color: #595959;
    border-color: #d9d9d9;
    background: transparent;
    &:hover {
      color: #1890ff;
      border-color: #1890ff;
      background: rgba(24, 144, 255, 0.06);
    }
  }
}

.toolbar-section {
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;

  // 统一按钮圆角（参考MG-A系统）
  :deep(.ant-btn) {
    border-radius: 2px;
  }

  // 新建按钮 - 绿色边框和文字
  :deep(.btn-primary) {
    color: #52c41a;
    border-color: #52c41a;
    background: transparent;
    &:hover {
      color: #73d13d;
      border-color: #73d13d;
      background: rgba(82, 196, 26, 0.06);
    }
  }

  // 成功按钮 - 绿色（提交、启用、导出）
  :deep(.btn-success) {
    color: #52c41a;
    border-color: #52c41a;
    background: transparent;
    &:hover {
      color: #73d13d;
      border-color: #73d13d;
      background: rgba(82, 196, 26, 0.06);
    }
  }

  // 紫色按钮 - 复制
  :deep(.btn-purple) {
    color: #b37feb;
    border-color: #b37feb;
    background: transparent;
    &:hover {
      color: #d3adf7;
      border-color: #d3adf7;
      background: rgba(179, 127, 235, 0.06);
    }
  }

  // 警告按钮 - 橙色（申请撤销、撤回、停用）
  :deep(.btn-warning) {
    color: #faad14;
    border-color: #faad14;
    background: transparent;
    &:hover {
      color: #ffc53d;
      border-color: #ffc53d;
      background: rgba(250, 173, 20, 0.06);
    }
  }

  // 危险按钮 - 红色（删除）
  :deep(.btn-danger) {
    color: #ff4d4f;
    border-color: #ff4d4f;
    background: transparent;
    &:hover {
      color: #ff7875;
      border-color: #ff7875;
      background: rgba(255, 77, 79, 0.06);
    }
  }

  // 信息按钮 - 蓝色（导入、查看）
  :deep(.btn-info) {
    color: #1890ff;
    border-color: #1890ff;
    background: transparent;
    &:hover {
      color: #40a9ff;
      border-color: #40a9ff;
      background: rgba(24, 144, 255, 0.06);
    }
  }

  // 默认按钮 - 灰色（打开、返回、刷新等）
  :deep(.btn-default) {
    color: #595959;
    border-color: #d9d9d9;
    background: transparent;
    &:hover {
      color: #1890ff;
      border-color: #1890ff;
      background: rgba(24, 144, 255, 0.06);
    }
  }
}

// 行操作按钮样式（参考MG-A系统）
:deep(.row-action-btn) {
  padding: 0 4px;
  font-size: 13px;

  &.row-btn-view {
    color: #1890ff;
    &:hover { color: #40a9ff; }
  }

  &.row-btn-edit {
    color: #faad14;
    &:hover { color: #ffc53d; }
  }

  &.row-btn-copy {
    color: #b37feb;  // 紫色（MG-A特有）
    &:hover { color: #d3adf7; }
  }

  &.row-btn-delete {
    color: #ff4d4f;
    &:hover { color: #ff7875; }
  }

  &.row-btn-warning {
    color: #faad14;
    &:hover { color: #ffc53d; }
  }
}

// 行操作按钮分隔符
:deep(.ant-space-item:not(:last-child) .row-action-btn)::after {
  content: '|';
  margin-left: 8px;
  color: #d9d9d9;
}

// P2-C: Bill Runtime 与普通按钮之间的分隔符
.row-action-divider {
  color: #d9d9d9;
  margin: 0 2px;
  font-size: 12px;
}

// ==================== 移动端适配 ====================
@media (max-width: 768px) {
  .list-renderer {
    padding: 8px;
  }

  .query-section {
    padding: 10px;
  }

  .query-fields {
    flex-direction: column;
    gap: 8px;
  }

  .toolbar-section {
    :deep(.ant-space) {
      flex-wrap: wrap;
    }
  }

  :deep(.ant-table) {
    font-size: 12px;
  }
}
</style>
