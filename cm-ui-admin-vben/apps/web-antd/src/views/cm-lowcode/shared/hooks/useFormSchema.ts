/**
 * CooMeng Low-Code Platform - 表单Schema处理Hook
 * 提供表单Schema的加载、解析、验证等功能
 */

import { ref, computed, type Ref } from 'vue'
import type { FormSchema, FieldSchema, ValidationRule } from '../types/form'

export interface UseFormSchemaOptions {
  initialSchema?: FormSchema
  autoValidate?: boolean
}

export interface FormSchemaState {
  schema: Ref<FormSchema | null>
  fields: Ref<FieldSchema[]>
  formData: Ref<Record<string, any>>
  errors: Ref<Record<string, string[]>>
  isValid: Ref<boolean>
  isDirty: Ref<boolean>
}

export function useFormSchema(options: UseFormSchemaOptions = {}) {
  const { initialSchema = null, autoValidate = true } = options

  // Schema状态
  const schema = ref<FormSchema | null>(initialSchema)
  const originalData = ref<Record<string, any>>({})
  const formData = ref<Record<string, any>>({})
  const errors = ref<Record<string, string[]>>({})
  const touched = ref<Set<string>>(new Set())

  // 计算属性
  const fields = computed(() => schema.value?.fields || [])

  const visibleFields = computed(() =>
    fields.value.filter(f => !f.hidden)
  )

  const requiredFields = computed(() =>
    fields.value.filter(f => f.required)
  )

  const isValid = computed(() =>
    Object.keys(errors.value).length === 0
  )

  const isDirty = computed(() =>
    JSON.stringify(formData.value) !== JSON.stringify(originalData.value)
  )

  // 加载Schema
  function loadSchema(newSchema: FormSchema) {
    schema.value = newSchema
    initFormData()
  }

  // 初始化表单数据
  function initFormData(data?: Record<string, any>) {
    const initialData: Record<string, any> = {}

    for (const field of fields.value) {
      if (data && data[field.field] !== undefined) {
        initialData[field.field] = data[field.field]
      } else if (field.defaultValue !== undefined) {
        initialData[field.field] = field.defaultValue
      } else {
        initialData[field.field] = getDefaultValueByType(field.type)
      }
    }

    formData.value = { ...initialData }
    originalData.value = { ...initialData }
    errors.value = {}
    touched.value = new Set()
  }

  // 根据类型获取默认值
  function getDefaultValueByType(type: string): any {
    switch (type) {
      case 'number':
        return undefined
      case 'switch':
        return false
      case 'checkbox':
      case 'multiSelect':
        return []
      default:
        return undefined
    }
  }

  // 设置字段值
  function setFieldValue(field: string, value: any) {
    formData.value[field] = value
    touched.value.add(field)

    if (autoValidate) {
      validateField(field)
    }
  }

  // 批量设置值
  function setValues(values: Record<string, any>) {
    for (const [field, value] of Object.entries(values)) {
      formData.value[field] = value
      touched.value.add(field)
    }

    if (autoValidate) {
      validate()
    }
  }

  // 获取字段值
  function getFieldValue(field: string): any {
    return formData.value[field]
  }

  // 重置表单
  function resetForm() {
    formData.value = { ...originalData.value }
    errors.value = {}
    touched.value = new Set()
  }

  // 清空表单
  function clearForm() {
    initFormData()
  }

  // 验证单个字段
  function validateField(fieldName: string): boolean {
    const field = fields.value.find(f => f.field === fieldName)
    if (!field) return true

    const value = formData.value[fieldName]
    const fieldErrors: string[] = []

    // 必填验证
    if (field.required && isEmpty(value)) {
      fieldErrors.push(`${field.label}不能为空`)
    }

    // 规则验证
    if (field.rules) {
      for (const rule of field.rules) {
        const error = validateRule(value, rule, field)
        if (error) {
          fieldErrors.push(error)
        }
      }
    }

    if (fieldErrors.length > 0) {
      errors.value[fieldName] = fieldErrors
    } else {
      delete errors.value[fieldName]
    }

    return fieldErrors.length === 0
  }

  // 验证整个表单
  function validate(): boolean {
    errors.value = {}
    let valid = true

    for (const field of fields.value) {
      if (!validateField(field.field)) {
        valid = false
      }
    }

    return valid
  }

  // 验证规则
  function validateRule(value: any, rule: ValidationRule, field: FieldSchema): string | null {
    if (isEmpty(value) && !rule.required) return null

    // 类型验证
    if (rule.type === 'email' && value) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(value)) {
        return rule.message || '请输入有效的邮箱地址'
      }
    }

    if (rule.type === 'url' && value) {
      try {
        new URL(value)
      } catch {
        return rule.message || '请输入有效的URL'
      }
    }

    // 长度验证
    if (rule.min !== undefined && value) {
      if (typeof value === 'string' && value.length < rule.min) {
        return rule.message || `${field.label}不能少于${rule.min}个字符`
      }
      if (typeof value === 'number' && value < rule.min) {
        return rule.message || `${field.label}不能小于${rule.min}`
      }
    }

    if (rule.max !== undefined && value) {
      if (typeof value === 'string' && value.length > rule.max) {
        return rule.message || `${field.label}不能超过${rule.max}个字符`
      }
      if (typeof value === 'number' && value > rule.max) {
        return rule.message || `${field.label}不能大于${rule.max}`
      }
    }

    if (rule.len !== undefined && value) {
      if (typeof value === 'string' && value.length !== rule.len) {
        return rule.message || `${field.label}长度必须为${rule.len}个字符`
      }
    }

    // 正则验证
    if (rule.pattern && value) {
      const regex = new RegExp(rule.pattern)
      if (!regex.test(value)) {
        return rule.message || `${field.label}格式不正确`
      }
    }

    return null
  }

  // 判断是否为空
  function isEmpty(value: any): boolean {
    if (value === null || value === undefined) return true
    if (typeof value === 'string' && value.trim() === '') return true
    if (Array.isArray(value) && value.length === 0) return true
    return false
  }

  // 获取字段Schema
  function getFieldSchema(fieldName: string): FieldSchema | undefined {
    return fields.value.find(f => f.field === fieldName)
  }

  // 更新字段Schema
  function updateFieldSchema(fieldName: string, updates: Partial<FieldSchema>) {
    if (!schema.value) return

    const index = schema.value.fields.findIndex(f => f.field === fieldName)
    if (index !== -1) {
      schema.value.fields[index] = {
        ...schema.value.fields[index]!,
        ...updates,
      } as FieldSchema
    }
  }

  // 获取提交数据
  function getSubmitData(): Record<string, any> {
    const data: Record<string, any> = {}

    for (const field of fields.value) {
      const value = formData.value[field.field]
      if (value !== undefined && value !== null && value !== '') {
        data[field.field] = value
      }
    }

    return data
  }

  return {
    // 状态
    schema,
    fields,
    visibleFields,
    requiredFields,
    formData,
    errors,
    isValid,
    isDirty,
    touched,

    // 方法
    loadSchema,
    initFormData,
    setFieldValue,
    setValues,
    getFieldValue,
    resetForm,
    clearForm,
    validate,
    validateField,
    getFieldSchema,
    updateFieldSchema,
    getSubmitData,
  }
}

export default useFormSchema
