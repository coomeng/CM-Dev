/**
 * CooMeng Low-Code Platform - List Schema Types
 */

import type {
  ActionSchema,
  BaseConfigInfo,
  DataSourceConfig,
  FieldType,
} from './common'

/** 查询字段Schema */
export interface QueryFieldSchema {
  /** 字段名 */
  field: string
  /** 标签 */
  label: string
  /** 字段类型 */
  type: FieldType
  /** 占位符 */
  placeholder?: string
  /** 栅格占比 */
  span?: number
  /** 默认值 */
  defaultValue?: any
  /** 默认值类型 */
  defaultValueType?: 'fixed' | 'dynamic' | 'expression'
  /** 数据源配置 */
  dataSource?: DataSourceConfig
  /** 组件额外属性 */
  props?: Record<string, any>
  /** 排序 */
  order?: number
  /** 是否必填 */
  required?: boolean
  /** 是否隐藏 */
  hidden?: boolean
  /** 是否禁用 */
  disabled?: boolean
  /** 是否可清除 */
  clearable?: boolean
  /** 静态选项（用于 select/status/tag 等类型） */
  options?: Array<{ label: string; value: any; color?: string; disabled?: boolean }>
  /** 字典类型 */
  dictType?: string
  /** API接口地址 */
  apiUrl?: string
  /** 日期格式 */
  format?: string
}

/** 查询配置 */
export interface QueryConfig {
  /** 查询字段 */
  fields: QueryFieldSchema[]
  /** 布局配置 */
  layout: {
    /** 栅格列数 */
    columns: number
    /** 是否默认折叠 */
    collapsed?: boolean
    /** 折叠时显示数量 */
    collapsedRows?: number
  }
}

/** 列渲染类型 */
export type ColumnRenderType =
  | 'text'      // 文本
  | 'tag'       // 标签
  | 'dict'      // 字典
  | 'status'    // 状态标签
  | 'date'      // 日期
  | 'datetime'  // 日期时间
  | 'image'     // 图片
  | 'link'      // 链接
  | 'progress'  // 进度条
  | 'switch'    // 开关
  | 'custom'    // 自定义

/** 列渲染配置 */
export interface ColumnRenderConfig {
  type: ColumnRenderType
  /** 字典类型 */
  dictType?: string
  /** 日期格式 */
  dateFormat?: string
  /** 图片配置 */
  image?: {
    width?: number
    height?: number
    preview?: boolean
  }
  /** 链接配置 */
  link?: {
    url?: string
    target?: '_blank' | '_self'
  }
  /** 自定义渲染函数名 */
  customRender?: string
  /** 标签颜色映射 */
  tagColors?: Record<string, string>
}

/** 表格列Schema */
export interface ColumnSchema {
  /** 字段名 */
  field: string
  /** 列标题 */
  title: string
  /** 列宽度 */
  width?: number
  /** 最小宽度 */
  minWidth?: number
  /** 固定列 */
  fixed?: 'left' | 'right'
  /** 是否可排序 */
  sortable?: boolean
  /** 对齐方式 */
  align?: 'left' | 'center' | 'right'
  /** 是否显示 */
  visible?: boolean
  /** 是否隐藏 */
  hidden?: boolean
  /** 超出省略 */
  ellipsis?: boolean
  /** 可复制 */
  copyable?: boolean
  /** 列渲染类型（简化用法） */
  type?: ColumnRenderType | 'number'
  /** 字典类型 */
  dictType?: string
  /** 是否可导出 */
  exportable?: boolean
  /** 导出时是否可见 */
  exportVisible?: boolean
  /** 导出标题 */
  exportTitle?: string
  /** 导出宽度 */
  exportWidth?: number
  /** 导出格式化 */
  exportFormat?: 'text' | 'number' | 'date' | 'datetime' | 'money' | 'percent'
  /** 渲染配置 */
  render?: ColumnRenderConfig
  /** 渲染类型 */
  renderType?: 'default' | 'slot' | 'function'
  /** 插槽名称 */
  slotName?: string
  /** 渲染函数 */
  renderFunction?: string
  /** 条件样式 */
  conditionalStyle?: string
  /** 排序 */
  order?: number
  /** 状态/标签选项（用于 status/tag 类型） */
  options?: Array<{ label: string; value: any; color?: string }>
  /** 日期格式 */
  format?: string
  /** 小数位数（money类型） */
  precision?: number
  /** 链接地址（link类型） */
  linkUrl?: string
  /** 图片宽度（image类型） */
  imageWidth?: number
  /** 标题提示 */
  headerTooltip?: string
  /** 表头对齐 */
  headerAlign?: 'left' | 'center' | 'right'
  /** 文字颜色 */
  textColor?: string
  /** 背景颜色 */
  backgroundColor?: string
  /** 表头样式 */
  headerStyle?: string
  /** 内容样式 */
  cellStyle?: string
  /** 明细表名（汇总配置） */
  detailTable?: string
  /** 汇总字段 */
  detailField?: string
  /** 汇总方式 */
  detailFormula?: string
  /** 明细表关联字段 */
  detailJoinField?: string
}

/** TableColumnSchema 别名（兼容旧引用） */
export type TableColumnSchema = ColumnSchema

/** 表格配置 */
export interface TableConfig {
  /** 列配置 */
  columns: ColumnSchema[]
  /** 行主键 */
  rowKey: string
  /** 是否分页 */
  pagination?: boolean | { pageSize?: number; showSizeChanger?: boolean; showQuickJumper?: boolean }
  /** 每页条数 */
  pageSize?: number
  /** 选择类型 */
  selection?: boolean | 'checkbox' | 'radio'
  /** 是否斑马纹 */
  stripe?: boolean
  /** 是否边框 */
  border?: boolean
  /** 表格高度 */
  height?: number | string
  /** 是否显示序号 */
  showIndex?: boolean
}

/** 操作按钮配置 */
export interface ActionsConfig {
  /** 工具栏按钮 */
  toolbar: ActionSchema[]
  /** 行操作按钮 */
  row: ActionSchema[]
}

/** API配置 */
export interface ListApiConfig {
  /** 列表接口 */
  list: string
  /** 详情接口 */
  get?: string
  /** 创建接口 */
  create?: string
  /** 更新接口 */
  update?: string
  /** 删除接口 */
  delete?: string
  /** 导出接口 */
  export?: string
  /** 导入接口 */
  import?: string
  /** 批量删除接口 */
  batchDelete?: string
}

/** 列表Schema */
export interface ListSchema extends BaseConfigInfo {
  /** 查询配置 */
  query: QueryConfig
  /** 表格配置 */
  table: TableConfig
  /** 操作按钮 */
  actions?: ActionsConfig
  /** 工具栏配置（简化用法） */
  toolbar?: {
    buttons?: Array<{
      key: string
      label: string
      type?: string
      icon?: string
      position?: 'toolbar' | 'row' | 'batch'
      permission?: string
      confirm?: string
      [k: string]: any
    }>
  }
  /** API配置 */
  api: ListApiConfig
}

/** 列表渲染Props */
export interface ListRendererProps {
  /** Schema配置 */
  schema: ListSchema
  /** 额外查询参数 */
  extraParams?: Record<string, any>
}

/** 列表渲染Emits */
export interface ListRendererEmits {
  (e: 'rowClick', row: any): void
  (e: 'selectionChange', rows: any[]): void
  (e: 'action', code: string, row?: any): void
}
