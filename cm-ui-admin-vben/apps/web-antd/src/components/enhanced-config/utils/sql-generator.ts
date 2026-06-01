/**
 * SQL 生成工具
 * 用于将可视化配置转换为 SQL 语句
 * 从 MG-A 系统迁移
 */

export interface WhereCondition {
  type?: 'condition' | 'group'
  field?: string
  operator?: string
  value?: any
  valueType?: 'string' | 'number' | 'boolean' | 'date' | 'datetime'
  logic?: 'AND' | 'OR'
  conditions?: WhereCondition[]
}

export interface OrderByItem {
  field: string
  direction?: 'ASC' | 'DESC'
  nulls?: string
}

export interface GroupByConfig {
  fields: string[]
  having?: HavingCondition[]
}

export interface HavingCondition {
  aggregate: 'COUNT' | 'SUM' | 'AVG' | 'MAX' | 'MIN'
  field?: string
  operator: string
  value: any
  valueType?: string
}

export interface JoinConfig {
  type?: 'INNER' | 'LEFT' | 'RIGHT' | 'FULL'
  table: string
  alias?: string
  conditions: JoinCondition[]
}

export interface JoinCondition {
  leftField: string
  operator?: string
  rightField: string
  logic?: 'AND' | 'OR'
}

export interface SQLConfig {
  table: string
  alias?: string
  fields?: string[]
  where?: WhereCondition[]
  join?: JoinConfig[]
  groupBy?: GroupByConfig
  orderBy?: OrderByItem[]
  limit?: number
  offset?: number
}

/**
 * 格式化值
 */
function formatValue(value: any, valueType: string = 'string', isLike: boolean = false): string {
  if (value === null || value === undefined) {
    return 'NULL'
  }

  // 检查是否是变量引用（以 $ 开头）
  if (typeof value === 'string' && value.startsWith('${') && value.endsWith('}')) {
    return value
  }

  // 检查是否是参数引用（以 # 开头）
  if (typeof value === 'string' && value.startsWith('#{') && value.endsWith('}')) {
    return value
  }

  switch (valueType) {
    case 'number':
      return String(Number(value))

    case 'boolean':
      return value ? 'TRUE' : 'FALSE'

    case 'date':
      if (value instanceof Date) {
        return `'${value.toISOString().split('T')[0]}'`
      }
      return `'${value}'`

    case 'datetime':
      if (value instanceof Date) {
        return `'${value.toISOString().replace('T', ' ').split('.')[0]}'`
      }
      return `'${value}'`

    case 'string':
    default:
      if (isLike && !String(value).includes('%')) {
        return `'%${value}%'`
      }
      return `'${value}'`
  }
}

/**
 * 生成 WHERE 子句
 */
export function generateWhere(conditions: WhereCondition[]): string {
  if (!conditions || conditions.length === 0) {
    return ''
  }

  const clauses: string[] = []

  function processCondition(condition: WhereCondition, _isNested: boolean = false): string {
    if (condition.type === 'group' && condition.conditions) {
      // 处理分组条件
      const groupClauses: string[] = []
      condition.conditions.forEach(c => {
        const clause = processCondition(c, true)
        if (clause) {
          groupClauses.push(clause)
        }
      })

      if (groupClauses.length > 0) {
        const groupSql = groupClauses.join(` ${condition.logic || 'AND'} `)
        return `(${groupSql})`
      }
      return ''
    } else {
      // 处理单个条件
      const { field, operator, value, valueType } = condition

      if (!field || !operator) {
        return ''
      }

      // 处理不同的操作符
      switch (operator) {
        case '=':
        case '!=':
        case '>':
        case '>=':
        case '<':
        case '<=':
          return `${field} ${operator} ${formatValue(value, valueType)}`

        case 'LIKE':
        case 'NOT LIKE':
          return `${field} ${operator} ${formatValue(value, 'string', true)}`

        case 'IN':
        case 'NOT IN':
          if (Array.isArray(value)) {
            const values = value.map(v => formatValue(v, valueType)).join(', ')
            return `${field} ${operator} (${values})`
          }
          return `${field} ${operator} (${value})`

        case 'BETWEEN':
          if (Array.isArray(value) && value.length === 2) {
            return `${field} BETWEEN ${formatValue(value[0], valueType)} AND ${formatValue(value[1], valueType)}`
          }
          return ''

        case 'IS NULL':
          return `${field} IS NULL`

        case 'IS NOT NULL':
          return `${field} IS NOT NULL`

        default:
          return `${field} ${operator} ${formatValue(value, valueType)}`
      }
    }
  }

  conditions.forEach((condition, index) => {
    const clause = processCondition(condition)
    if (clause) {
      if (index > 0 && condition.logic) {
        clauses.push(`${condition.logic} ${clause}`)
      } else {
        clauses.push(clause)
      }
    }
  })

  return clauses.length > 0 ? `WHERE ${clauses.join(' ')}` : ''
}

/**
 * 生成 ORDER BY 子句
 */
export function generateOrderBy(orders: OrderByItem[]): string {
  if (!orders || orders.length === 0) {
    return ''
  }

  const clauses = orders
    .filter(order => order.field)
    .map(order => {
      const direction = order.direction || 'ASC'
      const nulls = order.nulls ? ` ${order.nulls}` : ''
      return `${order.field} ${direction}${nulls}`
    })

  return clauses.length > 0 ? `ORDER BY ${clauses.join(', ')}` : ''
}

/**
 * 生成 GROUP BY 子句
 */
export function generateGroupBy(groupConfig: GroupByConfig): string {
  if (!groupConfig || !groupConfig.fields || groupConfig.fields.length === 0) {
    return ''
  }

  const groupBy = `GROUP BY ${groupConfig.fields.join(', ')}`

  // 处理 HAVING 子句
  if (groupConfig.having && groupConfig.having.length > 0) {
    const havingClauses = groupConfig.having
      .filter(h => h.aggregate && h.operator && h.value !== undefined && h.value !== '')
      .map(h => {
        const { aggregate, field, operator, value, valueType } = h
        const aggregateExpr = (field && field !== '*') ? `${aggregate}(${field})` : `${aggregate}(*)`
        return `${aggregateExpr} ${operator} ${formatValue(value, valueType)}`
      })

    if (havingClauses.length > 0) {
      return `${groupBy} HAVING ${havingClauses.join(' AND ')}`
    }
  }

  return groupBy
}

/**
 * 生成 JOIN 子句
 */
export function generateJoin(joins: JoinConfig[]): string {
  if (!joins || joins.length === 0) {
    return ''
  }

  return joins
    .filter(join => join.table && join.conditions && join.conditions.length > 0)
    .map(join => {
      const joinType = join.type || 'INNER'
      const table = join.alias ? `${join.table} AS ${join.alias}` : join.table

      const onClauses = join.conditions
        .filter(c => c.leftField && c.rightField)
        .map(c => {
          const operator = c.operator || '='
          return `${c.leftField} ${operator} ${c.rightField}`
        })

      if (onClauses.length > 0) {
        return `${joinType} JOIN ${table} ON ${onClauses.join(' AND ')}`
      }
      return ''
    })
    .filter(Boolean)
    .join('\n')
}

/**
 * 生成完整的 SELECT 语句
 */
export function generateSelectSQL(config: SQLConfig): string {
  const {
    table,
    alias,
    fields = ['*'],
    where,
    join,
    groupBy,
    orderBy,
    limit,
    offset
  } = config

  if (!table) {
    return ''
  }

  const parts: string[] = []

  // SELECT
  let selectFields = '*'
  if (Array.isArray(fields)) {
    selectFields = fields.length > 0 ? fields.join(', ') : '*'
  } else if (fields) {
    selectFields = fields as unknown as string
  }
  parts.push(`SELECT ${selectFields}`)

  // FROM
  const fromTable = alias ? `${table} AS ${alias}` : table
  parts.push(`FROM ${fromTable}`)

  // JOIN
  if (join && join.length > 0) {
    const joinClause = generateJoin(join)
    if (joinClause) {
      parts.push(joinClause)
    }
  }

  // WHERE
  if (where && where.length > 0) {
    const whereClause = generateWhere(where)
    if (whereClause) {
      parts.push(whereClause)
    }
  }

  // GROUP BY
  if (groupBy) {
    const groupByClause = generateGroupBy(groupBy)
    if (groupByClause) {
      parts.push(groupByClause)
    }
  }

  // ORDER BY
  if (orderBy && orderBy.length > 0) {
    const orderByClause = generateOrderBy(orderBy)
    if (orderByClause) {
      parts.push(orderByClause)
    }
  }

  // LIMIT & OFFSET
  if (limit) {
    parts.push(`LIMIT ${limit}`)
  }
  if (offset) {
    parts.push(`OFFSET ${offset}`)
  }

  return parts.join('\n')
}

/**
 * 验证 SQL 配置
 */
export function validateSQLConfig(config: SQLConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  // 验证表名
  if (!config.table) {
    errors.push('表名不能为空')
  }

  // 验证 WHERE 条件
  if (config.where && config.where.length > 0) {
    config.where.forEach((condition, index) => {
      if (condition.type !== 'group' && !condition.field) {
        errors.push(`WHERE 条件 ${index + 1}: 字段不能为空`)
      }
      if (condition.type !== 'group' && !condition.operator) {
        errors.push(`WHERE 条件 ${index + 1}: 操作符不能为空`)
      }
    })
  }

  // 验证 JOIN
  if (config.join && config.join.length > 0) {
    config.join.forEach((join, index) => {
      if (!join.table) {
        errors.push(`JOIN ${index + 1}: 关联表名不能为空`)
      }
      if (!join.conditions || join.conditions.length === 0) {
        errors.push(`JOIN ${index + 1}: 关联条件不能为空`)
      }
    })
  }

  // 验证 GROUP BY
  if (config.groupBy) {
    if (!config.groupBy.fields || config.groupBy.fields.length === 0) {
      errors.push('GROUP BY: 分组字段不能为空')
    }
  }

  return {
    valid: errors.length === 0,
    errors
  }
}

/**
 * 格式化 SQL（添加缩进和换行）
 */
export function formatSQL(sql: string): string {
  if (!sql) return ''

  return sql
    .replace(/\n/g, '\n')
    .replace(/SELECT/g, 'SELECT')
    .replace(/FROM/g, '\nFROM')
    .replace(/WHERE/g, '\nWHERE')
    .replace(/AND/g, '\n  AND')
    .replace(/OR/g, '\n  OR')
    .replace(/JOIN/g, '\nJOIN')
    .replace(/GROUP BY/g, '\nGROUP BY')
    .replace(/HAVING/g, '\nHAVING')
    .replace(/ORDER BY/g, '\nORDER BY')
    .replace(/LIMIT/g, '\nLIMIT')
    .replace(/OFFSET/g, '\nOFFSET')
}

/**
 * 解析 SQL 为配置对象（简单实现）
 */
export function parseSQL(sql: string): Partial<SQLConfig> {
  const config: Partial<SQLConfig> = {
    table: '',
    where: [],
    orderBy: [],
    groupBy: undefined,
    join: []
  }

  // 提取表名
  const fromMatch = sql.match(/FROM\s+(\w+)/i)
  if (fromMatch) {
    config.table = fromMatch[1]
  }

  // 提取 WHERE 条件（简化版）
  const whereMatch = sql.match(/WHERE\s+(.+?)(?:GROUP|ORDER|LIMIT|$)/is)
  if (whereMatch) {
    const whereClause = whereMatch[1]!.trim()
    const conditions = whereClause.split(/\s+AND\s+/i)
    config.where = conditions.map(c => {
      const parts = c.trim().match(/(\w+)\s*([=<>!]+|LIKE|IN)\s*(.+)/)
      if (parts) {
        return {
          field: parts[1]!,
          operator: parts[2]!,
          value: parts[3]!.replace(/'/g, '')
        }
      }
      return null
    }).filter(Boolean) as WhereCondition[]
  }

  // 提取 ORDER BY
  const orderMatch = sql.match(/ORDER BY\s+(.+?)(?:LIMIT|$)/is)
  if (orderMatch) {
    const orderClause = orderMatch[1]!.trim()
    const orders = orderClause.split(',')
    const parsedOrders: OrderByItem[] = []
    orders.forEach(o => {
      const parts = o.trim().split(/\s+/)
      const field = parts[0]
      if (field) {
        parsedOrders.push({
          field,
          direction: (parts[1]?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC') as 'ASC' | 'DESC'
        })
      }
    })
    config.orderBy = parsedOrders
  }

  return config
}
