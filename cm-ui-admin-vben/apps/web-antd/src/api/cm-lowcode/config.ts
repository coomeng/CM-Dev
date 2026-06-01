/**
 * CooMeng Low-Code Platform - Config API
 */

import { requestClient } from '#/api/request'

const BASE_URL = '/cm-lowcode/config'

export interface ConfigQueryParams {
  code?: string
  name?: string
  type?: string
  moduleId?: string
  status?: number
  pageNo?: number
  pageSize?: number
}

export interface ConfigVO {
  id: string
  code: string
  name: string
  type: 'form' | 'list' | 'master-detail'
  moduleId?: string
  moduleName?: string
  schemaJson?: string
  version: number
  status: number
  creator?: string
  createTime?: string
  updater?: string
  updateTime?: string
}

export interface ConfigSaveParams {
  id?: string
  code: string
  name: string
  type: string
  moduleId?: string
  schemaJson?: string | object
  status?: number
}

export interface VersionVO {
  id?: string
  version: number
  createTime: string
  creator?: string
  operatorName?: string
  remark?: string
  isCurrent?: boolean
}

export interface PageResult<T> {
  list: T[]
  total: number
  pageNo: number
  pageSize: number
}

/** 获取配置分页列表 */
export function getConfigPage(params: ConfigQueryParams) {
  return requestClient.post<PageResult<ConfigVO>>(`${BASE_URL}/page`, params)
}

/** 获取配置详情 */
export function getConfigDetail(id: string) {
  return requestClient.get<ConfigVO>(`${BASE_URL}/get`, { params: { id } })
}

/** 根据编码获取配置 */
export function getConfigByCode(code: string) {
  return requestClient.get<ConfigVO>(`${BASE_URL}/get-by-code`, { params: { code } })
}

/** 保存配置 */
export function saveConfig(data: ConfigSaveParams) {
  return requestClient.post<{ id: string }>(`${BASE_URL}/save`, data)
}

/** 删除配置 */
export function deleteConfig(id: string) {
  return requestClient.delete(`${BASE_URL}/delete`, { params: { id } })
}

/** 启用配置 */
export function enableConfig(id: string) {
  return requestClient.post(`${BASE_URL}/publish`, { id })
}

/** 停用配置 */
export function disableConfig(id: string) {
  return requestClient.post(`${BASE_URL}/disable`, { id })
}

/** 保存版本 */
export function saveVersion(id: string) {
  return requestClient.post<{ version: number; versionId: string }>(`${BASE_URL}/save-version`, { id })
}

/** 获取配置版本历史 */
export function getVersionList(configId: string) {
  return requestClient.get<VersionVO[]>(`${BASE_URL}/version/list`, { params: { configId } })
}

/** 版本回滚 */
export function rollbackVersion(configId: string, version: number) {
  return requestClient.post(`${BASE_URL}/version/rollback`, { configId, version })
}

/** 复制配置 */
export function copyConfig(id: string) {
  return requestClient.post<{ id: string }>(`${BASE_URL}/copy`, { id })
}

/** 获取数据库表列表 */
export function getDatabaseTables(keyword?: string) {
  return requestClient.get<Array<{ tableName: string; tableComment: string }>>(`${BASE_URL}/tables`, { params: { keyword } })
}

/** 获取表字段列表 */
export function getTableSchema(tableName: string) {
  return requestClient.get<Array<{
    columnName: string
    field: string
    label: string
    dataType: string
    componentType: string
    isPrimaryKey: boolean
    nullable: boolean
  }>>(`${BASE_URL}/schema`, { params: { tableName } })
}

/** 同步字段定义 */
export interface FieldDef {
  field: string
  label: string
  type: string
  required?: boolean
}

/** 同步字段结果 */
export interface SyncFieldsResult {
  createdFields: string[]
  existingFields: string[]
  failedFields: string[]
  message: string
}

/** 同步字段到数据库 */
export function syncFieldsToDatabase(tableName: string, fields: FieldDef[]) {
  return requestClient.post<SyncFieldsResult>(`${BASE_URL}/sync-fields`, { tableName, fields })
}

// ==================== 配置迁移 ====================

export interface ConfigMigrationVO {
  code: string
  name: string
  type: string
  schemaJson: string
  version?: number
  remark?: string
}

export interface ConfigImportResult {
  created: string[]
  updated: string[]
  skipped: string[]
  failed: string[]
}

/** 导出配置（环境迁移） */
export function exportConfigs(ids: string[]) {
  return requestClient.post<ConfigMigrationVO[]>(`${BASE_URL}/migration/export`, ids)
}

/** 导入配置（环境迁移） */
export function importConfigs(configs: ConfigMigrationVO[], overwrite: boolean = false) {
  return requestClient.post<ConfigImportResult>(`${BASE_URL}/migration/import`, { configs, overwrite })
}

// ==================== SQL执行监控 ====================

const ENGINE_URL = '/lowcode-engine'

export interface SqlExecutionLog {
  method: string
  configCode: string
  durationMs: number
  success: boolean
  errorMessage?: string
  timestamp: number
  args: string
}

export interface MonitorStats {
  totalCount: number
  slowCount: number
  errorCount: number
  slowQueryThresholdMs: number
  recentLogSize: number
}

/** SQL执行统计摘要 */
export function getMonitorStats() {
  return requestClient.get<MonitorStats>(`${ENGINE_URL}/_monitor/stats`)
}

/** 最近SQL执行日志 */
export function getRecentLogs(limit: number = 50) {
  return requestClient.get<SqlExecutionLog[]>(`${ENGINE_URL}/_monitor/recent-logs`, { params: { limit } })
}

/** 慢查询日志 */
export function getSlowQueries(limit: number = 20) {
  return requestClient.get<SqlExecutionLog[]>(`${ENGINE_URL}/_monitor/slow-queries`, { params: { limit } })
}

// ==================== 审计日志 ====================

export interface AuditLog {
  id: number
  configCode: string
  tableName: string
  operation: string
  dataId: string
  oldData?: string
  newData?: string
  changeSummary: string
  userId: number
  userName: string
  createTime: string
}

/** 查询数据操作审计日志 */
export function getAuditLogs(configCode: string, dataId?: string, limit: number = 50) {
  return requestClient.get<AuditLog[]>(`${ENGINE_URL}/${configCode}/audit-logs`, { params: { dataId, limit } })
}
