/**
 * CooMeng Low-Code Platform - Schema解析工具
 * 提供Schema的解析、转换、合并等功能
 */

import type { FormSchema, FormFieldSchema } from '../types/form'
import type { ListSchema, ColumnSchema, QueryFieldSchema } from '../types/list'
import type { MasterDetailSchema } from '../types/master-detail'
import type { LinkageRule } from '../types/common'

export type SchemaType = 'form' | 'list' | 'master-detail'
export type AnySchema = FormSchema | ListSchema | MasterDetailSchema

/**
 * Schema解析器类
 */
export class SchemaParser {
  /**
   * 解析JSON字符串为Schema对象
   */
  static parse<T extends AnySchema>(json: string): T | null {
    try {
      const schema = JSON.parse(json) as T
      return this.validate(schema) ? schema : null
    } catch (error) {
      console.error('Schema解析失败:', error)
      return null
    }
  }

  /**
   * 序列化Schema为JSON字符串
   */
  static stringify(schema: AnySchema, pretty = true): string {
    return pretty ? JSON.stringify(schema, null, 2) : JSON.stringify(schema)
  }

  /**
   * 验证Schema是否有效
   */
  static validate(schema: AnySchema): boolean {
    if (!schema || typeof schema !== 'object') return false
    if (!schema.code || !schema.name || !schema.type) return false

    switch (schema.type) {
      case 'form':
        return this.validateFormSchema(schema as FormSchema)
      case 'list':
        return this.validateListSchema(schema as ListSchema)
      case 'master-detail':
        return this.validateMasterDetailSchema(schema as MasterDetailSchema)
      default:
        return false
    }
  }

  /**
   * 验证表单Schema
   */
  static validateFormSchema(schema: FormSchema): boolean {
    if (!Array.isArray(schema.fields)) return false

    for (const field of schema.fields) {
      if (!field.field || !field.label || !field.type) {
        return false
      }
    }

    return true
  }

  /**
   * 验证列表Schema
   */
  static validateListSchema(schema: ListSchema): boolean {
    if (!schema.table?.columns || !Array.isArray(schema.table.columns)) {
      return false
    }

    for (const col of schema.table.columns) {
      if (!col.field || !col.title) {
        return false
      }
    }

    return true
  }

  /**
   * 验证主从表Schema
   */
  static validateMasterDetailSchema(schema: MasterDetailSchema): boolean {
    if (!schema.master?.fields || !Array.isArray(schema.master.fields)) {
      return false
    }

    if (schema.details && !Array.isArray(schema.details)) {
      return false
    }

    return true
  }

  /**
   * 获取Schema类型
   */
  static getType(schema: AnySchema): SchemaType {
    return schema.type as SchemaType
  }

  /**
   * 深拷贝Schema
   */
  static clone<T extends AnySchema>(schema: T): T {
    return JSON.parse(JSON.stringify(schema))
  }

  /**
   * 合并Schema
   */
  static merge<T extends AnySchema>(base: T, override: Partial<T>): T {
    return { ...this.clone(base), ...override }
  }

  /**
   * 提取表单字段名列表
   */
  static extractFieldNames(schema: FormSchema | MasterDetailSchema): string[] {
    const names: string[] = []

    if (schema.type === 'form') {
      for (const field of (schema as FormSchema).fields) {
        names.push(field.field)
      }
    } else if (schema.type === 'master-detail') {
      const md = schema as MasterDetailSchema
      if (md.master?.fields) {
        for (const field of md.master.fields) {
          names.push(field.field)
        }
      }
    }

    return names
  }

  /**
   * 提取列表列名列表
   */
  static extractColumnNames(schema: ListSchema): string[] {
    return schema.table?.columns?.map(c => c.field) || []
  }

  /**
   * 获取字段配置
   */
  static getFieldConfig(schema: FormSchema, fieldName: string): FormFieldSchema | undefined {
    return schema.fields.find(f => f.field === fieldName)
  }

  /**
   * 获取列配置
   */
  static getColumnConfig(schema: ListSchema, fieldName: string): ColumnSchema | undefined {
    return schema.table?.columns?.find(c => c.field === fieldName)
  }

  /**
   * 添加字段
   */
  static addField(schema: FormSchema, field: FormFieldSchema, index?: number): FormSchema {
    const newSchema = this.clone(schema)
    if (index !== undefined && index >= 0 && index <= newSchema.fields.length) {
      newSchema.fields.splice(index, 0, field)
    } else {
      newSchema.fields.push(field)
    }
    return newSchema
  }

  /**
   * 移除字段
   */
  static removeField(schema: FormSchema, fieldName: string): FormSchema {
    const newSchema = this.clone(schema)
    newSchema.fields = newSchema.fields.filter(f => f.field !== fieldName)
    return newSchema
  }

  /**
   * 更新字段
   */
  static updateField(schema: FormSchema, fieldName: string, updates: Partial<FormFieldSchema>): FormSchema {
    const newSchema = this.clone(schema)
    const index = newSchema.fields.findIndex(f => f.field === fieldName)
    if (index !== -1) {
      newSchema.fields[index] = { ...newSchema.fields[index]!, ...updates } as FormFieldSchema
    }
    return newSchema
  }

  /**
   * 移动字段位置
   */
  static moveField(schema: FormSchema, fromIndex: number, toIndex: number): FormSchema {
    const newSchema = this.clone(schema)
    const [field] = newSchema.fields.splice(fromIndex, 1)!
    newSchema.fields.splice(toIndex, 0, field!)
    return newSchema
  }

  /**
   * 添加联动规则
   */
  static addLinkageRule(schema: FormSchema, rule: LinkageRule): FormSchema {
    const newSchema = this.clone(schema)
    if (!newSchema.linkages) {
      newSchema.linkages = []
    }
    newSchema.linkages.push(rule)
    return newSchema
  }

  /**
   * 移除联动规则
   */
  static removeLinkageRule(schema: FormSchema, ruleId: string): FormSchema {
    const newSchema = this.clone(schema)
    if (newSchema.linkages) {
      newSchema.linkages = newSchema.linkages.filter(r => r.id !== ruleId)
    }
    return newSchema
  }

  /**
   * 从数据库字段生成表单Schema
   */
  static generateFromDatabaseFields(
    tableName: string,
    fields: Array<{ name: string; type: string; comment?: string; nullable?: boolean }>
  ): FormSchema {
    const formFields: FormFieldSchema[] = fields.map(f => ({
      field: f.name,
      label: f.comment || f.name,
      type: this.mapDatabaseTypeToFieldType(f.type) as any,
      required: !f.nullable,
      span: 12,
    }))

    return {
      code: `form_${tableName}`,
      name: `${tableName}表单`,
      type: 'form',
      layout: {
        type: 'horizontal',
        labelWidth: 100,
        columns: 2,
      },
      fields: formFields,
    }
  }

  /**
   * 数据库类型映射到字段类型
   */
  static mapDatabaseTypeToFieldType(dbType: string): string {
    const typeMap: Record<string, string> = {
      'varchar': 'input',
      'char': 'input',
      'text': 'textarea',
      'longtext': 'richText',
      'int': 'number',
      'bigint': 'number',
      'decimal': 'number',
      'float': 'number',
      'double': 'number',
      'tinyint': 'switch',
      'date': 'date',
      'datetime': 'datetime',
      'timestamp': 'datetime',
      'time': 'time',
    }

    const lowerType = dbType.toLowerCase().split('(')[0]!
    return typeMap[lowerType] || 'input'
  }

  /**
   * 从表单Schema生成列表Schema
   */
  static formToListSchema(formSchema: FormSchema): ListSchema {
    const queryFields: QueryFieldSchema[] = formSchema.fields
      .filter(f => ['input', 'select', 'date', 'dateRange'].includes(f.type))
      .slice(0, 4)
      .map(f => ({
        field: f.field,
        label: f.label,
        type: f.type as any,
        span: 6,
      }))

    const columns: ColumnSchema[] = formSchema.fields.map(f => ({
      field: f.field,
      title: f.label,
      width: 120,
      type: this.mapFieldTypeToColumnType(f.type) as any,
    }))

    return {
      code: formSchema.code.replace('form_', 'list_'),
      name: formSchema.name.replace('表单', '列表'),
      type: 'list',
      query: {
        fields: queryFields,
        layout: { columns: 4 },
      },
      table: {
        columns,
        rowKey: 'id',
        selection: true,
        pagination: { pageSize: 10 },
      },
      toolbar: {
        buttons: [
          { key: 'create', label: '新增', type: 'create', icon: 'lucide:plus', position: 'toolbar' },
          { key: 'edit', label: '编辑', type: 'edit', icon: 'lucide:edit', position: 'row' },
          { key: 'delete', label: '删除', type: 'delete', icon: 'lucide:trash-2', position: 'row' },
        ],
      },
      api: { list: '' },
    } as ListSchema
  }

  /**
   * 字段类型映射到列类型
   */
  static mapFieldTypeToColumnType(fieldType: string): string {
    const typeMap: Record<string, string> = {
      'input': 'text',
      'textarea': 'text',
      'number': 'number',
      'select': 'dict',
      'radio': 'dict',
      'checkbox': 'dict',
      'switch': 'switch',
      'date': 'date',
      'datetime': 'datetime',
      'time': 'time',
      'upload': 'link',
      'image': 'image',
    }
    return typeMap[fieldType] || 'text'
  }
}

export default SchemaParser
