/**
 * CooMeng Low-Code Platform - 字段定义配置
 * 定义所有可用的表单字段类型及其默认属性
 */

import type { FieldSchema } from '../../../shared/types/form'

/**
 * 字段类型定义
 */
export interface FieldTypeConfig {
  type: string
  label: string
  icon: string
  group: 'basic' | 'advanced' | 'layout' | 'custom'
  defaultProps?: Partial<FieldSchema>
  component?: string
  propsSchema?: PropSchema[]
}

/**
 * 属性Schema定义
 */
export interface PropSchema {
  key: string
  label: string
  type: 'input' | 'number' | 'switch' | 'select' | 'textarea' | 'json'
  defaultValue?: any
  options?: Array<{ label: string; value: any }>
  placeholder?: string
  tooltip?: string
}

/**
 * 基础字段类型
 */
export const basicFields: FieldTypeConfig[] = [
  {
    type: 'input',
    label: '单行文本',
    icon: 'lucide:type',
    group: 'basic',
    defaultProps: {
      placeholder: '请输入',
      span: 12,
    },
    propsSchema: [
      { key: 'maxLength', label: '最大长度', type: 'number' },
      { key: 'showCount', label: '显示计数', type: 'switch' },
      { key: 'allowClear', label: '允许清空', type: 'switch', defaultValue: true },
    ],
  },
  {
    type: 'textarea',
    label: '多行文本',
    icon: 'lucide:align-left',
    group: 'basic',
    defaultProps: {
      placeholder: '请输入',
      span: 24,
    },
    propsSchema: [
      { key: 'rows', label: '行数', type: 'number', defaultValue: 4 },
      { key: 'maxLength', label: '最大长度', type: 'number' },
      { key: 'showCount', label: '显示计数', type: 'switch' },
    ],
  },
  {
    type: 'number',
    label: '数字输入',
    icon: 'lucide:hash',
    group: 'basic',
    defaultProps: {
      placeholder: '请输入',
      span: 12,
    },
    propsSchema: [
      { key: 'min', label: '最小值', type: 'number' },
      { key: 'max', label: '最大值', type: 'number' },
      { key: 'step', label: '步长', type: 'number', defaultValue: 1 },
      { key: 'precision', label: '精度', type: 'number' },
    ],
  },
  {
    type: 'select',
    label: '下拉选择',
    icon: 'lucide:chevron-down',
    group: 'basic',
    defaultProps: {
      placeholder: '请选择',
      span: 12,
    },
    propsSchema: [
      { key: 'allowClear', label: '允许清空', type: 'switch', defaultValue: true },
      { key: 'showSearch', label: '可搜索', type: 'switch' },
    ],
  },
  {
    type: 'multiSelect',
    label: '多选下拉',
    icon: 'lucide:list',
    group: 'basic',
    defaultProps: {
      placeholder: '请选择',
      span: 12,
    },
    propsSchema: [
      { key: 'maxTagCount', label: '最大标签数', type: 'number' },
      { key: 'showSearch', label: '可搜索', type: 'switch' },
    ],
  },
  {
    type: 'radio',
    label: '单选框',
    icon: 'lucide:circle-dot',
    group: 'basic',
    defaultProps: {
      span: 12,
    },
    propsSchema: [
      { key: 'buttonStyle', label: '按钮样式', type: 'select', options: [
        { label: '默认', value: 'outline' },
        { label: '填充', value: 'solid' },
      ]},
    ],
  },
  {
    type: 'checkbox',
    label: '多选框',
    icon: 'lucide:check-square',
    group: 'basic',
    defaultProps: {
      span: 12,
    },
  },
  {
    type: 'switch',
    label: '开关',
    icon: 'lucide:toggle-left',
    group: 'basic',
    defaultProps: {
      span: 12,
    },
    propsSchema: [
      { key: 'checkedChildren', label: '选中文本', type: 'input' },
      { key: 'unCheckedChildren', label: '未选中文本', type: 'input' },
    ],
  },
]

/**
 * 高级字段类型
 */
export const advancedFields: FieldTypeConfig[] = [
  {
    type: 'date',
    label: '日期选择',
    icon: 'lucide:calendar',
    group: 'advanced',
    defaultProps: {
      placeholder: '请选择日期',
      span: 12,
    },
    propsSchema: [
      { key: 'format', label: '显示格式', type: 'input', defaultValue: 'YYYY-MM-DD' },
      { key: 'showTime', label: '显示时间', type: 'switch' },
    ],
  },
  {
    type: 'datetime',
    label: '日期时间',
    icon: 'lucide:calendar-clock',
    group: 'advanced',
    defaultProps: {
      placeholder: '请选择日期时间',
      span: 12,
    },
    propsSchema: [
      { key: 'format', label: '显示格式', type: 'input', defaultValue: 'YYYY-MM-DD HH:mm:ss' },
    ],
  },
  {
    type: 'dateRange',
    label: '日期范围',
    icon: 'lucide:calendar-range',
    group: 'advanced',
    defaultProps: {
      span: 12,
    },
    propsSchema: [
      { key: 'format', label: '显示格式', type: 'input', defaultValue: 'YYYY-MM-DD' },
    ],
  },
  {
    type: 'time',
    label: '时间选择',
    icon: 'lucide:clock',
    group: 'advanced',
    defaultProps: {
      placeholder: '请选择时间',
      span: 12,
    },
    propsSchema: [
      { key: 'format', label: '显示格式', type: 'input', defaultValue: 'HH:mm:ss' },
    ],
  },
  {
    type: 'upload',
    label: '文件上传',
    icon: 'lucide:upload',
    group: 'advanced',
    defaultProps: {
      span: 24,
    },
    propsSchema: [
      { key: 'maxCount', label: '最大数量', type: 'number', defaultValue: 1 },
      { key: 'maxSize', label: '最大大小(MB)', type: 'number', defaultValue: 10 },
      { key: 'accept', label: '文件类型', type: 'input', placeholder: '.pdf,.doc,.docx' },
    ],
  },
  {
    type: 'image',
    label: '图片上传',
    icon: 'lucide:image',
    group: 'advanced',
    defaultProps: {
      span: 24,
    },
    propsSchema: [
      { key: 'maxCount', label: '最大数量', type: 'number', defaultValue: 1 },
      { key: 'maxSize', label: '最大大小(MB)', type: 'number', defaultValue: 5 },
      { key: 'accept', label: '文件类型', type: 'input', defaultValue: 'image/*' },
    ],
  },
  {
    type: 'treeSelect',
    label: '树形选择',
    icon: 'lucide:git-branch',
    group: 'advanced',
    defaultProps: {
      placeholder: '请选择',
      span: 12,
    },
    propsSchema: [
      { key: 'multiple', label: '多选', type: 'switch' },
      { key: 'showSearch', label: '可搜索', type: 'switch' },
      { key: 'treeCheckable', label: '可勾选', type: 'switch' },
    ],
  },
  {
    type: 'cascader',
    label: '级联选择',
    icon: 'lucide:layers',
    group: 'advanced',
    defaultProps: {
      placeholder: '请选择',
      span: 12,
    },
    propsSchema: [
      { key: 'changeOnSelect', label: '选择即改变', type: 'switch' },
      { key: 'showSearch', label: '可搜索', type: 'switch' },
    ],
  },
]

/**
 * 其他字段类型
 */
export const otherFields: FieldTypeConfig[] = [
  {
    type: 'rate',
    label: '评分',
    icon: 'lucide:star',
    group: 'advanced',
    defaultProps: {
      span: 12,
    },
    propsSchema: [
      { key: 'count', label: '星星数量', type: 'number', defaultValue: 5 },
      { key: 'allowHalf', label: '允许半星', type: 'switch' },
    ],
  },
  {
    type: 'slider',
    label: '滑块',
    icon: 'lucide:sliders',
    group: 'advanced',
    defaultProps: {
      span: 12,
    },
    propsSchema: [
      { key: 'min', label: '最小值', type: 'number', defaultValue: 0 },
      { key: 'max', label: '最大值', type: 'number', defaultValue: 100 },
      { key: 'step', label: '步长', type: 'number', defaultValue: 1 },
      { key: 'range', label: '范围选择', type: 'switch' },
    ],
  },
  {
    type: 'color',
    label: '颜色选择',
    icon: 'lucide:palette',
    group: 'advanced',
    defaultProps: {
      span: 12,
    },
  },
  {
    type: 'richText',
    label: '富文本',
    icon: 'lucide:file-text',
    group: 'advanced',
    defaultProps: {
      span: 24,
    },
    propsSchema: [
      { key: 'height', label: '编辑器高度', type: 'number', defaultValue: 300 },
    ],
  },
]

/**
 * 所有字段类型
 */
export const allFields: FieldTypeConfig[] = [
  ...basicFields,
  ...advancedFields,
  ...otherFields,
]

/**
 * 字段分组
 */
export const fieldGroups = [
  { key: 'basic', label: '基础字段', fields: basicFields },
  { key: 'advanced', label: '高级字段', fields: advancedFields },
  { key: 'other', label: '其他字段', fields: otherFields },
]

/**
 * 根据类型获取字段配置
 */
export function getFieldConfig(type: string): FieldTypeConfig | undefined {
  return allFields.find(f => f.type === type)
}

/**
 * 创建默认字段Schema
 */
export function createDefaultFieldSchema(type: string): FieldSchema {
  const config = getFieldConfig(type)
  return {
    field: `field_${Date.now()}`,
    label: config?.label || '新字段',
    type: type as any,
    span: 12,
    ...(config?.defaultProps || {}),
  }
}

export default {
  basicFields,
  advancedFields,
  otherFields,
  allFields,
  fieldGroups,
  getFieldConfig,
  createDefaultFieldSchema,
}
