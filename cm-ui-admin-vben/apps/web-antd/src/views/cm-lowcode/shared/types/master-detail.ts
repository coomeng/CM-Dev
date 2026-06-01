/**
 * CooMeng Low-Code Platform - Master-Detail Schema Types
 */

import type { BaseConfigInfo } from './common'
import type { FormSchema } from './form'
import type { ColumnSchema } from './list'

/** 从表关联配置 */
export interface DetailRelationConfig {
  /** 从表表名 */
  table: string
  /** 外键字段 */
  foreignKey: string
  /** 关联主表字段 */
  masterKey: string
}

/** 从表表格配置 */
export interface DetailTableConfig {
  /** 列配置 */
  columns: ColumnSchema[]
  /** 是否可编辑 */
  editable: boolean
  /** 是否可新增行 */
  addable: boolean
  /** 是否可删除行 */
  deletable: boolean
  /** 是否显示序号 */
  showIndex?: boolean
  /** 最大行数 */
  maxRows?: number
  /** 最小行数 */
  minRows?: number
}

/** 从表Schema */
export interface DetailSchema {
  /** 编码 */
  code?: string
  /** 唯一标识（简化用法） */
  key?: string
  /** 名称 */
  name?: string
  /** 标题（简化用法） */
  title?: string
  /** 图标 */
  icon?: string
  /** 关联配置 */
  relation?: DetailRelationConfig
  /** 关联字段（简化用法） */
  relationField?: string
  /** 表格配置 */
  table?: DetailTableConfig
  /** 列配置（简化用法） */
  columns?: any[]
  /** 是否可编辑 */
  editable?: boolean
  /** 排序 */
  order?: number
}

/** 主表配置 */
export interface MasterConfig {
  /** 表单Schema */
  form?: FormSchema
  /** 主表表名 */
  table?: string
  /** 主键字段 */
  primaryKey?: string
  /** 主表标题 */
  title?: string
  /** 字段列表（简化用法） */
  fields?: any[]
  /** 布局配置（简化用法） */
  layout?: any
  /** 模块列表 */
  modules?: any[]
  /** 是否启用多Tab */
  enableMultiTab?: boolean
  /** Tab列表 */
  tabs?: any[]
  /** 表名 */
  tableName?: string
}

/** 主从表布局类型 */
export type MasterDetailLayoutType = 'tab' | 'tabs' | 'collapse' | 'split' | 'card'

/** 主从表布局配置 */
export interface MasterDetailLayoutConfig {
  /** 布局类型 */
  type: MasterDetailLayoutType
  /** 主表位置 */
  masterPosition: 'top' | 'left'
  /** 主表宽度（左侧布局时） */
  masterWidth?: number | string
  /** 主表高度（顶部布局时） */
  masterHeight?: number | string
  /** Tab位置 */
  tabPosition?: 'top' | 'left' | 'right' | 'bottom'
}

/** 主从表API配置 */
export interface MasterDetailApiConfig {
  /** 详情接口 */
  detail?: string
  /** 获取接口（简化用法） */
  get?: string
  /** 保存接口 */
  save?: string
  /** 删除接口 */
  delete?: string
  /** 列表接口 */
  list?: string
}

/** 主从表Schema */
export interface MasterDetailSchema extends BaseConfigInfo {
  /** 主表配置 */
  master?: MasterConfig
  /** 从表配置列表 */
  details?: DetailSchema[]
  /** 布局配置 */
  layout?: MasterDetailLayoutConfig
  /** API配置 */
  api?: MasterDetailApiConfig
}

/** 主从表渲染Props */
export interface MasterDetailRendererProps {
  /** Schema配置 */
  schema: MasterDetailSchema
  /** 业务ID（编辑时） */
  id?: string
  /** 是否只读模式 */
  readonly?: boolean
}

/** 主从表渲染Emits */
export interface MasterDetailRendererEmits {
  (e: 'submit', data: MasterDetailData): void
  (e: 'cancel'): void
  (e: 'detailChange', code: string, rows: any[]): void
}

/** 主从表数据结构 */
export interface MasterDetailData {
  /** 主表数据 */
  master: Record<string, any>
  /** 从表数据 */
  details: Record<string, any[]>
}
