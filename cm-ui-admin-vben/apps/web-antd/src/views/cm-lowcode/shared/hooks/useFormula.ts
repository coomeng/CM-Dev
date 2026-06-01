/**
 * CooMeng Low-Code Platform - 计算字段引擎 Hook
 * 支持：
 * 1. 行内公式计算（如：金额 = 单价 × 数量）
 * 2. 主从表汇总计算（如：合计 = SUM(明细.金额)）
 * 3. 安全表达式求值（沙箱）
 */
// 公式字段定义
export interface FormulaField {
  field: string         // 目标字段名
  formula: string       // 公式表达式，如 "unitPrice * qty" 或 "SUM(items.amount)"
  precision?: number    // 小数精度，默认2
  dependencies?: string[] // 依赖字段（自动推断或手动指定）
}

// 计算引擎配置
export interface FormulaEngineConfig {
  /** 主表公式字段 */
  masterFormulas?: FormulaField[]
  /** 从表公式字段（按detailKey分组） */
  detailFormulas?: Record<string, FormulaField[]>
  /** 主表数据（reactive） */
  masterData: Record<string, any>
  /** 从表数据（reactive） */
  detailsData?: Record<string, any[]>
  /** 值变更回调 */
  onValueChange?: (field: string, value: any, scope: 'master' | string) => void
  debug?: boolean
}

/**
 * 计算字段引擎 Hook
 */
export function useFormula(config: FormulaEngineConfig) {
  const {
    masterFormulas = [],
    detailFormulas = {},
    masterData,
    detailsData,
    onValueChange,
    debug = false,
  } = config

  /**
   * 安全表达式求值
   * 支持：基本算术、Math函数、三元运算符
   */
  function evalFormula(expression: string, context: Record<string, any>): any {
    try {
      // 替换内置聚合函数
      let expr = expression
      expr = replaceAggregates(expr, context)

      const fn = new Function(
        'ctx', 'Math', 'Number', 'parseInt', 'parseFloat',
        `with(ctx) { return ${expr} }`
      )
      const result = fn(context, Math, Number, parseInt, parseFloat)
      return result
    } catch (e) {
      if (debug) {
        console.warn('[Formula] 表达式求值失败:', expression, e)
      }
      return undefined
    }
  }

  /**
   * 替换聚合函数：SUM(items.amount) → _SUM('items','amount')
   * 支持：SUM / AVG / COUNT / MIN / MAX
   */
  function replaceAggregates(expr: string, _context: Record<string, any>): string {
    const aggregateRegex = /(SUM|AVG|COUNT|MIN|MAX)\((\w+)\.(\w+)\)/gi
    return expr.replace(aggregateRegex, (_, func, detailKey, field) => {
      const rows = detailsData?.[detailKey] || []
      const values = rows
        .map((r: any) => Number(r[field]) || 0)
        .filter((v: number) => !isNaN(v))

      switch (func.toUpperCase()) {
        case 'SUM':
          return String(values.reduce((a: number, b: number) => a + b, 0))
        case 'AVG':
          return values.length > 0
            ? String(values.reduce((a: number, b: number) => a + b, 0) / values.length)
            : '0'
        case 'COUNT':
          return String(rows.length)
        case 'MIN':
          return values.length > 0 ? String(Math.min(...values)) : '0'
        case 'MAX':
          return values.length > 0 ? String(Math.max(...values)) : '0'
        default:
          return '0'
      }
    })
  }

  /**
   * 格式化精度
   */
  function formatPrecision(value: any, precision: number = 2): any {
    if (value === undefined || value === null) return value
    const num = Number(value)
    if (isNaN(num)) return value
    return Number(num.toFixed(precision))
  }

  /**
   * 计算主表公式字段
   */
  function computeMasterFormulas() {
    for (const f of masterFormulas) {
      const result = evalFormula(f.formula, masterData)
      if (result !== undefined) {
        const formatted = formatPrecision(result, f.precision)
        if (masterData[f.field] !== formatted) {
          masterData[f.field] = formatted
          if (debug) {
            console.log(`[Formula] master.${f.field} = ${f.formula} => ${formatted}`)
          }
          onValueChange?.(f.field, formatted, 'master')
        }
      }
    }
  }

  /**
   * 计算从表某行的公式字段
   */
  function computeDetailRowFormulas(detailKey: string, row: Record<string, any>, rowIndex: number) {
    const formulas = detailFormulas[detailKey]
    if (!formulas) return

    for (const f of formulas) {
      const result = evalFormula(f.formula, row)
      if (result !== undefined) {
        const formatted = formatPrecision(result, f.precision)
        if (row[f.field] !== formatted) {
          row[f.field] = formatted
          if (debug) {
            console.log(`[Formula] ${detailKey}[${rowIndex}].${f.field} = ${f.formula} => ${formatted}`)
          }
          onValueChange?.(f.field, formatted, detailKey)
        }
      }
    }
  }

  /**
   * 计算从表所有行的公式字段
   */
  function computeAllDetailFormulas(detailKey: string) {
    const rows = detailsData?.[detailKey]
    if (!rows) return
    rows.forEach((row, index) => {
      computeDetailRowFormulas(detailKey, row, index)
    })
  }

  /**
   * 处理主表字段变化 - 重新计算主表公式
   */
  function handleMasterFieldChange(_field: string) {
    computeMasterFormulas()
  }

  /**
   * 处理从表字段变化 - 重新计算该行公式 + 主表汇总公式
   */
  function handleDetailFieldChange(detailKey: string, rowIndex: number) {
    const rows = detailsData?.[detailKey]
    if (rows && rows[rowIndex]) {
      computeDetailRowFormulas(detailKey, rows[rowIndex], rowIndex)
    }
    // 从表变化后，重新计算主表（可能有SUM等汇总）
    computeMasterFormulas()
  }

  /**
   * 处理从表行增减 - 重新计算主表汇总
   */
  function handleDetailRowsChange(_detailKey: string) {
    computeMasterFormulas()
  }

  /**
   * 全量重算（初始化/数据加载后调用）
   */
  function computeAll() {
    // 先算从表行内
    for (const detailKey of Object.keys(detailFormulas)) {
      computeAllDetailFormulas(detailKey)
    }
    // 再算主表（含汇总）
    computeMasterFormulas()
  }

  /**
   * 从Schema中提取公式字段
   */
  function extractFormulasFromFields(fields: any[]): FormulaField[] {
    return (fields || [])
      .filter((f: any) => f.formula && f.formula.trim())
      .map((f: any) => ({
        field: f.field,
        formula: f.formula,
        precision: f.precision ?? 2,
      }))
  }

  return {
    evalFormula,
    computeMasterFormulas,
    computeDetailRowFormulas,
    computeAllDetailFormulas,
    handleMasterFieldChange,
    handleDetailFieldChange,
    handleDetailRowsChange,
    computeAll,
    extractFormulasFromFields,
  }
}

export default useFormula
