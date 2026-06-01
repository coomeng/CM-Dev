<script lang="ts" setup>
/**
 * 版本对比组件 - 增强版
 * 支持: 并排对比、行级差异高亮、字段值变化显示
 */
import { ref, computed } from 'vue'
import { IconifyIcon } from '@vben/icons'

interface DiffLine {
  type: 'unchanged' | 'added' | 'removed' | 'modified'
  path: string
  leftValue?: any
  rightValue?: any
  leftLineNum?: number
  rightLineNum?: number
}

const props = defineProps<{
  leftJson: string
  rightJson: string
  leftTitle?: string
  rightTitle?: string
}>()

const viewMode = ref<'split' | 'unified'>('split')
const showUnchanged = ref(false)

// 解析JSON
function parseJson(str: string): any {
  try {
    return JSON.parse(str)
  } catch {
    return {}
  }
}

// 扁平化对象
function flattenObject(obj: any, prefix = ''): Record<string, any> {
  const result: Record<string, any> = {}

  function recurse(current: any, path: string) {
    if (current === null || current === undefined) {
      result[path] = current
      return
    }

    if (Array.isArray(current)) {
      if (current.length === 0) {
        result[path] = '[]'
      } else {
        current.forEach((item, index) => {
          recurse(item, path ? `${path}[${index}]` : `[${index}]`)
        })
      }
    } else if (typeof current === 'object') {
      const keys = Object.keys(current)
      if (keys.length === 0) {
        result[path] = '{}'
      } else {
        keys.forEach(key => {
          recurse(current[key], path ? `${path}.${key}` : key)
        })
      }
    } else {
      result[path] = current
    }
  }

  recurse(obj, prefix)
  return result
}

// 计算差异
const diffLines = computed<DiffLine[]>(() => {
  const left = flattenObject(parseJson(props.leftJson))
  const right = flattenObject(parseJson(props.rightJson))

  const allKeys = new Set([...Object.keys(left), ...Object.keys(right)])
  const sortedKeys = Array.from(allKeys).sort()

  const lines: DiffLine[] = []
  let leftLineNum = 1
  let rightLineNum = 1

  sortedKeys.forEach(key => {
    const hasLeft = key in left
    const hasRight = key in right
    const leftVal = left[key]
    const rightVal = right[key]

    if (hasLeft && hasRight) {
      if (JSON.stringify(leftVal) === JSON.stringify(rightVal)) {
        lines.push({
          type: 'unchanged',
          path: key,
          leftValue: leftVal,
          rightValue: rightVal,
          leftLineNum: leftLineNum++,
          rightLineNum: rightLineNum++
        })
      } else {
        lines.push({
          type: 'modified',
          path: key,
          leftValue: leftVal,
          rightValue: rightVal,
          leftLineNum: leftLineNum++,
          rightLineNum: rightLineNum++
        })
      }
    } else if (hasLeft && !hasRight) {
      lines.push({
        type: 'removed',
        path: key,
        leftValue: leftVal,
        leftLineNum: leftLineNum++
      })
    } else if (!hasLeft && hasRight) {
      lines.push({
        type: 'added',
        path: key,
        rightValue: rightVal,
        rightLineNum: rightLineNum++
      })
    }
  })

  return lines
})

// 过滤后的差异
const filteredLines = computed(() => {
  if (showUnchanged.value) {
    return diffLines.value
  }
  return diffLines.value.filter(l => l.type !== 'unchanged')
})

// 统计
const stats = computed(() => {
  const added = diffLines.value.filter(l => l.type === 'added').length
  const removed = diffLines.value.filter(l => l.type === 'removed').length
  const modified = diffLines.value.filter(l => l.type === 'modified').length
  const unchanged = diffLines.value.filter(l => l.type === 'unchanged').length
  return { added, removed, modified, unchanged, total: diffLines.value.length }
})

// 格式化值显示
function formatValue(val: any): string {
  if (val === null) return 'null'
  if (val === undefined) return 'undefined'
  if (typeof val === 'string') return `"${val}"`
  if (typeof val === 'boolean') return val ? 'true' : 'false'
  return String(val)
}

// 获取行样式类
function getLineClass(type: string): string {
  const classes: Record<string, string> = {
    added: 'diff-line-added',
    removed: 'diff-line-removed',
    modified: 'diff-line-modified',
    unchanged: 'diff-line-unchanged'
  }
  return classes[type] || ''
}

// 复制差异报告
function copyDiffReport() {
  const report = filteredLines.value.map(line => {
    const prefix = { added: '+', removed: '-', modified: '~', unchanged: ' ' }[line.type]
    if (line.type === 'modified') {
      return `${prefix} ${line.path}: ${formatValue(line.leftValue)} → ${formatValue(line.rightValue)}`
    } else if (line.type === 'added') {
      return `${prefix} ${line.path}: ${formatValue(line.rightValue)}`
    } else if (line.type === 'removed') {
      return `${prefix} ${line.path}: ${formatValue(line.leftValue)}`
    }
    return `${prefix} ${line.path}: ${formatValue(line.leftValue)}`
  }).join('\n')

  navigator.clipboard.writeText(report)
}
</script>

<template>
  <div class="version-diff">
    <!-- 工具栏 -->
    <div class="diff-toolbar">
      <div class="diff-stats">
        <a-tag color="green">+{{ stats.added }}</a-tag>
        <a-tag color="red">-{{ stats.removed }}</a-tag>
        <a-tag color="orange">~{{ stats.modified }}</a-tag>
        <span class="stats-text">共 {{ stats.total }} 项</span>
      </div>
      <div class="diff-actions">
        <a-checkbox v-model:checked="showUnchanged">显示未变更</a-checkbox>
        <a-radio-group v-model:value="viewMode" button-style="solid" size="small">
          <a-radio-button value="split">
            <IconifyIcon icon="lucide:columns" /> 并排
          </a-radio-button>
          <a-radio-button value="unified">
            <IconifyIcon icon="lucide:align-left" /> 合并
          </a-radio-button>
        </a-radio-group>
        <a-button size="small" @click="copyDiffReport">
          <IconifyIcon icon="lucide:copy" /> 复制
        </a-button>
      </div>
    </div>

    <!-- 并排视图 -->
    <div v-if="viewMode === 'split'" class="diff-split-view">
      <div class="diff-panel left-panel">
        <div class="panel-header">
          <IconifyIcon icon="lucide:file-text" />
          {{ leftTitle || '旧版本' }}
        </div>
        <div class="panel-content">
          <div
            v-for="(line, idx) in filteredLines"
            :key="`left-${idx}`"
            class="diff-line"
            :class="[getLineClass(line.type), { 'empty-line': line.type === 'added' }]"
          >
            <span class="line-num">{{ line.leftLineNum || '' }}</span>
            <span class="line-prefix">{{ line.type === 'removed' ? '-' : line.type === 'modified' ? '~' : ' ' }}</span>
            <span class="line-path">{{ line.path }}</span>
            <span v-if="line.type !== 'added'" class="line-value">{{ formatValue(line.leftValue) }}</span>
          </div>
        </div>
      </div>
      <div class="diff-panel right-panel">
        <div class="panel-header">
          <IconifyIcon icon="lucide:file-text" />
          {{ rightTitle || '新版本' }}
        </div>
        <div class="panel-content">
          <div
            v-for="(line, idx) in filteredLines"
            :key="`right-${idx}`"
            class="diff-line"
            :class="[getLineClass(line.type), { 'empty-line': line.type === 'removed' }]"
          >
            <span class="line-num">{{ line.rightLineNum || '' }}</span>
            <span class="line-prefix">{{ line.type === 'added' ? '+' : line.type === 'modified' ? '~' : ' ' }}</span>
            <span class="line-path">{{ line.path }}</span>
            <span v-if="line.type !== 'removed'" class="line-value">{{ formatValue(line.rightValue) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 合并视图 -->
    <div v-else class="diff-unified-view">
      <div class="unified-content">
        <template v-for="(line, idx) in filteredLines" :key="idx">
          <!-- 修改的行显示两行 -->
          <template v-if="line.type === 'modified'">
            <div class="diff-line diff-line-removed">
              <span class="line-num">{{ line.leftLineNum }}</span>
              <span class="line-prefix">-</span>
              <span class="line-path">{{ line.path }}:</span>
              <span class="line-value old-value">{{ formatValue(line.leftValue) }}</span>
            </div>
            <div class="diff-line diff-line-added">
              <span class="line-num">{{ line.rightLineNum }}</span>
              <span class="line-prefix">+</span>
              <span class="line-path">{{ line.path }}:</span>
              <span class="line-value new-value">{{ formatValue(line.rightValue) }}</span>
            </div>
          </template>
          <!-- 其他行 -->
          <div v-else class="diff-line" :class="getLineClass(line.type)">
            <span class="line-num">{{ line.leftLineNum || line.rightLineNum }}</span>
            <span class="line-prefix">
              {{ line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' ' }}
            </span>
            <span class="line-path">{{ line.path }}:</span>
            <span class="line-value">{{ formatValue(line.leftValue ?? line.rightValue) }}</span>
          </div>
        </template>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-if="filteredLines.length === 0" class="diff-empty">
      <a-empty :description="showUnchanged ? '没有差异' : '没有变更（点击「显示未变更」查看全部）'" />
    </div>
  </div>
</template>

<style scoped>
.version-diff {
  height: 100%;
  display: flex;
  flex-direction: column;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 12px;
}

.diff-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #fafafa;
  border-bottom: 1px solid #e8e8e8;
}

.diff-stats {
  display: flex;
  align-items: center;
  gap: 8px;
}

.stats-text {
  color: #999;
  font-size: 12px;
}

.diff-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.diff-split-view {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.diff-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.left-panel {
  border-right: 1px solid #e8e8e8;
}

.panel-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: #f5f5f5;
  border-bottom: 1px solid #e8e8e8;
  font-weight: 500;
}

.panel-content,
.unified-content {
  flex: 1;
  overflow: auto;
}

.diff-unified-view {
  flex: 1;
  overflow: hidden;
}

.diff-line {
  display: flex;
  align-items: flex-start;
  padding: 2px 8px;
  min-height: 22px;
  border-bottom: 1px solid #f0f0f0;
}

.diff-line-added {
  background: #e6ffec;
}

.diff-line-removed {
  background: #ffebe9;
}

.diff-line-modified {
  background: #fff8e1;
}

.diff-line-unchanged {
  background: #fff;
  opacity: 0.7;
}

.diff-line.empty-line {
  background: #f5f5f5;
  color: transparent;
}

.line-num {
  width: 40px;
  text-align: right;
  color: #999;
  padding-right: 8px;
  user-select: none;
  flex-shrink: 0;
}

.line-prefix {
  width: 20px;
  text-align: center;
  font-weight: bold;
  flex-shrink: 0;
}

.diff-line-added .line-prefix { color: #22863a; }
.diff-line-removed .line-prefix { color: #cb2431; }
.diff-line-modified .line-prefix { color: #e36209; }

.line-path {
  color: #6f42c1;
  margin-right: 8px;
  word-break: break-all;
}

.line-value {
  color: #032f62;
  word-break: break-all;
}

.old-value {
  text-decoration: line-through;
  color: #cb2431;
}

.new-value {
  color: #22863a;
  font-weight: 500;
}

.diff-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
