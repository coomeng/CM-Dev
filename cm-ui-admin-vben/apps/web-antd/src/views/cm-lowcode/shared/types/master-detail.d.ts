/**
 * CooMeng Low-Code Platform - 主从表类型定义
 */

import type { FormFieldSchema } from './form'
import type { ColumnSchema } from './list'

/** 主从表Schema */
export interface MasterDetailSchema {
  code: string
  name: string
  type: 'master-detail'
  description?: string
  master?: MasterConfig
  details?: DetailConfig[]
  layout?: MasterDetailLayout
  api?: MasterDetailApiConfig
}

/** 主表配置 */
export interface MasterConfig {
  title?: string
  fields?: FieldSchema[]
  layout?: FormLayout
  modules?: any[]
  tableName?: string
  enableMultiTab?: boolean
  tabs?: any[]
}

/** 从表配置 */
export interface DetailConfig {
  key: string
  title: string
  relationField: string
  columns: DetailColumnSchema[]
  editable?: boolean
  maxRows?: number
  minRows?: number
  showIndex?: boolean
  showAction?: boolean
}

/** 从表列配置 */
export interface DetailColumnSchema extends Omit<TableColumnSchema, 'sortable' | 'fixed'> {
  type: DetailColumnType
  required?: boolean
  rules?: any[]
  options?: Array<{ label: string; value: any }>
  dataSource?: any
}

export type DetailColumnType =
  | 'input'
  | 'inputNumber'
  | 'select'
  | 'date'
  | 'datetime'
  | 'number'
  | 'text'

/** 主从表布局类型 */
export type MasterDetailLayoutType = 'tab' | 'tabs' | 'collapse' | 'card'

/** 主从表布局 */
export interface MasterDetailLayout {
  type: MasterDetailLayoutType
  masterPosition?: 'top' | 'left'
  masterWidth?: number | string
  detailHeight?: number | string
}

/** DetailSchema 别名（兼容旧引用） */
export type DetailSchema = DetailConfig

/** 主从表API配置 */
export interface MasterDetailApiConfig {
  get?: string
  save?: string
  delete?: string
  list?: string
}
