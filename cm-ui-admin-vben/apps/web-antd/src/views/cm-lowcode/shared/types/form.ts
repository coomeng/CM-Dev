/**
 * CooMeng Low-Code Platform - Form Schema Types
 */

import type {
  BaseConfigInfo,
  DataSourceConfig,
  FieldType,
  LayoutType,
  LinkageRule,
  ValidationRule as _ValidationRule,
} from './common'

/** ValidationRule 重导出（兼容旧引用） */
export type ValidationRule = _ValidationRule

/** FieldSchema 别名（兼容旧引用） */
export type FieldSchema = FormFieldSchema

/** 默认值配置 */
export interface DefaultValueConfig {
  /** 类型：固定值/动态值/表达式 */
  type: 'fixed' | 'dynamic' | 'expression'
  /** 值 */
  value: any
}

/** 表单字段Schema */
export interface FormFieldSchema {
  /** 字段名 */
  field: string
  /** 标签 */
  label: string
  /** 字段类型 */
  type: FieldType
  /** 默认值（旧版兼容） */
  defaultValue?: any
  /** 默认值配置（新版） */
  defaultValueConfig?: DefaultValueConfig
  /** 占位符 */
  placeholder?: string
  /** 提示信息 */
  tooltip?: string
  /** 栅格占比 (1-24) */
  span?: number
  /** 是否必填 */
  required?: boolean
  /** 是否只读 */
  readonly?: boolean
  /** 是否禁用 */
  disabled?: boolean
  /** 是否隐藏 */
  hidden?: boolean
  /** 校验规则 */
  rules?: ValidationRule[]
  /** 数据源配置 */
  dataSource?: DataSourceConfig
  /** 静态选项（select/radio/checkbox等） */
  options?: Array<{ label: string; value: any; disabled?: boolean }>
  /** 组件额外属性 */
  props?: Record<string, any>
  /** 标签宽度 */
  labelWidth?: number
  /** 排序 */
  order?: number

  // ==================== 公式字段 ====================
  /** 公式表达式 (type='formula'时使用) */
  formula?: string
  /** 小数位数 (type='formula'时使用) */
  precision?: number

  // ==================== 子表字段 ====================
  /** 子表Schema (type='subTable'/'editableTable'时使用) */
  subTableSchema?: SubTableSchema
}

/** 子表Schema */
export interface SubTableSchema {
  field: string
  label?: string
  columns: SubTableColumn[]
  maxRows?: number
  minRows?: number
  showIndex?: boolean
  summaryFields?: string[]
}

/** 子表列 */
export interface SubTableColumn {
  field: string
  label: string
  type: string
  width?: number | string
  required?: boolean
  options?: any[]
  dataSource?: DataSourceConfig
  props?: Record<string, any>
  formula?: string
}

/** 表单布局配置 */
export interface FormLayoutConfig {
  /** 布局类型 */
  type: LayoutType
  /** 标签宽度 */
  labelWidth: number
  /** 标签对齐方式 */
  labelAlign?: 'left' | 'right'
  /** 栅格列数 */
  columns: number
  /** 栅格间距 */
  gutter?: number
  /** 是否显示冒号 */
  colon?: boolean
}

/** 表单提交配置 */
export interface FormSubmitConfig {
  /** 提交API */
  api: string
  /** 请求方法 */
  method: 'POST' | 'PUT'
  /** 数据转换脚本 */
  transform?: string
  /** 成功消息 */
  successMessage?: string
  /** 成功后跳转 */
  redirectUrl?: string
}

/** 表单Schema */
export interface FormSchema extends BaseConfigInfo {
  /** 布局配置 */
  layout: FormLayoutConfig
  /** 字段列表 */
  fields: FormFieldSchema[]
  /** 联动规则 */
  linkages?: LinkageRule[]
  /** 数据源配置 */
  dataSources?: DataSourceConfig[]
  /** 提交配置 */
  submit?: FormSubmitConfig
  /** 详情接口 */
  detailApi?: string
}

/** 表单渲染Props */
export interface FormRendererProps {
  /** Schema配置 */
  schema: FormSchema
  /** 表单数据 */
  modelValue?: Record<string, any>
  /** 是否只读模式 */
  readonly?: boolean
  /** 是否禁用 */
  disabled?: boolean
  /** 业务ID（编辑时） */
  id?: string
}

/** 表单渲染Emits */
export interface FormRendererEmits {
  (e: 'update:modelValue', value: Record<string, any>): void
  (e: 'submit', value: Record<string, any>): void
  (e: 'cancel'): void
  (e: 'fieldChange', field: string, value: any): void
}
