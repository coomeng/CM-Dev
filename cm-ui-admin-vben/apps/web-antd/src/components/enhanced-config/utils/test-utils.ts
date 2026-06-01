/**
 * 配置测试工具库
 * 用于生成测试数据、执行测试步骤、分析错误
 * 从 MG-A 系统迁移
 */

/**
 * 数据类型定义
 */
export const DATA_TYPES = {
  STRING: 'string',
  NUMBER: 'number',
  BOOLEAN: 'boolean',
  DATE: 'date',
  DATETIME: 'datetime',
  ARRAY: 'array',
  OBJECT: 'object'
} as const

/**
 * 测试步骤类型
 */
export const STEP_TYPES = {
  BEFORE_LOAD: 'beforeLoad',
  AFTER_LOAD: 'afterLoad',
  BEFORE_SAVE: 'beforeSave',
  AFTER_SAVE: 'afterSave',
  FIELD_CHANGE: 'fieldChange'
} as const

export interface FieldConfig {
  field: string
  label?: string
  component: string
  componentProps?: Record<string, any>
}

export interface TestResult {
  success: boolean
  result: any
  error: TestError | null
  logs: LogEntry[]
  duration: number
  stepType?: string
}

export interface TestError {
  message: string
  stack?: string
  line?: number | null
}

export interface LogEntry {
  type: 'log' | 'info' | 'warn' | 'error'
  message: string
  time: number
}

export interface ErrorAnalysis {
  type: string
  message: string
  line?: number | null
  suggestions: string[]
  problemCode?: string
}

export interface ValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
}

export interface TestReport {
  total: number
  passed: number
  failed: number
  passRate: string
  totalDuration: string
  avgDuration: string
  timestamp: string
  details: TestReportDetail[]
}

export interface TestReportDetail {
  index: number
  stepType: string
  success: boolean
  duration: string
  error: string | null
}

/**
 * 根据字段类型生成测试数据
 */
export function generateTestData(field: FieldConfig): any {
  const { component, componentProps = {} } = field

  switch (component) {
    case 'a-input':
    case 'n-input':
      return componentProps.type === 'textarea'
        ? '这是一段测试文本内容，用于测试多行文本输入框的功能。\n可以包含多行内容。'
        : '测试文本_' + Math.random().toString(36).substr(2, 6)

    case 'a-input-number':
    case 'n-input-number':
      const min = componentProps.min || 0
      const max = componentProps.max || 100
      const precision = componentProps.precision || 0
      const value = Math.random() * (max - min) + min
      return Number(value.toFixed(precision))

    case 'a-select':
    case 'n-select':
    case 'dict-select':
      if (componentProps.options && componentProps.options.length > 0) {
        const randomIndex = Math.floor(Math.random() * componentProps.options.length)
        return componentProps.options[randomIndex].value
      }
      return null

    case 'a-date-picker':
    case 'n-date-picker':
      if (componentProps.type === 'daterange') {
        const start = new Date()
        const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000)
        return [start.getTime(), end.getTime()]
      } else {
        return new Date().getTime()
      }

    case 'a-time-picker':
    case 'n-time-picker':
      return new Date().getTime()

    case 'a-checkbox':
    case 'n-checkbox':
      return Math.random() > 0.5

    case 'a-switch':
    case 'n-switch':
      return Math.random() > 0.5

    case 'a-radio-group':
    case 'n-radio-group':
      if (componentProps.options && componentProps.options.length > 0) {
        const randomIndex = Math.floor(Math.random() * componentProps.options.length)
        return componentProps.options[randomIndex].value
      }
      return null

    case 'a-slider':
    case 'n-slider':
      const sliderMin = componentProps.min || 0
      const sliderMax = componentProps.max || 100
      return Math.floor(Math.random() * (sliderMax - sliderMin) + sliderMin)

    case 'a-rate':
    case 'n-rate':
      const count = componentProps.count || 5
      return Math.floor(Math.random() * count) + 1

    default:
      return ''
  }
}

/**
 * 生成完整的表单测试数据
 */
export function generateFormTestData(fields: FieldConfig[]): Record<string, any> {
  const testData: Record<string, any> = {}

  fields.forEach(field => {
    if (field.field) {
      testData[field.field] = generateTestData(field)
    }
  })

  return testData
}

/**
 * 生成明细表测试数据
 */
export function generateDetailTestData(fields: FieldConfig[], count: number = 3): any[] {
  const details: any[] = []

  for (let i = 0; i < count; i++) {
    const row = generateFormTestData(fields)
    row.id = i + 1
    details.push(row)
  }

  return details
}

/**
 * 提取错误行号
 */
function extractErrorLine(error: Error): number | null {
  if (!error.stack) return null

  const match = error.stack.match(/:(\d+):\d+/)
  return match ? parseInt(match[1]!) : null
}

/**
 * 执行测试步骤
 */
export function executeTestStep(
  stepType: string,
  code: string,
  context: { params?: any; data?: any; result?: any } = {}
): TestResult {
  const logs: LogEntry[] = []
  const startTime = Date.now()

  const logger = {
    log: (...args: any[]) => logs.push({ type: 'log', message: args.join(' '), time: Date.now() - startTime }),
    info: (...args: any[]) => logs.push({ type: 'info', message: args.join(' '), time: Date.now() - startTime }),
    warn: (...args: any[]) => logs.push({ type: 'warn', message: args.join(' '), time: Date.now() - startTime }),
    error: (...args: any[]) => logs.push({ type: 'error', message: args.join(' '), time: Date.now() - startTime })
  }

  try {
    const { params, data, result } = context

    const func = new Function(
      'params',
      'data',
      'result',
      'console',
      `
      ${code}

      if (typeof ${stepType} === 'function') {
        return ${stepType}(${stepType === 'beforeLoad' ? 'params' : stepType === 'afterSave' ? 'result, data' : 'data'});
      }
      `
    )

    const execResult = func(params, data, result, logger)
    const endTime = Date.now()

    return {
      success: true,
      result: execResult,
      error: null,
      logs,
      duration: endTime - startTime
    }
  } catch (error: any) {
    const endTime = Date.now()

    return {
      success: false,
      result: null,
      error: {
        message: error.message,
        stack: error.stack,
        line: extractErrorLine(error)
      },
      logs,
      duration: endTime - startTime
    }
  }
}

/**
 * 检测错误类型
 */
function detectErrorType(message: string): string {
  if (message.includes('is not defined')) return 'ReferenceError'
  if (message.includes('Cannot read property')) return 'TypeError'
  if (message.includes('Unexpected token')) return 'SyntaxError'
  if (message.includes('is not a function')) return 'TypeError'
  return 'Error'
}

/**
 * 分析错误
 */
export function analyzeError(error: TestError | null, code: string): ErrorAnalysis | null {
  if (!error) return null

  const analysis: ErrorAnalysis = {
    type: detectErrorType(error.message),
    message: error.message,
    line: error.line,
    suggestions: []
  }

  switch (analysis.type) {
    case 'ReferenceError':
      analysis.suggestions = [
        '检查变量名是否拼写正确',
        '确认变量是否已定义',
        '检查作用域是否正确'
      ]
      break

    case 'TypeError':
      analysis.suggestions = [
        '检查对象是否为 null 或 undefined',
        '确认方法是否存在',
        '检查数据类型是否匹配'
      ]
      break

    case 'SyntaxError':
      analysis.suggestions = [
        '检查语法是否正确',
        '确认括号、引号是否匹配',
        '检查是否缺少分号或逗号'
      ]
      break

    default:
      analysis.suggestions = [
        '检查代码逻辑',
        '查看控制台日志',
        '使用 console.log 调试'
      ]
  }

  if (error.line && code) {
    const lines = code.split('\n')
    if (error.line <= lines.length) {
      analysis.problemCode = lines[error.line - 1]
    }
  }

  return analysis
}

/**
 * 验证配置
 */
export function validateConfig(config: any): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  if (config.lifecycle) {
    const hooks = ['beforeLoad', 'afterLoad', 'beforeSave', 'afterSave']
    hooks.forEach(hook => {
      if (config.lifecycle[hook]) {
        const code = config.lifecycle[hook].trim()

        if (!code.includes(`function ${hook}`)) {
          warnings.push(`${hook}: 建议定义函数 function ${hook}()`)
        }

        const emptyFunctionPattern = /function\s+\w+\s*\([^)]*\)\s*\{\s*\}/
        if (emptyFunctionPattern.test(code)) {
          warnings.push(`${hook}: 函数体为空，没有任何业务逻辑`)
        }

        if ((hook === 'beforeLoad' || hook === 'beforeSave') &&
            !code.includes('return') &&
            !emptyFunctionPattern.test(code)) {
          warnings.push(`${hook}: 建议返回处理后的数据`)
        }

        try {
          new Function(code)
        } catch (error: any) {
          errors.push(`${hook}: ${error.message}`)
        }
      }
    })
  }

  if (config.fields) {
    config.fields.forEach((field: any, index: number) => {
      if (!field.field) {
        errors.push(`字段 ${index + 1}: 缺少 field 属性`)
      }
      if (!field.label) {
        warnings.push(`字段 ${index + 1}: 缺少 label 属性`)
      }
      if (!field.component) {
        errors.push(`字段 ${index + 1}: 缺少 component 属性`)
      }
    })
  }

  if (config.sql) {
    if (!config.sql.table) {
      errors.push('SQL 配置: 缺少表名')
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  }
}

/**
 * 生成测试报告
 */
export function generateTestReport(testResults: TestResult[]): TestReport {
  const total = testResults.length
  const passed = testResults.filter(r => r.success).length
  const failed = total - passed
  const passRate = total > 0 ? ((passed / total) * 100).toFixed(2) : '0'

  const totalDuration = testResults.reduce((sum, r) => sum + (r.duration || 0), 0)
  const avgDuration = total > 0 ? (totalDuration / total).toFixed(2) : '0'

  return {
    total,
    passed,
    failed,
    passRate: `${passRate}%`,
    totalDuration: `${totalDuration}ms`,
    avgDuration: `${avgDuration}ms`,
    timestamp: new Date().toISOString(),
    details: testResults.map((r, index) => ({
      index: index + 1,
      stepType: r.stepType || '',
      success: r.success,
      duration: `${r.duration}ms`,
      error: r.error ? r.error.message : null
    }))
  }
}

/**
 * 导出测试报告为 Markdown
 */
export function exportReportMarkdown(report: TestReport): string {
  return `# 测试报告

## 测试概要

- **测试时间**: ${report.timestamp}
- **总计测试**: ${report.total} 个
- **通过**: ${report.passed} 个
- **失败**: ${report.failed} 个
- **通过率**: ${report.passRate}
- **总耗时**: ${report.totalDuration}
- **平均耗时**: ${report.avgDuration}

## 测试详情

| 序号 | 步骤类型 | 状态 | 耗时 | 错误信息 |
|------|---------|------|------|---------|
${report.details.map(d =>
  `| ${d.index} | ${d.stepType} | ${d.success ? '✅ 通过' : '❌ 失败'} | ${d.duration} | ${d.error || '-'} |`
).join('\n')}
`
}

/**
 * 性能基准测试
 */
export function benchmark(fn: () => void, iterations: number = 100) {
  const times: number[] = []

  for (let i = 0; i < iterations; i++) {
    const start = performance.now()
    fn()
    const end = performance.now()
    times.push(end - start)
  }

  times.sort((a, b) => a - b)

  const min = times[0]
  const max = times[times.length - 1]!
  const avg = times.reduce((sum, t) => sum + t, 0) / times.length
  const median = times[Math.floor(times.length / 2)]!

  return {
    iterations,
    min: `${min!.toFixed(2)}ms`,
    max: `${max.toFixed(2)}ms`,
    avg: `${avg.toFixed(2)}ms`,
    median: `${median.toFixed(2)}ms`
  }
}
