/**
 * 版本管理工具库
 * 用于配置版本的创建、对比、回滚等操作
 * 从 MG-A 系统迁移
 */

export interface Version {
  id: string
  version: string
  config: any
  comment: string
  author: string
  timestamp: number
  createTime: string
}

export interface VersionDiff {
  version: { old: string; new: string }
  timestamp: { old: number; new: number }
  changes: ChangeCategory[]
  summary: { added: number; modified: number; deleted: number }
}

export interface ChangeCategory {
  type: string
  label: string
  changes: Change[]
}

export interface Change {
  type: 'added' | 'modified' | 'deleted'
  field: string
  label: string
  oldValue: any
  newValue: any
  details?: ChangeDetail[]
}

export interface ChangeDetail {
  property: string
  oldValue: any
  newValue: any
}

/**
 * 生成版本ID
 */
function generateVersionId(): string {
  return `v_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/**
 * 生成版本号
 */
function generateVersionNumber(existingVersions: Version[] = []): string {
  if (existingVersions.length === 0) {
    return 'v1.0.0'
  }

  const latestVersion = existingVersions[0]?.version || 'v1.0.0'
  const match = latestVersion.match(/v(\d+)\.(\d+)\.(\d+)/)

  if (match) {
    const parts = match.map(Number)
    let major = parts[1]!
    let minor = parts[2]!
    let patch = parts[3]!
    patch += 1
    if (patch > 99) {
      patch = 0
      minor += 1
    }
    if (minor > 99) {
      minor = 0
      major += 1
    }
    return `v${major}.${minor}.${patch}`
  }

  return 'v1.0.0'
}

/**
 * 创建版本快照
 */
export function createVersion(
  config: any,
  comment: string = '',
  author: string = '系统',
  existingVersions: Version[] = []
): Version {
  return {
    id: generateVersionId(),
    version: generateVersionNumber(existingVersions),
    config: JSON.parse(JSON.stringify(config)),
    comment,
    author,
    timestamp: Date.now(),
    createTime: new Date().toISOString()
  }
}

/**
 * 获取钩子标签
 */
function getHookLabel(hook: string): string {
  const labels: Record<string, string> = {
    beforeLoad: '加载前钩子',
    afterLoad: '加载后钩子',
    beforeSave: '保存前钩子',
    afterSave: '保存后钩子'
  }
  return labels[hook] || hook
}

/**
 * 对比生命周期钩子
 */
function compareLifecycle(oldLifecycle: any, newLifecycle: any): Change[] {
  const changes: Change[] = []
  const hooks = ['beforeLoad', 'afterLoad', 'beforeSave', 'afterSave']

  hooks.forEach(hook => {
    const oldCode = oldLifecycle[hook]
    const newCode = newLifecycle[hook]

    if (!oldCode && newCode) {
      changes.push({
        type: 'added',
        field: hook,
        label: getHookLabel(hook),
        oldValue: null,
        newValue: newCode
      })
    } else if (oldCode && !newCode) {
      changes.push({
        type: 'deleted',
        field: hook,
        label: getHookLabel(hook),
        oldValue: oldCode,
        newValue: null
      })
    } else if (oldCode && newCode && oldCode !== newCode) {
      changes.push({
        type: 'modified',
        field: hook,
        label: getHookLabel(hook),
        oldValue: oldCode,
        newValue: newCode
      })
    }
  })

  return changes
}

/**
 * 对比字段详细属性
 */
function compareFieldDetails(oldField: any, newField: any): ChangeDetail[] {
  const details: ChangeDetail[] = []
  const keys = ['label', 'component', 'required', 'readonly', 'width']

  keys.forEach(key => {
    if (oldField[key] !== newField[key]) {
      details.push({
        property: key,
        oldValue: oldField[key],
        newValue: newField[key]
      })
    }
  })

  if (oldField.componentProps || newField.componentProps) {
    const oldProps = oldField.componentProps || {}
    const newProps = newField.componentProps || {}

    Object.keys({ ...oldProps, ...newProps }).forEach(key => {
      if (oldProps[key] !== newProps[key]) {
        details.push({
          property: `componentProps.${key}`,
          oldValue: oldProps[key],
          newValue: newProps[key]
        })
      }
    })
  }

  return details
}

/**
 * 对比字段配置
 */
function compareFields(oldFields: any[], newFields: any[]): Change[] {
  const changes: Change[] = []
  const oldFieldMap = new Map(oldFields.map(f => [f.field, f]))
  const newFieldMap = new Map(newFields.map(f => [f.field, f]))

  newFields.forEach(newField => {
    const oldField = oldFieldMap.get(newField.field)
    if (!oldField) {
      changes.push({
        type: 'added',
        field: newField.field,
        label: newField.label,
        oldValue: null,
        newValue: newField
      })
    } else if (JSON.stringify(oldField) !== JSON.stringify(newField)) {
      changes.push({
        type: 'modified',
        field: newField.field,
        label: newField.label,
        oldValue: oldField,
        newValue: newField,
        details: compareFieldDetails(oldField, newField)
      })
    }
  })

  oldFields.forEach(oldField => {
    if (!newFieldMap.has(oldField.field)) {
      changes.push({
        type: 'deleted',
        field: oldField.field,
        label: oldField.label,
        oldValue: oldField,
        newValue: null
      })
    }
  })

  return changes
}

/**
 * 对比 SQL 配置
 */
function compareSql(oldSql: any, newSql: any): Change[] {
  const changes: Change[] = []
  const keys = ['table', 'alias']

  keys.forEach(key => {
    if (oldSql[key] !== newSql[key]) {
      changes.push({
        type: 'modified',
        field: key,
        label: key === 'table' ? '表名' : '别名',
        oldValue: oldSql[key],
        newValue: newSql[key]
      })
    }
  })

  if (JSON.stringify(oldSql.where) !== JSON.stringify(newSql.where)) {
    changes.push({
      type: 'modified',
      field: 'where',
      label: 'WHERE 条件',
      oldValue: oldSql.where,
      newValue: newSql.where
    })
  }

  if (JSON.stringify(oldSql.orderBy) !== JSON.stringify(newSql.orderBy)) {
    changes.push({
      type: 'modified',
      field: 'orderBy',
      label: 'ORDER BY',
      oldValue: oldSql.orderBy,
      newValue: newSql.orderBy
    })
  }

  return changes
}

/**
 * 对比两个版本
 */
export function compareVersions(oldVersion: Version, newVersion: Version): VersionDiff {
  const oldConfig = oldVersion.config
  const newConfig = newVersion.config

  const diff: VersionDiff = {
    version: {
      old: oldVersion.version,
      new: newVersion.version
    },
    timestamp: {
      old: oldVersion.timestamp,
      new: newVersion.timestamp
    },
    changes: [],
    summary: {
      added: 0,
      modified: 0,
      deleted: 0
    }
  }

  if (oldConfig.lifecycle || newConfig.lifecycle) {
    const lifecycleDiff = compareLifecycle(
      oldConfig.lifecycle || {},
      newConfig.lifecycle || {}
    )
    if (lifecycleDiff.length > 0) {
      diff.changes.push({
        type: 'lifecycle',
        label: '生命周期钩子',
        changes: lifecycleDiff
      })
    }
  }

  if (oldConfig.fields || newConfig.fields) {
    const fieldsDiff = compareFields(
      oldConfig.fields || [],
      newConfig.fields || []
    )
    if (fieldsDiff.length > 0) {
      diff.changes.push({
        type: 'fields',
        label: '字段配置',
        changes: fieldsDiff
      })
    }
  }

  if (oldConfig.sql || newConfig.sql) {
    const sqlDiff = compareSql(
      oldConfig.sql || {},
      newConfig.sql || {}
    )
    if (sqlDiff.length > 0) {
      diff.changes.push({
        type: 'sql',
        label: 'SQL 配置',
        changes: sqlDiff
      })
    }
  }

  diff.changes.forEach(category => {
    category.changes.forEach(change => {
      if (change.type === 'added') diff.summary.added++
      else if (change.type === 'modified') diff.summary.modified++
      else if (change.type === 'deleted') diff.summary.deleted++
    })
  })

  return diff
}

/**
 * 回滚到指定版本
 */
export function rollbackToVersion(version: Version): any {
  return JSON.parse(JSON.stringify(version.config))
}

/**
 * 导出版本历史
 */
export function exportVersionHistory(versions: Version[]): string {
  return JSON.stringify(versions, null, 2)
}

/**
 * 导入版本历史
 */
export function importVersionHistory(json: string): Version[] | null {
  try {
    const versions = JSON.parse(json)
    if (!Array.isArray(versions)) {
      throw new Error('格式错误：应为数组')
    }

    versions.forEach((v, index) => {
      if (!v.id || !v.config) {
        throw new Error(`版本 ${index + 1} 格式不正确`)
      }
    })

    return versions
  } catch (error) {
    console.error('导入失败:', error)
    return null
  }
}

/**
 * 格式化值
 */
function formatValueForReport(value: any): string {
  if (value === null || value === undefined) {
    return '(空)'
  }
  if (typeof value === 'object') {
    const str = JSON.stringify(value)
    return str.substring(0, 100) + (str.length > 100 ? '...' : '')
  }
  return String(value).substring(0, 100)
}

/**
 * 生成版本对比报告
 */
export function generateDiffReport(diff: VersionDiff): string {
  let report = `# 版本对比报告

## 版本信息

- **旧版本**: ${diff.version.old}
- **新版本**: ${diff.version.new}
- **对比时间**: ${new Date().toLocaleString('zh-CN')}

## 变更统计

- **新增**: ${diff.summary.added} 项
- **修改**: ${diff.summary.modified} 项
- **删除**: ${diff.summary.deleted} 项
- **总计**: ${diff.summary.added + diff.summary.modified + diff.summary.deleted} 项

`

  if (diff.changes.length === 0) {
    report += '\n## 无变更\n\n两个版本的配置完全相同。\n'
    return report
  }

  report += '## 详细变更\n\n'

  diff.changes.forEach(category => {
    report += `### ${category.label}\n\n`

    category.changes.forEach(change => {
      const icon = change.type === 'added' ? '➕' : change.type === 'deleted' ? '➖' : '📝'
      report += `#### ${icon} ${change.label || change.field}\n\n`
      report += `- **类型**: ${change.type === 'added' ? '新增' : change.type === 'deleted' ? '删除' : '修改'}\n`

      if (change.type !== 'added') {
        report += `- **旧值**: \`${formatValueForReport(change.oldValue)}\`\n`
      }
      if (change.type !== 'deleted') {
        report += `- **新值**: \`${formatValueForReport(change.newValue)}\`\n`
      }

      if (change.details && change.details.length > 0) {
        report += '\n**详细变更**:\n\n'
        change.details.forEach(detail => {
          report += `- ${detail.property}: \`${detail.oldValue}\` → \`${detail.newValue}\`\n`
        })
      }

      report += '\n'
    })
  })

  return report
}

/**
 * 清理旧版本
 */
export function cleanOldVersions(versions: Version[], keepCount: number = 10): Version[] {
  if (versions.length <= keepCount) {
    return versions
  }

  return versions
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, keepCount)
}

/**
 * 搜索版本
 */
export function searchVersions(versions: Version[], keyword: string): Version[] {
  if (!keyword) return versions

  const lowerKeyword = keyword.toLowerCase()

  return versions.filter(v => {
    return (
      v.version.toLowerCase().includes(lowerKeyword) ||
      v.comment.toLowerCase().includes(lowerKeyword) ||
      v.author.toLowerCase().includes(lowerKeyword)
    )
  })
}

/**
 * 获取版本统计信息
 */
export function getVersionStatistics(versions: Version[]) {
  if (versions.length === 0) {
    return {
      total: 0,
      oldest: null,
      latest: null,
      authors: [] as string[]
    }
  }

  const sorted = [...versions].sort((a, b) => a.timestamp - b.timestamp)
  const authors = [...new Set(versions.map(v => v.author))]

  return {
    total: versions.length,
    oldest: sorted[0],
    latest: sorted[sorted.length - 1],
    authors,
    averageSize: Math.round(
      versions.reduce((sum, v) => sum + JSON.stringify(v.config).length, 0) / versions.length
    )
  }
}
