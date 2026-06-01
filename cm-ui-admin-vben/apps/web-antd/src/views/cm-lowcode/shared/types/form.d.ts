/**
 * CooMeng Low-Code Platform - 表单类型定义
 */

/** 表单Schema */
export interface FormSchema {
  code: string
  name: string
  type: 'form'
  description?: string
  layout?: FormLayout
  fields: FieldSchema[]
  linkages?: LinkageRule[]
  dataSources?: DataSourceConfig[]
  submit?: SubmitConfig
}

/** 表单布局配置 */
export interface FormLayout {
  type: 'horizontal' | 'vertical' | 'inline'
  labelWidth?: number
  columns?: number
  gutter?: number
}

/** 字段Schema */
export interface FieldSchema {
  field: string
  label: string
  type: FieldType
  placeholder?: string
  tooltip?: string
  span?: number
  required?: boolean
  disabled?: boolean
  hidden?: boolean
  defaultValue?: any
  defaultValueType?: 'fixed' | 'expression' | 'dynamic'
  defaultValueConfig?: {
    type: 'fixed' | 'expression' | 'dynamic'
    value?: any
    expression?: string
    source?: string
  }
  rules?: ValidationRule[]
  options?: FieldOption[]
  dataSource?: DataSourceConfig
  props?: Record<string, any>
  linkage?: FieldLinkageConfig
  clearable?: boolean
  width?: number | string
  minWidth?: number
}

/** FormFieldSchema 别名（兼容旧引用） */
export type FormFieldSchema = FieldSchema

/** 字段类型 */
export type FieldType =
  | 'input'
  | 'textarea'
  | 'number'
  | 'select'
  | 'multiSelect'
  | 'radio'
  | 'checkbox'
  | 'switch'
  | 'date'
  | 'datetime'
  | 'dateRange'
  | 'time'
  | 'upload'
  | 'image'
  | 'treeSelect'
  | 'cascader'
  | 'rate'
  | 'slider'
  | 'color'
  | 'richText'
  | 'custom'

/** 字段选项 */
export interface FieldOption {
  label: string
  value: any
  disabled?: boolean
  children?: FieldOption[]
}

/** 异步校验函数类型 */
export type AsyncValidatorFn = (value: any, formData?: Record<string, any>) => Promise<string | null>

/** 校验规则 */
export interface ValidationRule {
  type?: 'string' | 'number' | 'boolean' | 'array' | 'email' | 'url' | 'regexp'
  required?: boolean
  message?: string
  min?: number
  max?: number
  len?: number
  pattern?: string
  validator?: string
  trigger?: 'blur' | 'change'
  asyncValidator?: AsyncValidatorFn
}

/** 数据源配置 */
export interface DataSourceConfig {
  type: 'static' | 'dict' | 'api' | 'sql'
  config?: StaticDataConfig | DictDataConfig | ApiDataConfig | SqlDataConfig
  dictType?: string
  url?: string
  labelField?: string
  valueField?: string
}

export interface StaticDataConfig {
  options: FieldOption[]
}

export interface DictDataConfig {
  dictType: string
}

export interface ApiDataConfig {
  url: string
  method?: 'GET' | 'POST'
  params?: Record<string, any>
  labelField?: string
  valueField?: string
  childrenField?: string
}

export interface SqlDataConfig {
  sql: string
  datasource?: string
  labelField?: string
  valueField?: string
}

/** 字段联动配置 */
export interface FieldLinkageConfig {
  dependsOn: string[]
  action: 'show' | 'hide' | 'enable' | 'disable' | 'setValue'
  condition?: string
  value?: any
}

/** 联动规则 */
export interface LinkageRule {
  id: string
  name?: string
  trigger: string | string[]
  condition?: string
  actions: LinkageAction[]
  enabled?: boolean
}

export interface LinkageAction {
  type: 'show' | 'hide' | 'enable' | 'disable' | 'setValue' | 'setOptions' | 'setRequired' | 'validate' | 'api'
  target: string
  value?: any
  expression?: string
  options?: FieldOption[]
  apiConfig?: ApiDataConfig
}

/** 提交配置 */
export interface SubmitConfig {
  api: string
  method: 'POST' | 'PUT'
  transform?: string
  successMessage?: string
  redirectUrl?: string
}
