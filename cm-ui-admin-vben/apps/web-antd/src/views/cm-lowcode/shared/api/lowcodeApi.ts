/**
 * 低代码配置管理API（操作日志 + 版本对比）
 */
import { requestClient } from '#/api/request'

const BASE = '/cm-lowcode/config'

/** 操作日志项 */
export interface OperationLogItem {
  id: number
  config_code: string
  table_name: string
  operation: 'INSERT' | 'UPDATE' | 'DELETE'
  data_id: string
  old_data: string | null
  new_data: string | null
  change_summary: string
  user_id: number
  user_name: string
  create_time: string
}

/** 查询操作日志 */
export function getOperationLogs(configCode: string, dataId?: string, limit = 50) {
  return requestClient.get<OperationLogItem[]>(`/lowcode-engine/${configCode}/audit-logs`, {
    params: { dataId, limit },
  })
}

/** 版本差异项 */
export interface DiffItem {
  type: 'added' | 'modified' | 'removed'
  path: string
  oldValue: any
  newValue: any
}

/** 版本差异结果 */
export interface DiffResult {
  configId: number
  versionA: number
  versionB: number
  changes: DiffItem[]
}

/** 查询版本差异 */
export function getVersionDiff(configId: number, versionA: number, versionB: number) {
  return requestClient.get<DiffResult>(`${BASE}/version/diff`, {
    params: { configId, versionA, versionB },
  })
}

/** 查询版本列表 */
export function getVersionList(configId: number) {
  return requestClient.get<any[]>(`${BASE}/version/list`, {
    params: { configId },
  })
}

// ==================== 仪表盘统计 ====================

const ENGINE_BASE = '/lowcode-engine'

/** 快速统计（总数/今日/本周/本月） */
export function getQuickStats(configCode: string) {
  return requestClient.get<Record<string, number>>(`${ENGINE_BASE}/${configCode}/quick-stats`)
}

/** 统计卡片配置 */
export interface CardConfig {
  key: string
  title: string
  function: 'COUNT' | 'SUM' | 'AVG' | 'MIN' | 'MAX'
  field?: string
  icon?: string
  color?: string
}

/** 图表配置 */
export interface ChartConfig {
  key: string
  title: string
  chartType: 'bar' | 'line' | 'pie' | 'doughnut'
  groupBy: string
  function?: 'COUNT' | 'SUM' | 'AVG'
  field?: string
  orderBy?: string
  orderDir?: 'asc' | 'desc'
  limit?: number
}

/** 统计请求 */
export interface StatsRequest {
  cards?: CardConfig[]
  charts?: ChartConfig[]
  whereConditions?: { field: string; op: string; value: any }[]
}

/** 统计结果 */
export interface DashboardResult {
  cards?: { key: string; title: string; value: number; icon?: string; color?: string }[]
  charts?: { key: string; title: string; type: string; labels: string[]; values: number[]; data: any[] }[]
}

/** 自定义统计查询 */
export function getStats(configCode: string, request: StatsRequest) {
  return requestClient.post<DashboardResult>(`${ENGINE_BASE}/${configCode}/stats`, request)
}

// ==================== 权限管理 ====================

/** 字段权限 */
export interface FieldPermission {
  field: string
  view?: string[]
  edit?: string[]
  hidden?: string[]
}

/** 按钮权限 */
export interface ButtonPermission {
  key: string
  permissions: string[]
}

/** 数据范围 */
export interface DataScopeConfig {
  type: 'all' | 'dept' | 'deptAndChild' | 'self' | 'custom' | 'system'
  deptIds?: number[]
  customSql?: string
  creatorField?: string
  deptField?: string
}

/** 权限配置（保存用） */
export interface PermissionConfig {
  view?: string
  create?: string
  edit?: string
  delete?: string
  export?: string
  viewRoles?: string[]
  editRoles?: string[]
  deleteRoles?: string[]
  fieldPermissions?: FieldPermission[]
  buttonPermissions?: ButtonPermission[]
  dataScope?: DataScopeConfig
}

/** 权限检查结果（查询用） */
export interface PermissionCheckResult {
  canView: boolean
  canCreate: boolean
  canEdit: boolean
  canDelete: boolean
  canExport: boolean
  hiddenFields: string[]
  readonlyFields: string[]
  disabledButtons: string[]
  dataScopeType?: string
  dataScopeFilter?: string
}

/** 获取当前用户对该配置的权限 */
export function getPermissions(configCode: string) {
  return requestClient.get<PermissionCheckResult>(`${ENGINE_BASE}/${configCode}/permissions`)
}

/** 保存权限配置 */
export function savePermissions(configCode: string, config: PermissionConfig) {
  return requestClient.post<boolean>(`${ENGINE_BASE}/${configCode}/permissions/save`, config)
}

// ==================== 工作流管理 ====================

/** 工作流配置 */
export interface WorkflowConfigVO {
  enabled?: boolean
  processDefinitionKey: string
  businessKey?: string
  titleField?: string
  variables?: Record<string, string>
  startPermission?: string
}

/** 工作流状态 */
export interface WorkflowStatusResult {
  bpmAvailable: boolean
  enabled: boolean
  processDefinitionKey?: string
}

/** 获取工作流状态 */
export function getWorkflowStatus(configCode: string) {
  return requestClient.get<WorkflowStatusResult>(`${ENGINE_BASE}/${configCode}/workflow/status`)
}

/** 发起工作流 */
export function startWorkflow(configCode: string, formData: Record<string, any>) {
  return requestClient.post<string>(`${ENGINE_BASE}/${configCode}/workflow/start`, formData)
}

/** 保存工作流配置 */
export function saveWorkflowConfig(configCode: string, config: WorkflowConfigVO) {
  return requestClient.post<boolean>(`${ENGINE_BASE}/${configCode}/workflow/save`, config)
}

// ==================== 数据源管理 ====================

/** 数据源信息 */
export interface DataSourceVO {
  id: number
  name: string
}

/** 获取可用数据源列表 */
export function getDataSourceList() {
  return requestClient.get<DataSourceVO[]>(`${ENGINE_BASE}/datasources`)
}

// ==================== Excel 导入导出 ====================

/** 导出Excel */
export function exportExcel(configCode: string, params: Record<string, any> = {}) {
  return requestClient.post(`${ENGINE_BASE}/${configCode}/export`, params, {
    responseType: 'blob',
  })
}

/** 导入Excel */
export function importExcel(configCode: string, file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return requestClient.post<{ successCount: number; errorCount: number; errors: string[] }>(
    `${ENGINE_BASE}/${configCode}/import`,
    formData,
  )
}

/** 下载导入模板 */
export function downloadImportTemplate(configCode: string) {
  return requestClient.get(`${ENGINE_BASE}/${configCode}/export-template`, {
    responseType: 'blob',
  })
}
