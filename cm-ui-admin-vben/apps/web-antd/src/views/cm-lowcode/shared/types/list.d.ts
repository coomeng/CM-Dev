/**
 * CooMeng Low-Code Platform - 列表类型定义
 */

import type { FieldSchema, DataSourceConfig } from './form'

/** 列表Schema */
export interface ListSchema {
  code: string
  name: string
  type: 'list'
  description?: string
  query?: QueryConfig
  table?: TableConfig
  toolbar?: ToolbarConfig
  api?: ListApiConfig
}

/** 查询配置 */
export interface QueryConfig {
  fields: QueryFieldSchema[]
  layout?: QueryLayout
  defaultExpanded?: boolean
  showReset?: boolean
}

export interface QueryFieldSchema extends Omit<FieldSchema, 'required' | 'rules'> {
  queryType?: 'eq' | 'like' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'between'
}

export interface QueryLayout {
  columns?: number
  labelWidth?: number
  collapsed?: number
}

/** 表格配置 */
export interface TableConfig {
  columns: TableColumnSchema[]
  rowKey?: string
  selection?: boolean | SelectionConfig
  pagination?: PaginationConfig
  scroll?: { x?: number | string; y?: number | string }
  bordered?: boolean
  stripe?: boolean
  size?: 'small' | 'middle' | 'large'
}

export interface TableColumnSchema {
  field: string
  title: string
  width?: number | string
  minWidth?: number
  fixed?: 'left' | 'right'
  align?: 'left' | 'center' | 'right'
  sortable?: boolean
  resizable?: boolean
  ellipsis?: boolean
  type?: ColumnType
  dictType?: string
  format?: string
  customRender?: string
}

/** ColumnSchema 别名（兼容旧引用） */
export type ColumnSchema = TableColumnSchema

export type ColumnType =
  | 'text'
  | 'number'
  | 'date'
  | 'datetime'
  | 'time'
  | 'dict'
  | 'tag'
  | 'switch'
  | 'image'
  | 'link'
  | 'progress'
  | 'custom'
  | 'index'

export interface SelectionConfig {
  type?: 'checkbox' | 'radio'
  fixed?: boolean
  width?: number
}

export interface PaginationConfig {
  pageSize?: number
  pageSizes?: number[]
  showSizeChanger?: boolean
  showQuickJumper?: boolean
  showTotal?: boolean
}

/** 工具栏配置 */
export interface ToolbarConfig {
  buttons?: ActionButtonSchema[]
  showRefresh?: boolean
  showColumnSetting?: boolean
  showFullscreen?: boolean
}

export interface ActionButtonSchema {
  key: string
  label: string
  type?: ButtonActionType
  icon?: string
  position?: 'toolbar' | 'row' | 'batch'
  permission?: string
  confirm?: string
  props?: Record<string, any>
  /** 操作类型 */
  actionType?: 'api' | 'dialog' | 'drawer' | 'link' | 'download'
  /** 接口地址（api类型） */
  apiUrl?: string
  /** 表单配置编码（dialog/drawer类型） */
  formCode?: string
  /** 弹窗标题 */
  dialogTitle?: string
  /** 弹窗宽度 */
  dialogWidth?: string
  /** 抽屉宽度 */
  drawerWidth?: string
  /** 跳转地址（link类型） */
  linkUrl?: string
  /** 按钮样式 */
  style?: 'primary' | 'default' | 'link' | 'dashed' | 'danger'
  /** 按钮大小 */
  size?: 'small' | 'middle' | 'large'
  /** 成功提示 */
  successMessage?: string
  /** 显示条件 */
  showCondition?: string
  /** 禁用条件 */
  disableCondition?: string
}

export type ButtonActionType =
  | 'create'
  | 'edit'
  | 'view'
  | 'delete'
  | 'export'
  | 'import'
  | 'print'
  | 'custom'
  | 'batchDelete'
  | 'template'
  | 'operationLog'
  | 'versionDiff'
  | 'dashboard'
  | 'copy'
  | 'cancelEffective'

/** API配置 */
export interface ListApiConfig {
  list?: string
  get?: string
  create?: string
  update?: string
  delete?: string
  export?: string
  import?: string
}
