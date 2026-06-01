/**
 * Enhanced Config 组件类型定义
 * 从 MG-A 系统迁移
 */

// ==================== 字段配置类型 ====================

export interface FieldConfig {
  id: string
  field: string
  label: string
  component: string
  span?: number
  width?: number | string
  required?: boolean
  readonly?: boolean
  hidden?: boolean
  disabled?: boolean
  defaultValue?: any
  placeholder?: string
  componentProps?: Record<string, any>
  rules?: ValidationRule[]
  options?: SelectOption[]
  dictCode?: string
}

export interface SelectOption {
  label: string
  value: string | number
  disabled?: boolean
  children?: SelectOption[]
}

export interface ValidationRule {
  required?: boolean
  message?: string
  min?: number
  max?: number
  pattern?: RegExp | string
  trigger?: 'blur' | 'change' | string[]
  validator?: (rule: any, value: any) => Promise<void> | void
}

// ==================== 表单配置类型 ====================

export interface FormConfig {
  id?: string
  configCode?: string
  configName?: string
  tableName?: string
  fields: FieldConfig[]
  lifecycle?: LifecycleConfig
  layout?: LayoutConfig
}

export interface LifecycleConfig {
  beforeLoad?: string
  afterLoad?: string
  beforeSave?: string
  afterSave?: string
  fieldChange?: string
}

export interface LayoutConfig {
  labelWidth?: number | string
  labelPlacement?: 'left' | 'top'
  columns?: number
  gutter?: number
}

// ==================== 列表配置类型 ====================

export interface ListConfig {
  id?: string
  configCode?: string
  configName?: string
  tableName?: string
  columns: ColumnConfig[]
  queryFields?: FieldConfig[]
  toolbar?: ToolbarConfig
  pagination?: PaginationConfig
}

export interface ColumnConfig {
  field: string
  title: string
  width?: number | string
  fixed?: 'left' | 'right'
  sortable?: boolean
  align?: 'left' | 'center' | 'right'
  render?: string
  formatter?: string
}

export interface ToolbarConfig {
  showAdd?: boolean
  showEdit?: boolean
  showDelete?: boolean
  showExport?: boolean
  showImport?: boolean
  customButtons?: ButtonConfig[]
}

export interface ButtonConfig {
  text: string
  type?: 'primary' | 'default' | 'dashed' | 'text' | 'link'
  icon?: string
  action?: string
  confirm?: string
}

export interface PaginationConfig {
  pageSize?: number
  pageSizeOptions?: number[]
  showTotal?: boolean
  showSizeChanger?: boolean
  showQuickJumper?: boolean
}

// ==================== 工作台配置类型 ====================

export interface WorkbenchConfig {
  id?: string
  configCode?: string
  configName?: string
  query?: QueryConfig
  toolbar?: ToolbarConfig
  table?: TableConfig
  form?: FormConfig
}

export interface QueryConfig {
  fields: FieldConfig[]
  defaultExpand?: boolean
  showAdvanced?: boolean
}

export interface TableConfig {
  columns: ColumnConfig[]
  rowKey?: string
  selection?: boolean
  scroll?: { x?: number; y?: number }
}

// ==================== 版本管理类型 ====================

export interface Version {
  id: string
  version: string
  comment?: string
  author?: string
  timestamp: number
  config: any
  isCurrent?: boolean
}

export interface VersionDiff {
  oldVersion: Version
  newVersion: Version
  changes: ChangeCategory[]
  summary: {
    added: number
    removed: number
    modified: number
    unchanged: number
  }
}

export interface ChangeCategory {
  category: string
  items: Change[]
}

export interface Change {
  type: 'added' | 'removed' | 'modified'
  path: string
  oldValue?: any
  newValue?: any
}

// ==================== 测试相关类型 ====================

export interface TestResult {
  stepType?: string
  success: boolean
  duration: number
  error?: Error | null
  output?: any
}

export interface TestReport {
  timestamp: string
  total: number
  passed: number
  failed: number
  passRate: string
  totalDuration: string
  avgDuration: string
  details: TestReportDetail[]
}

export interface TestReportDetail {
  index: number
  stepType: string
  success: boolean
  duration: string
  error?: string
}

// ==================== SQL 配置类型 ====================

export interface SQLConfig {
  table?: string
  alias?: string
  fields?: string[]
  where?: WhereCondition[]
  join?: JoinConfig[]
  groupBy?: GroupByConfig
  orderBy?: OrderByItem[]
  limit?: number
  offset?: number
}

export interface WhereCondition {
  type?: 'condition' | 'group'
  field?: string
  operator?: string
  value?: any
  valueType?: 'string' | 'number' | 'date' | 'datetime' | 'boolean'
  logic?: 'AND' | 'OR'
  conditions?: WhereCondition[]
}

export interface JoinConfig {
  id?: string
  type?: 'INNER' | 'LEFT' | 'RIGHT' | 'FULL'
  table?: string
  alias?: string
  conditions?: JoinCondition[]
}

export interface JoinCondition {
  id?: string
  leftField?: string
  operator?: string
  rightField?: string
  logic?: 'AND' | 'OR'
}

export interface GroupByConfig {
  fields?: string[]
  having?: HavingCondition[]
}

export interface HavingCondition {
  id?: string
  aggregate?: string
  field?: string
  operator?: string
  value?: any
  valueType?: 'string' | 'number'
}

export interface OrderByItem {
  id?: string
  field: string
  direction?: 'ASC' | 'DESC'
  nulls?: string
}

// ==================== 代码片段类型 ====================

export interface CodeSnippet {
  id: string
  label: string
  code: string
  description?: string
  hookType?: string
}
