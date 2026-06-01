/**
 * CooMeng Low-Code Platform - 脚本生成器
 * 根据配置Schema生成Magic-API脚本
 */

import type { FormSchema } from '../types/form'
import type { ListSchema } from '../types/list'
import type { MasterDetailSchema } from '../types/master-detail'

// 脚本生成配置
export interface GeneratorConfig {
  modulePath: string      // 模块路径
  tableName: string       // 数据库表名
  primaryKey?: string     // 主键字段
  tenantEnabled?: boolean // 是否启用租户
}

/**
 * Magic-API 脚本生成器
 */
export class MagicApiGenerator {
  private config: GeneratorConfig

  constructor(config: GeneratorConfig) {
    this.config = {
      primaryKey: 'id',
      tenantEnabled: true,
      ...config,
    }
  }

  /**
   * 生成列表查询脚本
   */
  generateListScript(schema: ListSchema): string {
    const { tableName, primaryKey: _pk, tenantEnabled } = this.config
    const queryFields = schema.query?.fields || []
    const columns = schema.table?.columns || []

    // 生成SELECT字段
    const selectFields = columns.length > 0
      ? columns.map(c => this.toSnakeCase(c.field)).join(', ')
      : '*'

    // 生成WHERE条件
    const whereConditions: string[] = ['deleted = 0']
    if (tenantEnabled) {
      whereConditions.push('tenant_id = #{tenantId}')
    }

    // 生成动态查询条件
    const dynamicConditions = queryFields.map(field => {
      const snakeField = this.toSnakeCase(field.field)
      if (field.type === 'input' || field.type === 'textarea') {
        return `if (body.${field.field}) { sql += " AND ${snakeField} LIKE CONCAT('%', #{body.${field.field}}, '%')" }`
      }
      if (field.type === 'dateRange') {
        return `if (body.${field.field}Start) { sql += " AND ${snakeField} >= #{body.${field.field}Start}" }
if (body.${field.field}End) { sql += " AND ${snakeField} <= #{body.${field.field}End}" }`
      }
      return `if (body.${field.field} != null) { sql += " AND ${snakeField} = #{body.${field.field}}" }`
    })

    return `{
  "id": "${schema.code}_list",
  "name": "${schema.name}列表",
  "groupId": "${this.config.modulePath}_group",
  "method": "POST",
  "path": "/page",
  "description": "分页查询${schema.name}"
}
================================
var pageNo = body.pageNo ?: 1
var pageSize = body.pageSize ?: 10
${tenantEnabled ? 'var tenantId = header.tenantId ?: 1' : ''}

var sql = """
    SELECT ${selectFields}
    FROM ${tableName}
    WHERE ${whereConditions.join(' AND ')}
"""

${dynamicConditions.join('\n')}

sql += " ORDER BY create_time DESC"

var countSql = "SELECT COUNT(*) FROM (" + sql + ") t"
var total = db.selectInt(countSql)

sql += " LIMIT #{pageSize} OFFSET #{(pageNo - 1) * pageSize}"
var list = db.select(sql)

return {
    code: 0,
    msg: "success",
    data: {
        list: list,
        total: total,
        pageNo: pageNo,
        pageSize: pageSize
    }
}`
  }

  /**
   * 生成详情查询脚本
   */
  generateDetailScript(schema: FormSchema | ListSchema): string {
    const { tableName, primaryKey } = this.config

    return `{
  "id": "${schema.code}_get",
  "name": "${schema.name}详情",
  "groupId": "${this.config.modulePath}_group",
  "method": "GET",
  "path": "/get",
  "description": "获取${schema.name}详情"
}
================================
var ${primaryKey} = param.${primaryKey}

if (!${primaryKey}) {
    return {code: 400, msg: "参数${primaryKey}不能为空"}
}

var data = db.selectOne("""
    SELECT * FROM ${tableName}
    WHERE ${primaryKey} = #{${primaryKey}} AND deleted = 0
""")

if (!data) {
    return {code: 404, msg: "数据不存在"}
}

return {
    code: 0,
    msg: "success",
    data: data
}`
  }

  /**
   * 生成保存脚本
   */
  generateSaveScript(schema: FormSchema): string {
    const { tableName, primaryKey, tenantEnabled } = this.config
    const fields = schema.fields || []

    // 生成字段列表
    const insertFields = fields.map(f => this.toSnakeCase(f.field))
    const insertValues = fields.map(f => `#{body.${f.field}}`)
    const updateSets = fields.map(f => `${this.toSnakeCase(f.field)} = #{body.${f.field}}`)

    // 必填校验
    const requiredFields = fields.filter(f => f.required)
    const validations = requiredFields.map(f =>
      `if (!body.${f.field}) { return {code: 400, msg: "${f.label}不能为空"} }`
    )

    return `{
  "id": "${schema.code}_save",
  "name": "保存${schema.name}",
  "groupId": "${this.config.modulePath}_group",
  "method": "POST",
  "path": "/save",
  "description": "保存${schema.name}"
}
================================
import cn.hutool.core.util.IdUtil

var ${primaryKey} = body.${primaryKey}
${tenantEnabled ? 'var tenantId = header.tenantId ?: 1' : ''}
var userId = session.userId ?: 1
var now = new Date()

// 参数校验
${validations.join('\n')}

if (${primaryKey}) {
    // 更新
    var exists = db.selectInt("SELECT COUNT(*) FROM ${tableName} WHERE ${primaryKey} = #{${primaryKey}} AND deleted = 0")
    if (exists == 0) {
        return {code: 404, msg: "数据不存在"}
    }

    db.update("""
        UPDATE ${tableName} SET
            ${updateSets.join(',\n            ')},
            updater = #{userId},
            update_time = #{now}
        WHERE ${primaryKey} = #{${primaryKey}}
    """)

    return {code: 0, msg: "更新成功", data: {${primaryKey}: ${primaryKey}}}
} else {
    // 新增
    ${primaryKey} = IdUtil.fastSimpleUUID()

    db.insert("""
        INSERT INTO ${tableName} (
            ${primaryKey}, ${insertFields.join(', ')},
            creator, create_time, deleted${tenantEnabled ? ', tenant_id' : ''}
        ) VALUES (
            #{${primaryKey}}, ${insertValues.join(', ')},
            #{userId}, #{now}, 0${tenantEnabled ? ', #{tenantId}' : ''}
        )
    """)

    return {code: 0, msg: "保存成功", data: {${primaryKey}: ${primaryKey}}}
}`
  }

  /**
   * 生成删除脚本
   */
  generateDeleteScript(schema: FormSchema | ListSchema): string {
    const { tableName, primaryKey } = this.config

    return `{
  "id": "${schema.code}_delete",
  "name": "删除${schema.name}",
  "groupId": "${this.config.modulePath}_group",
  "method": "DELETE",
  "path": "/delete",
  "description": "删除${schema.name}(软删除)"
}
================================
var ${primaryKey} = param.${primaryKey}

if (!${primaryKey}) {
    return {code: 400, msg: "参数${primaryKey}不能为空"}
}

var exists = db.selectInt("SELECT COUNT(*) FROM ${tableName} WHERE ${primaryKey} = #{${primaryKey}} AND deleted = 0")
if (exists == 0) {
    return {code: 404, msg: "数据不存在"}
}

var userId = session.userId ?: 1
var now = new Date()

db.update("""
    UPDATE ${tableName} SET
        deleted = 1,
        updater = #{userId},
        update_time = #{now}
    WHERE ${primaryKey} = #{${primaryKey}}
""")

return {code: 0, msg: "删除成功"}`
  }

  /**
   * 生成主从表保存脚本
   */
  generateMasterDetailSaveScript(schema: MasterDetailSchema): string {
    const { tableName, primaryKey, tenantEnabled } = this.config
    const masterFields = schema.master?.fields || []
    const details = schema.details || []

    // 主表字段处理
    const masterInsertFields = masterFields.map(f => this.toSnakeCase(f.field))
    const masterInsertValues = masterFields.map(f => `#{body.master.${f.field}}`)
    const masterUpdateSets = masterFields.map(f => `${this.toSnakeCase(f.field)} = #{body.master.${f.field}}`)

    // 从表处理代码
    const detailsCode = details.map(detail => {
      const detailTable = detail.relationField ? `${tableName}_${detail.key}` : `${tableName}_detail`
      return `
// 处理从表: ${detail.title}
db.update("DELETE FROM ${detailTable} WHERE master_id = #{${primaryKey}}")
var ${detail.key}List = body.details?.${detail.key} ?: []
for (var item : ${detail.key}List) {
    var detailId = IdUtil.fastSimpleUUID()
    db.insert("""
        INSERT INTO ${detailTable} (id, master_id, ${detail.columns?.map(c => this.toSnakeCase(c.field)).join(', ')}, creator, create_time)
        VALUES (#{detailId}, #{${primaryKey}}, ${detail.columns?.map(c => `#{item.${c.field}}`).join(', ')}, #{userId}, #{now})
    """)
}`
    }).join('\n')

    return `{
  "id": "${schema.code}_save",
  "name": "保存${schema.name}",
  "groupId": "${this.config.modulePath}_group",
  "method": "POST",
  "path": "/save",
  "description": "保存${schema.name}(主从表)"
}
================================
import cn.hutool.core.util.IdUtil

var ${primaryKey} = body.master?.${primaryKey}
${tenantEnabled ? 'var tenantId = header.tenantId ?: 1' : ''}
var userId = session.userId ?: 1
var now = new Date()

// 开启事务
db.transaction {
    if (${primaryKey}) {
        // 更新主表
        db.update("""
            UPDATE ${tableName} SET
                ${masterUpdateSets.join(',\n                ')},
                updater = #{userId},
                update_time = #{now}
            WHERE ${primaryKey} = #{${primaryKey}}
        """)
    } else {
        // 新增主表
        ${primaryKey} = IdUtil.fastSimpleUUID()
        db.insert("""
            INSERT INTO ${tableName} (
                ${primaryKey}, ${masterInsertFields.join(', ')},
                creator, create_time, deleted${tenantEnabled ? ', tenant_id' : ''}
            ) VALUES (
                #{${primaryKey}}, ${masterInsertValues.join(', ')},
                #{userId}, #{now}, 0${tenantEnabled ? ', #{tenantId}' : ''}
            )
        """)
    }
    ${detailsCode}
}

return {code: 0, msg: "保存成功", data: {${primaryKey}: ${primaryKey}}}`
  }

  /**
   * 生成分组配置
   */
  generateGroupJson(name: string): string {
    return JSON.stringify({
      id: `${this.config.modulePath}_group`,
      name: name,
      type: 'api',
      parentId: 'cmlcp_api_group_001',
      path: `/${this.config.modulePath}`,
      description: `${name}相关接口`,
    }, null, 2)
  }

  /**
   * 驼峰转下划线
   */
  private toSnakeCase(str: string): string {
    return str.replace(/([A-Z])/g, '_$1').toLowerCase().replace(/^_/, '')
  }
}

/**
 * 生成所有脚本
 */
export function generateAllScripts(
  schema: FormSchema | ListSchema | MasterDetailSchema,
  config: GeneratorConfig
): Record<string, string> {
  const generator = new MagicApiGenerator(config)
  const scripts: Record<string, string> = {}

  scripts['group.json'] = generator.generateGroupJson(schema.name || '未命名')

  if (schema.type === 'form') {
    scripts['get.ms'] = generator.generateDetailScript(schema as FormSchema)
    scripts['save.ms'] = generator.generateSaveScript(schema as FormSchema)
    scripts['delete.ms'] = generator.generateDeleteScript(schema as FormSchema)
  } else if (schema.type === 'list') {
    scripts['page.ms'] = generator.generateListScript(schema as ListSchema)
    scripts['get.ms'] = generator.generateDetailScript(schema as ListSchema)
    scripts['delete.ms'] = generator.generateDeleteScript(schema as ListSchema)
  } else if (schema.type === 'master-detail') {
    const mdSchema = schema as MasterDetailSchema
    scripts['get.ms'] = generator.generateDetailScript({ ...mdSchema, type: 'form' } as any)
    scripts['save.ms'] = generator.generateMasterDetailSaveScript(mdSchema)
    scripts['delete.ms'] = generator.generateDeleteScript({ ...mdSchema, type: 'form' } as any)
  }

  return scripts
}

export default MagicApiGenerator
