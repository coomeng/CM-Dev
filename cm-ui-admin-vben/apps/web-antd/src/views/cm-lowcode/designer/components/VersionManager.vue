<script lang="ts" setup>
/**
 * 版本管理与对比组件
 * 支持: 历史版本列表、版本对比、回滚
 */
import { ref, computed } from 'vue'
import { IconifyIcon } from '@vben/icons'
import VersionDiff from './VersionDiff.vue'

interface VersionItem {
  id: string
  version: number
  createTime: string
  creator: string
  remark: string
  schemaJson: string
}

const props = defineProps<{
  configId: string
  currentSchema: string
}>()

const emit = defineEmits<{
  (e: 'rollback', version: VersionItem): void
}>()

const loading = ref(false)
const versions = ref<VersionItem[]>([])
const selectedVersion = ref<VersionItem | null>(null)
const compareVersion = ref<VersionItem | null>(null)
const showDiff = ref(false)

// 加载版本历史
async function loadVersions() {
  if (!props.configId) {
    versions.value = []
    return
  }

  loading.value = true
  try {
    const res = await fetch(`/admin-api/cm-lowcode/config/versions?configId=${props.configId}`)
    const data = await res.json()
    if (data.code === 200) {
      versions.value = data.data || []
      // 将当前配置添加为最新版本（如果没有版本记录）
      if (versions.value.length === 0) {
        versions.value = [{
          id: 'current',
          version: 1,
          createTime: new Date().toISOString().slice(0, 19).replace('T', ' '),
          creator: '当前',
          remark: '当前配置',
          schemaJson: props.currentSchema
        }]
      }
    }
  } catch (e) {
    console.error('加载版本历史失败:', e)
    // 失败时使用当前配置作为唯一版本
    versions.value = [{
      id: 'current',
      version: 1,
      createTime: new Date().toISOString().slice(0, 19).replace('T', ' '),
      creator: '当前',
      remark: '当前配置',
      schemaJson: props.currentSchema
    }]
  } finally {
    loading.value = false
  }
}

// 选择版本查看详情
function selectVersion(v: VersionItem) {
  selectedVersion.value = v
  showDiff.value = false
}

// 对比两个版本
function compareWithCurrent(v: VersionItem) {
  compareVersion.value = v
  showDiff.value = true
}

// 回滚到指定版本
function rollbackTo(v: VersionItem) {
  emit('rollback', v)
}

// 计算差异
const diffResult = computed(() => {
  if (!showDiff.value || !compareVersion.value) return null

  try {
    const current = JSON.parse(props.currentSchema)
    const compare = JSON.parse(compareVersion.value.schemaJson)
    return computeDiff(current, compare)
  } catch {
    return { added: [], removed: [], changed: [] }
  }
})

function computeDiff(current: any, compare: any, path = ''): { added: string[], removed: string[], changed: string[] } {
  const result = { added: [] as string[], removed: [] as string[], changed: [] as string[] }

  const currentKeys = Object.keys(current || {})
  const compareKeys = Object.keys(compare || {})

  // 新增的键
  currentKeys.forEach(key => {
    const fullPath = path ? `${path}.${key}` : key
    if (!compareKeys.includes(key)) {
      result.added.push(fullPath)
    } else if (typeof current[key] === 'object' && typeof compare[key] === 'object') {
      const subDiff = computeDiff(current[key], compare[key], fullPath)
      result.added.push(...subDiff.added)
      result.removed.push(...subDiff.removed)
      result.changed.push(...subDiff.changed)
    } else if (JSON.stringify(current[key]) !== JSON.stringify(compare[key])) {
      result.changed.push(fullPath)
    }
  })

  // 删除的键
  compareKeys.forEach(key => {
    const fullPath = path ? `${path}.${key}` : key
    if (!currentKeys.includes(key)) {
      result.removed.push(fullPath)
    }
  })

  return result
}

// 格式化JSON
function formatJson(json: string): string {
  try {
    return JSON.stringify(JSON.parse(json), null, 2)
  } catch {
    return json
  }
}

// 初始化加载
loadVersions()
</script>

<template>
  <div class="version-manager">
    <div class="version-header">
      <span class="title">版本历史</span>
      <a-button size="small" @click="loadVersions" :loading="loading">
        <IconifyIcon icon="lucide:refresh-cw" /> 刷新
      </a-button>
    </div>

    <div class="version-content">
      <!-- 版本列表 -->
      <div class="version-list">
        <div
          v-for="v in versions"
          :key="v.id"
          class="version-item"
          :class="{ active: selectedVersion?.id === v.id }"
          @click="selectVersion(v)"
        >
          <div class="version-info">
            <div class="version-number">
              <a-tag :color="v.version === versions[0]?.version ? 'green' : 'default'">
                v{{ v.version }}
              </a-tag>
              <span v-if="v.version === versions[0]?.version" class="current-tag">当前</span>
            </div>
            <div class="version-meta">
              <span><IconifyIcon icon="lucide:clock" /> {{ v.createTime }}</span>
              <span><IconifyIcon icon="lucide:user" /> {{ v.creator }}</span>
            </div>
            <div class="version-remark">{{ v.remark }}</div>
          </div>
          <div class="version-actions">
            <a-button type="link" size="small" @click.stop="compareWithCurrent(v)">
              <IconifyIcon icon="lucide:git-compare" /> 对比
            </a-button>
            <a-popconfirm
              v-if="v.version !== versions[0]?.version"
              title="确定回滚到此版本？"
              @confirm="rollbackTo(v)"
            >
              <a-button type="link" size="small" danger @click.stop>
                <IconifyIcon icon="lucide:rotate-ccw" /> 回滚
              </a-button>
            </a-popconfirm>
          </div>
        </div>
      </div>

      <!-- 详情/对比面板 -->
      <div class="version-detail">
        <!-- 对比视图 - 增强版 -->
        <template v-if="showDiff && compareVersion">
          <div class="diff-header">
            <span>对比结果：当前版本 vs v{{ compareVersion?.version }}</span>
            <a-button type="link" size="small" @click="showDiff = false">关闭对比</a-button>
          </div>
          <VersionDiff
            :left-json="compareVersion.schemaJson"
            :right-json="currentSchema"
            :left-title="`v${compareVersion.version} (旧)`"
            :right-title="'当前版本'"
            class="diff-container"
          />
        </template>

        <!-- 版本详情 -->
        <template v-else-if="selectedVersion">
          <div class="detail-header">
            <span>版本 v{{ selectedVersion.version }} 详情</span>
          </div>
          <pre class="json-preview">{{ formatJson(selectedVersion.schemaJson) }}</pre>
        </template>

        <!-- 空状态 -->
        <template v-else>
          <a-empty description="选择版本查看详情" />
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.version-manager {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.version-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border-bottom: 1px solid #e8e8e8;
}

.title {
  font-weight: 500;
  font-size: 14px;
}

.version-content {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.version-list {
  width: 280px;
  border-right: 1px solid #e8e8e8;
  overflow-y: auto;
}

.version-item {
  padding: 12px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: background 0.2s;
}

.version-item:hover {
  background: #fafafa;
}

.version-item.active {
  background: #e6f7ff;
}

.version-number {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.current-tag {
  font-size: 11px;
  color: #52c41a;
}

.version-meta {
  display: flex;
  gap: 12px;
  font-size: 12px;
  color: #999;
  margin-bottom: 4px;
}

.version-meta span {
  display: flex;
  align-items: center;
  gap: 4px;
}

.version-remark {
  font-size: 12px;
  color: #666;
}

.version-actions {
  display: flex;
  gap: 4px;
  margin-top: 8px;
}

.version-detail {
  flex: 1;
  overflow: auto;
  padding: 12px;
}

.diff-header,
.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-weight: 500;
}

.diff-summary {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.diff-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.diff-section {
  padding: 8px;
  border-radius: 4px;
  background: #fafafa;
}

.diff-title {
  font-weight: 500;
  margin-bottom: 8px;
  font-size: 13px;
}

.diff-title.added { color: #52c41a; }
.diff-title.removed { color: #ff4d4f; }
.diff-title.changed { color: #faad14; }

.diff-item {
  font-family: monospace;
  font-size: 12px;
  padding: 2px 4px;
  margin: 2px 0;
}

.diff-item.added { color: #52c41a; background: #f6ffed; }
.diff-item.removed { color: #ff4d4f; background: #fff2f0; }
.diff-item.changed { color: #faad14; background: #fffbe6; }

.json-preview {
  margin: 0;
  padding: 12px;
  background: #f5f5f5;
  border-radius: 4px;
  font-size: 12px;
  white-space: pre-wrap;
  overflow: auto;
  max-height: calc(100vh - 400px);
}
</style>
