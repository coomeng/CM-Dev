/**
 * 智能提示提供者
 * 为 Monaco Editor 提供代码补全建议
 * 从 MG-A 系统迁移
 */

export interface Suggestion {
  label: string
  kind: string
  insertText: string
  detail: string
  documentation: string
}

// beforeLoad 钩子的智能提示
export const beforeLoadSuggestions: Suggestion[] = [
  {
    label: 'params',
    kind: 'Variable',
    insertText: 'params',
    detail: '查询参数对象',
    documentation: '包含查询所需的所有参数，如 id、filters 等'
  },
  {
    label: 'params.id',
    kind: 'Property',
    insertText: 'params.id',
    detail: '记录ID',
    documentation: '要查询的记录ID'
  },
  {
    label: 'params.filters',
    kind: 'Property',
    insertText: 'params.filters',
    detail: '过滤条件对象',
    documentation: '查询的过滤条件'
  },
  {
    label: 'params.startDate',
    kind: 'Property',
    insertText: 'params.startDate',
    detail: '开始日期',
    documentation: '查询日期范围的开始日期'
  },
  {
    label: 'params.endDate',
    kind: 'Property',
    insertText: 'params.endDate',
    detail: '结束日期',
    documentation: '查询日期范围的结束日期'
  }
]

// afterLoad 钩子的智能提示
export const afterLoadSuggestions: Suggestion[] = [
  {
    label: 'data',
    kind: 'Variable',
    insertText: 'data',
    detail: '查询返回的数据对象',
    documentation: '包含 master（主表）和 details（明细）数据'
  },
  {
    label: 'data.master',
    kind: 'Property',
    insertText: 'data.master',
    detail: '主表数据对象',
    documentation: '主表的所有字段数据'
  },
  {
    label: 'data.details',
    kind: 'Property',
    insertText: 'data.details',
    detail: '明细数据数组',
    documentation: '明细表的所有记录数组'
  },
  {
    label: 'Array.forEach',
    kind: 'Method',
    insertText: 'forEach(item => {\n\t$0\n})',
    detail: '遍历数组',
    documentation: '遍历数组的每个元素'
  },
  {
    label: 'Array.map',
    kind: 'Method',
    insertText: 'map(item => {\n\treturn $0\n})',
    detail: '映射数组',
    documentation: '将数组转换为新数组'
  },
  {
    label: 'Array.filter',
    kind: 'Method',
    insertText: 'filter(item => $0)',
    detail: '过滤数组',
    documentation: '过滤数组元素'
  },
  {
    label: 'Array.reduce',
    kind: 'Method',
    insertText: 'reduce((sum, item) => sum + $0, 0)',
    detail: '归约数组',
    documentation: '将数组归约为单个值'
  }
]

// beforeSave 钩子的智能提示
export const beforeSaveSuggestions: Suggestion[] = [
  {
    label: 'data',
    kind: 'Variable',
    insertText: 'data',
    detail: '要保存的数据对象',
    documentation: '包含 master（主表）和 details（明细）数据'
  },
  {
    label: 'data.master',
    kind: 'Property',
    insertText: 'data.master',
    detail: '主表数据对象',
    documentation: '要保存的主表数据'
  },
  {
    label: 'data.details',
    kind: 'Property',
    insertText: 'data.details',
    detail: '明细数据数组',
    documentation: '要保存的明细数据数组'
  },
  {
    label: 'throw new Error',
    kind: 'Snippet',
    insertText: "throw new Error('$0')",
    detail: '抛出错误',
    documentation: '抛出错误以阻止保存'
  },
  {
    label: 'message.error',
    kind: 'Function',
    insertText: "message.error('$0')",
    detail: '显示错误消息',
    documentation: '显示错误提示消息'
  },
  {
    label: 'message.warning',
    kind: 'Function',
    insertText: "message.warning('$0')",
    detail: '显示警告消息',
    documentation: '显示警告提示消息'
  }
]

// afterSave 钩子的智能提示
export const afterSaveSuggestions: Suggestion[] = [
  {
    label: 'result',
    kind: 'Variable',
    insertText: 'result',
    detail: '保存结果对象',
    documentation: '保存操作返回的结果，通常包含保存后的 ID'
  },
  {
    label: 'result.id',
    kind: 'Property',
    insertText: 'result.id',
    detail: '保存后的记录ID',
    documentation: '新增记录的ID或更新记录的ID'
  },
  {
    label: 'data',
    kind: 'Variable',
    insertText: 'data',
    detail: '已保存的数据对象',
    documentation: '已经保存到数据库的数据'
  },
  {
    label: 'message.success',
    kind: 'Function',
    insertText: "message.success('$0')",
    detail: '显示成功消息',
    documentation: '显示成功提示消息'
  },
  {
    label: 'router.back',
    kind: 'Function',
    insertText: 'router.back()',
    detail: '返回上一页',
    documentation: '返回到上一个路由页面'
  },
  {
    label: 'router.push',
    kind: 'Function',
    insertText: "router.push('$0')",
    detail: '跳转到指定页面',
    documentation: '跳转到指定的路由路径'
  }
]

// 字段变化事件的智能提示
export const fieldChangeSuggestions: Suggestion[] = [
  {
    label: 'fieldName',
    kind: 'Variable',
    insertText: 'fieldName',
    detail: '变化的字段名',
    documentation: '触发变化事件的字段名称'
  },
  {
    label: 'newValue',
    kind: 'Variable',
    insertText: 'newValue',
    detail: '新值',
    documentation: '字段的新值'
  },
  {
    label: 'oldValue',
    kind: 'Variable',
    insertText: 'oldValue',
    detail: '旧值',
    documentation: '字段的旧值'
  },
  {
    label: 'row',
    kind: 'Variable',
    insertText: 'row',
    detail: '当前行数据',
    documentation: '当前明细行的完整数据对象'
  },
  {
    label: 'rowIndex',
    kind: 'Variable',
    insertText: 'rowIndex',
    detail: '行索引',
    documentation: '当前行在明细数组中的索引'
  }
]

// 通用 JavaScript 内置对象和方法
export const commonJavaScriptSuggestions: Suggestion[] = [
  {
    label: 'console.log',
    kind: 'Function',
    insertText: 'console.log($0)',
    detail: '控制台输出',
    documentation: '在控制台输出调试信息'
  },
  {
    label: 'Date',
    kind: 'Class',
    insertText: 'new Date()',
    detail: '日期对象',
    documentation: '创建新的日期对象'
  },
  {
    label: 'parseInt',
    kind: 'Function',
    insertText: 'parseInt($0)',
    detail: '转换为整数',
    documentation: '将字符串转换为整数'
  },
  {
    label: 'parseFloat',
    kind: 'Function',
    insertText: 'parseFloat($0)',
    detail: '转换为浮点数',
    documentation: '将字符串转换为浮点数'
  },
  {
    label: 'JSON.stringify',
    kind: 'Function',
    insertText: 'JSON.stringify($0)',
    detail: '对象转JSON字符串',
    documentation: '将对象转换为JSON字符串'
  },
  {
    label: 'JSON.parse',
    kind: 'Function',
    insertText: 'JSON.parse($0)',
    detail: 'JSON字符串转对象',
    documentation: '将JSON字符串解析为对象'
  }
]

// 所有智能提示的映射
export const allSuggestions: Record<string, Suggestion[]> = {
  beforeLoad: [...beforeLoadSuggestions, ...commonJavaScriptSuggestions],
  afterLoad: [...afterLoadSuggestions, ...commonJavaScriptSuggestions],
  beforeSave: [...beforeSaveSuggestions, ...commonJavaScriptSuggestions],
  afterSave: [...afterSaveSuggestions, ...commonJavaScriptSuggestions],
  fieldChange: [...fieldChangeSuggestions, ...commonJavaScriptSuggestions]
}

// 获取指定类型的智能提示
export function getSuggestions(hookType: string): Suggestion[] {
  return allSuggestions[hookType] || commonJavaScriptSuggestions
}

// Monaco Editor Kind 映射
export const monacoKindMap: Record<string, number> = {
  Variable: 5,
  Property: 9,
  Function: 1,
  Method: 0,
  Class: 6,
  Snippet: 27
}

// 将建议转换为 Monaco 格式
export function toMonacoSuggestions(suggestions: Suggestion[]) {
  return suggestions.map(s => ({
    label: s.label,
    kind: monacoKindMap[s.kind] || 17,
    insertText: s.insertText,
    detail: s.detail,
    documentation: s.documentation,
    insertTextRules: s.insertText.includes('$0') ? 4 : 0
  }))
}
