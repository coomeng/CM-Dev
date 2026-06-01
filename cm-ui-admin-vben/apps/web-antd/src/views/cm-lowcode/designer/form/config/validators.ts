/**
 * CooMeng Low-Code Platform - 校验规则配置
 * 定义所有可用的校验规则及其配置
 */

import type { ValidationRule } from '../../../shared/types/form'

/**
 * 校验规则类型定义
 */
export interface ValidatorConfig {
  type: string
  label: string
  icon: string
  description: string
  configSchema?: ValidatorPropSchema[]
  generator: (config: Record<string, any>) => ValidationRule
}

/**
 * 校验属性Schema
 */
export interface ValidatorPropSchema {
  key: string
  label: string
  type: 'input' | 'number' | 'switch' | 'select'
  required?: boolean
  defaultValue?: any
  placeholder?: string
}

/**
 * 预置校验规则配置
 */
export const validatorConfigs: ValidatorConfig[] = [
  {
    type: 'required',
    label: '必填',
    icon: 'lucide:asterisk',
    description: '字段不能为空',
    configSchema: [
      { key: 'message', label: '错误提示', type: 'input', placeholder: '此项为必填项' },
    ],
    generator: (config) => ({
      required: true,
      message: config.message || '此项为必填项',
    }),
  },
  {
    type: 'email',
    label: '邮箱',
    icon: 'lucide:mail',
    description: '验证邮箱格式',
    configSchema: [
      { key: 'message', label: '错误提示', type: 'input', placeholder: '请输入有效的邮箱地址' },
    ],
    generator: (config) => ({
      type: 'email',
      message: config.message || '请输入有效的邮箱地址',
    }),
  },
  {
    type: 'url',
    label: 'URL',
    icon: 'lucide:link',
    description: '验证URL格式',
    configSchema: [
      { key: 'message', label: '错误提示', type: 'input', placeholder: '请输入有效的URL' },
    ],
    generator: (config) => ({
      type: 'url',
      message: config.message || '请输入有效的URL',
    }),
  },
  {
    type: 'mobile',
    label: '手机号',
    icon: 'lucide:phone',
    description: '验证中国大陆手机号',
    configSchema: [
      { key: 'message', label: '错误提示', type: 'input', placeholder: '请输入有效的手机号' },
    ],
    generator: (config) => ({
      pattern: '^1[3-9]\\d{9}$',
      message: config.message || '请输入有效的手机号',
    }),
  },
  {
    type: 'idCard',
    label: '身份证',
    icon: 'lucide:credit-card',
    description: '验证18位身份证号',
    configSchema: [
      { key: 'message', label: '错误提示', type: 'input', placeholder: '请输入有效的身份证号' },
    ],
    generator: (config) => ({
      pattern: '^[1-9]\\d{5}(18|19|20)\\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\\d|3[01])\\d{3}[\\dXx]$',
      message: config.message || '请输入有效的身份证号',
    }),
  },
  {
    type: 'minLength',
    label: '最小长度',
    icon: 'lucide:chevrons-right',
    description: '限制最小输入长度',
    configSchema: [
      { key: 'min', label: '最小长度', type: 'number', required: true },
      { key: 'message', label: '错误提示', type: 'input' },
    ],
    generator: (config) => ({
      min: config.min,
      message: config.message || `长度不能少于${config.min}个字符`,
    }),
  },
  {
    type: 'maxLength',
    label: '最大长度',
    icon: 'lucide:chevrons-left',
    description: '限制最大输入长度',
    configSchema: [
      { key: 'max', label: '最大长度', type: 'number', required: true },
      { key: 'message', label: '错误提示', type: 'input' },
    ],
    generator: (config) => ({
      max: config.max,
      message: config.message || `长度不能超过${config.max}个字符`,
    }),
  },
  {
    type: 'lengthRange',
    label: '长度范围',
    icon: 'lucide:move-horizontal',
    description: '限制输入长度范围',
    configSchema: [
      { key: 'min', label: '最小长度', type: 'number', required: true },
      { key: 'max', label: '最大长度', type: 'number', required: true },
      { key: 'message', label: '错误提示', type: 'input' },
    ],
    generator: (config) => ({
      min: config.min,
      max: config.max,
      message: config.message || `长度需在${config.min}-${config.max}个字符之间`,
    }),
  },
  {
    type: 'minValue',
    label: '最小值',
    icon: 'lucide:arrow-up',
    description: '限制数值最小值',
    configSchema: [
      { key: 'min', label: '最小值', type: 'number', required: true },
      { key: 'message', label: '错误提示', type: 'input' },
    ],
    generator: (config) => ({
      type: 'number',
      min: config.min,
      message: config.message || `不能小于${config.min}`,
    }),
  },
  {
    type: 'maxValue',
    label: '最大值',
    icon: 'lucide:arrow-down',
    description: '限制数值最大值',
    configSchema: [
      { key: 'max', label: '最大值', type: 'number', required: true },
      { key: 'message', label: '错误提示', type: 'input' },
    ],
    generator: (config) => ({
      type: 'number',
      max: config.max,
      message: config.message || `不能大于${config.max}`,
    }),
  },
  {
    type: 'pattern',
    label: '正则表达式',
    icon: 'lucide:regex',
    description: '自定义正则验证',
    configSchema: [
      { key: 'pattern', label: '正则表达式', type: 'input', required: true, placeholder: '^[a-zA-Z]+$' },
      { key: 'message', label: '错误提示', type: 'input', required: true },
    ],
    generator: (config) => ({
      pattern: config.pattern,
      message: config.message || '格式不正确',
    }),
  },
  {
    type: 'chinese',
    label: '中文',
    icon: 'lucide:languages',
    description: '只允许输入中文',
    configSchema: [
      { key: 'message', label: '错误提示', type: 'input', placeholder: '请输入中文字符' },
    ],
    generator: (config) => ({
      pattern: '^[\\u4e00-\\u9fa5]+$',
      message: config.message || '请输入中文字符',
    }),
  },
  {
    type: 'english',
    label: '英文',
    icon: 'lucide:case-sensitive',
    description: '只允许输入英文字母',
    configSchema: [
      { key: 'message', label: '错误提示', type: 'input', placeholder: '请输入英文字符' },
    ],
    generator: (config) => ({
      pattern: '^[a-zA-Z]+$',
      message: config.message || '请输入英文字符',
    }),
  },
  {
    type: 'alphanumeric',
    label: '字母数字',
    icon: 'lucide:binary',
    description: '只允许字母和数字',
    configSchema: [
      { key: 'message', label: '错误提示', type: 'input', placeholder: '请输入字母或数字' },
    ],
    generator: (config) => ({
      pattern: '^[a-zA-Z0-9]+$',
      message: config.message || '请输入字母或数字',
    }),
  },
  {
    type: 'number',
    label: '纯数字',
    icon: 'lucide:hash',
    description: '只允许输入数字',
    configSchema: [
      { key: 'message', label: '错误提示', type: 'input', placeholder: '请输入数字' },
    ],
    generator: (config) => ({
      pattern: '^\\d+$',
      message: config.message || '请输入数字',
    }),
  },
]

/**
 * 校验规则分组
 */
export const validatorGroups = [
  {
    key: 'basic',
    label: '基础验证',
    validators: validatorConfigs.filter(v =>
      ['required', 'email', 'url', 'mobile', 'idCard'].includes(v.type)
    ),
  },
  {
    key: 'length',
    label: '长度验证',
    validators: validatorConfigs.filter(v =>
      ['minLength', 'maxLength', 'lengthRange'].includes(v.type)
    ),
  },
  {
    key: 'value',
    label: '数值验证',
    validators: validatorConfigs.filter(v =>
      ['minValue', 'maxValue'].includes(v.type)
    ),
  },
  {
    key: 'format',
    label: '格式验证',
    validators: validatorConfigs.filter(v =>
      ['pattern', 'chinese', 'english', 'alphanumeric', 'number'].includes(v.type)
    ),
  },
]

/**
 * 根据类型获取校验规则配置
 */
export function getValidatorConfig(type: string): ValidatorConfig | undefined {
  return validatorConfigs.find(v => v.type === type)
}

/**
 * 生成校验规则
 */
export function generateRule(type: string, config: Record<string, any> = {}): ValidationRule | null {
  const validatorConfig = getValidatorConfig(type)
  if (!validatorConfig) return null
  return validatorConfig.generator(config)
}

/**
 * 解析校验规则显示文本
 */
export function getRuleDisplayText(rule: ValidationRule): string {
  if (rule.required) return '必填'
  if (rule.type === 'email') return '邮箱格式'
  if (rule.type === 'url') return 'URL格式'
  if (rule.pattern) return `正则: ${rule.pattern}`
  if (rule.min !== undefined && rule.max !== undefined) return `${rule.min}-${rule.max}`
  if (rule.min !== undefined) return `≥${rule.min}`
  if (rule.max !== undefined) return `≤${rule.max}`
  if (rule.len !== undefined) return `长度=${rule.len}`
  return '自定义规则'
}

export default {
  validatorConfigs,
  validatorGroups,
  getValidatorConfig,
  generateRule,
  getRuleDisplayText,
}
