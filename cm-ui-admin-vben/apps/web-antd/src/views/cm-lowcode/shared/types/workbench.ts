/**
 * CooMeng Low-Code Platform - 工作台类型定义
 */

export interface WorkbenchQueryField {
  key: string
  field: string
  label: string
  type: string
  span?: number
  placeholder?: string
  defaultValue?: any
  defaultValueType?: 'fixed' | 'dynamic'
  required?: boolean
  hidden?: boolean
  disabled?: boolean
  clearable?: boolean
  operator?: 'eq' | 'ne' | 'like' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'between'
  dataSource?: 'static' | 'dict' | 'api'
  dictType?: string
  options?: Array<{ label: string; value: any }>
}

export interface WorkbenchColumn {
  key: string
  field: string
  title: string
  type: string
  width?: number
  fixed?: 'left' | 'right'
  sortable?: boolean
  align?: 'left' | 'center' | 'right'
  dictType?: string
  format?: string
  copyable?: boolean
  ellipsis?: boolean
}

export interface WorkbenchButton {
  key: string
  type: string
  label: string
  icon?: string
  position: 'toolbar' | 'row'
  actionType?: 'api' | 'link' | 'dialog' | 'custom'
  apiUrl?: string
  linkUrl?: string
  confirm?: string
  permission?: string
  visible?: boolean | string
  disabled?: boolean | string
}

export interface WorkbenchSchema {
  code: string
  name: string
  type: 'workbench'
  basic: {
    title: string
    description?: string
    tips?: string
    layout: 'card' | 'simple'
    showBreadcrumb?: boolean
    showRefresh?: boolean
  }
  dataSource: {
    type: 'sql' | 'api'
    tableName?: string
    sql?: string
    apiUrl?: string
    pageSize?: number
  }
  query: {
    fields: WorkbenchQueryField[]
    layout?: { columns?: number }
    expandable?: boolean
    defaultExpand?: boolean
  }
  table: {
    columns: WorkbenchColumn[]
    rowKey?: string
    showIndex?: boolean
    showSelection?: boolean
    showSummary?: boolean
    summaryColumns?: string[]
    stripe?: boolean
    border?: boolean
  }
  actions: {
    toolbar: WorkbenchButton[]
    row: WorkbenchButton[]
  }
}
