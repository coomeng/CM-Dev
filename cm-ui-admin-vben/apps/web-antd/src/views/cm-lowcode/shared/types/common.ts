/**
 * CooMeng Low-Code Platform - Common Types
 */

/** 字段类型 */
export type FieldType =
  | 'input'         // 输入框
  | 'textarea'      // 多行文本
  | 'number'        // 数字输入
  | 'select'        // 下拉选择
  | 'multiSelect'   // 多选下拉
  | 'cascader'      // 级联选择
  | 'treeSelect'    // 树形选择
  | 'date'          // 日期
  | 'dateRange'     // 日期范围
  | 'time'          // 时间
  | 'datetime'      // 日期时间
  | 'upload'        // 文件上传
  | 'uploadImage'   // 图片上传
  | 'editor'        // 富文本
  | 'userSelect'    // 用户选择器
  | 'deptSelect'    // 部门选择器
  | 'switch'        // 开关
  | 'radio'         // 单选
  | 'checkbox'      // 多选
  | 'rate'          // 评分
  | 'slider'        // 滑块
  | 'color'         // 颜色选择
  | 'custom'        // 自定义组件
  | 'formula'       // 公式/计算字段
  | 'subTable'      // 子表/可编辑表格
  | 'editableTable' // 可编辑表格(别名)
  | 'file'          // 文件上传(upload别名)
  | 'image'         // 图片上传(uploadImage别名)
  | 'user'          // 用户选择器(别名)
  | 'dept'          // 部门选择器(别名)
  | 'status'        // 状态显示
  | 'tag'           // 标签
  | 'richText'      // 富文本(editor别名)
  | 'inputNumber'   // 可编辑数字
  | 'inputSelect'   // 可编辑下拉
  | 'inputDate'     // 可编辑日期
  | 'numberRange'   // 数字范围
  | 'money'         // 金额
  | 'percent'       // 百分比
  | 'dict'          // 字典选择

/** 数据源类型 */
export type DataSourceType = 'static' | 'dict' | 'api' | 'sql' | 'business'

/** 数据源配置 */
export interface DataSourceConfig {
  type: DataSourceType
  /** 静态数据 */
  staticData?: Array<{ label: string; value: any }>
  /** 字典类型编码 */
  dictType?: string
  /** 业务数据源标识（对应 businessDataSources.key） */
  businessKey?: string
  /** API接口地址 */
  apiUrl?: string
  /** SQL语句 */
  sql?: string
  /** 标签字段 */
  labelField?: string
  /** 值字段 */
  valueField?: string
  /** 额外参数 */
  params?: Record<string, any>
}

/** 校验规则 */
export interface ValidationRule {
  type?: 'string' | 'number' | 'boolean' | 'array' | 'object' | 'email' | 'url' | 'regexp'
  required?: boolean
  message?: string
  min?: number
  max?: number
  len?: number
  pattern?: string
  validator?: string  // 自定义校验函数名
  asyncValidator?: AsyncValidatorFn  // 异步校验函数
}

/** 异步校验函数类型 */
export type AsyncValidatorFn = (value: any, formData?: Record<string, any>) => Promise<string | null>

/** 联动动作类型 */
export type LinkageActionType =
  | 'show'        // 显示字段
  | 'hide'        // 隐藏字段
  | 'enable'      // 启用字段
  | 'disable'     // 禁用字段
  | 'setValue'    // 设置值
  | 'setOptions'  // 设置选项
  | 'setRequired' // 设置必填

/** 联动规则 */
export interface LinkageRule {
  id: string
  name?: string
  /** 触发字段 */
  trigger: string
  /** 触发条件（对象或表达式字符串） */
  condition?: string | {
    operator: '==' | '!=' | '>' | '<' | '>=' | '<=' | 'in' | 'notIn' | 'empty' | 'notEmpty'
    value?: any
  }
  /** 联动动作列表 */
  actions: LinkageAction[]
}

/** 联动动作 */
export interface LinkageAction {
  type: LinkageActionType
  target: string  // 目标字段
  value?: any     // 设置的值
  options?: Array<{ label: string; value: any }>  // 设置的选项
}

/** 布局类型 */
export type LayoutType = 'horizontal' | 'vertical' | 'inline'

/** 按钮类型 */
export type ButtonType = 'primary' | 'default' | 'dashed' | 'text' | 'link' | 'danger'

/** 操作类型 */
export type ActionType = 'route' | 'modal' | 'drawer' | 'api' | 'custom'

/** 操作配置 */
export interface ActionConfig {
  type: ActionType
  /** 路由跳转配置 */
  route?: {
    name?: string
    path?: string
    query?: Record<string, any>
  }
  /** 弹窗配置 */
  modal?: {
    title?: string
    width?: number | string
    component?: string
  }
  /** 抽屉配置 */
  drawer?: {
    title?: string
    width?: number | string
    component?: string
  }
  /** API调用配置 */
  api?: {
    url: string
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
    confirm?: string  // 确认提示
    successMessage?: string
  }
  /** 自定义函数名 */
  customHandler?: string
}

/** 操作按钮 */
export interface ActionSchema {
  code: string
  name: string
  type?: ButtonType
  icon?: string
  /** 权限标识 */
  permission?: string
  /** 是否显示 */
  visible?: boolean | string  // 可以是表达式
  /** 是否禁用 */
  disabled?: boolean | string
  /** 动作配置 */
  action: ActionConfig
}

/** 配置状态 */
export type ConfigStatus = 0 | 1  // 0: 禁用, 1: 启用

/** 配置类型（参考MG-A系统） */
export type ConfigType = 'form' | 'list' | 'master-detail' | 'workbench'

/** 基础配置信息 */
export interface BaseConfigInfo {
  id?: string
  code: string
  name: string
  type: ConfigType
  moduleCode?: string
  moduleName?: string
  description?: string
  version?: number
  status?: ConfigStatus
  createBy?: string
  createTime?: string
  updateBy?: string
  updateTime?: string
}
