<script lang="ts" setup>
/**
 * 版本对比抽屉组件
 * 从列表页/设计器打开，展示Schema版本历史和差异对比
 */
import { ref, computed, watch } from 'vue'
import { message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import { getVersionList, getVersionDiff, type DiffResult, type DiffItem } from '../../shared/api/lowcodeApi'

defineOptions({ name: 'VersionDiffDrawer' })

const props = defineProps<{
  visible: boolean
  configId: number | string
}>()

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void
}>()

const drawerVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val),
})

interface VersionItem {
  id: number
  configId: number
  version: number
  schemaJson: string
  remark: string
  creator: string
  createTime: string
}

const loading = ref(false)
const versions = ref<VersionItem[]>([])
const selectedA = ref<number | null>(null)
const selectedB = ref<number | null>(null)
const diffLoading = ref(false)
const diffResult = ref<DiffResult | null>(null)

// 加载版本列表
async function loadVersions() {
  if (!props.configId) return
  loading.value = true
  try {
    const res = await getVersionList(Number(props.configId))
    versions.value = (res as any) || []
    // 默认选中最新两个版本
    if (versions.value.length >= 2) {
      selectedA.value = versions.value[1]!.version
      selectedB.value = versions.value[0]!.version
    }
  } catch (e) {
    message.error('加载版本列表失败')
    versions.value = []
  } finally {
    loading.value = false
  }
}

// 执行对比
async function executeDiff() {
  if (selectedA.value == null || selectedB.value == null) {
    message.warning('请选择两个版本进行对比')
    return
  }
  if (selectedA.value === selectedB.value) {
    message.warning('请选择不同的版本')
    return
  }
  diffLoading.value = true
  try {
    const res = await getVersionDiff(Number(props.configId), selectedA.value, selectedB.value)
    diffResult.value = res as any
  } catch (e) {
    message.error('版本对比失败')
    diffResult.value = null
  } finally {
    diffLoading.value = false
  }
}

// 打开时自动加载
watch(() => props.visible, (val) => {
  if (val) {
    diffResult.value = null
    loadVersions()
  }
})

// 差异统计
const diffStats = computed(() => {
  if (!diffResult.value) return { added: 0, modified: 0, removed: 0 }
  const changes = diffResult.value.changes || []
  return {
    added: changes.filter(c => c.type === 'added').length,
    modified: changes.filter(c => c.type === 'modified').length,
    removed: changes.filter(c => c.type === 'removed').length,
  }
})

// 差异类型颜色
function getDiffColor(type: string): string {
  switch (type) {
    case 'added': return 'green'
    case 'modified': return 'orange'
    case 'removed': return 'red'
    default: return 'default'
  }
}

// 差异类型标签
function getDiffLabel(type: string): string {
  switch (type) {
    case 'added': return '新增'
    case 'modified': return '变更'
    case 'removed': return '删除'
    default: return type
  }
}

// 格式化值
function fmtVal(val: any): string {
  if (val === null || val === undefined) return '-'
  if (typeof val === 'object') return JSON.stringify(val, null, 2)
  return String(val)
}
</script>

<template>
  <a-drawer
    v-model:open="drawerVisible"
    title="版本对比"
    :width="720"
    placement="right"
  >
    <!-- 版本选择器 -->
    <div class="version-selector">
      <div class="selector-row">
        <div class="selector-item">
          <span class="selector-label">版本A（旧）</span>
          <a-select
            v-model:value="selectedA"
            placeholder="选择版本"
            style="width: 200px"
            :loading="loading"
          >
            <a-select-option
              v-for="v in versions"
              :key="v.version"
              :value="v.version"
            >
              v{{ v.version }} - {{ v.createTime?.slice(0, 16) }}
            </a-select-option>
          </a-select>
        </div>
        <IconifyIcon icon="lucide:arrow-right" class="arrow-icon" />
        <div class="selector-item">
          <span class="selector-label">版本B（新）</span>
          <a-select
            v-model:value="selectedB"
            placeholder="选择版本"
            style="width: 200px"
            :loading="loading"
          >
            <a-select-option
              v-for="v in versions"
              :key="v.version"
              :value="v.version"
            >
              v{{ v.version }} - {{ v.createTime?.slice(0, 16) }}
            </a-select-option>
          </a-select>
        </div>
        <a-button type="primary" :loading="diffLoading" @click="executeDiff">
          <template #icon><IconifyIcon icon="lucide:git-compare" /></template>
          对比
        </a-button>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-if="versions.length === 0 && !loading" class="diff-empty">
      <a-empty description="暂无版本记录" />
    </div>

    <!-- 差异结果 -->
    <div v-if="diffResult" class="diff-result">
      <!-- 统计栏 -->
      <div class="diff-stats-bar">
        <a-tag color="green">+ {{ diffStats.added }} 新增</a-tag>
        <a-tag color="orange">~ {{ diffStats.modified }} 变更</a-tag>
        <a-tag color="red">- {{ diffStats.removed }} 删除</a-tag>
        <span class="stats-total">
          共 {{ (diffResult.changes || []).length }} 项差异
        </span>
      </div>

      <!-- 无差异 -->
      <div v-if="(diffResult.changes || []).length === 0" class="diff-empty">
        <a-empty description="两个版本没有差异" />
      </div>

      <!-- 差异列表 -->
      <div v-else class="diff-change-list">
        <div
          v-for="(change, idx) in diffResult.changes"
          :key="idx"
          class="diff-change-item"
          :class="`change-${change.type}`"
        >
          <div class="change-header">
            <a-tag :color="getDiffColor(change.type)" size="small">
              {{ getDiffLabel(change.type) }}
            </a-tag>
            <span class="change-path">{{ change.path }}</span>
          </div>
          <div class="change-values">
            <div v-if="change.type !== 'added'" class="change-old">
              <span class="val-label">旧值：</span>
              <code class="val-content val-removed">{{ fmtVal(change.oldValue) }}</code>
            </div>
            <div v-if="change.type !== 'removed'" class="change-new">
              <span class="val-label">新值：</span>
              <code class="val-content val-added">{{ fmtVal(change.newValue) }}</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  </a-drawer>
</template>

<style scoped lang="scss">
.version-selector {
  padding: 12px 16px;
  background: #fafafa;
  border-radius: 6px;
  margin-bottom: 16px;
}

.selector-row {
  display: flex;
  align-items: flex-end;
  gap: 12px;
}

.selector-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.selector-label {
  font-size: 12px;
  color: #8c8c8c;
  font-weight: 500;
}

.arrow-icon {
  font-size: 18px;
  color: #bfbfbf;
  margin-bottom: 4px;
}

.diff-stats-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 0;
  margin-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.stats-total {
  margin-left: auto;
  font-size: 12px;
  color: #8c8c8c;
}

.diff-change-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.diff-change-item {
  padding: 10px 12px;
  border-radius: 6px;
  border: 1px solid #f0f0f0;
  transition: box-shadow 0.2s;

  &:hover {
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  }

  &.change-added {
    border-left: 3px solid #52c41a;
    background: #f6ffed;
  }

  &.change-modified {
    border-left: 3px solid #faad14;
    background: #fffbe6;
  }

  &.change-removed {
    border-left: 3px solid #ff4d4f;
    background: #fff2f0;
  }
}

.change-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.change-path {
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 12px;
  color: #6f42c1;
  font-weight: 500;
}

.change-values {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-left: 4px;
}

.change-old,
.change-new {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 12px;
}

.val-label {
  color: #8c8c8c;
  flex-shrink: 0;
  min-width: 40px;
}

.val-content {
  font-family: 'Monaco', 'Menlo', monospace;
  word-break: break-all;
  white-space: pre-wrap;
  padding: 1px 4px;
  border-radius: 2px;
  background: transparent;
}

.val-removed {
  color: #cf1322;
  text-decoration: line-through;
  background: rgba(255, 77, 79, 0.06);
}

.val-added {
  color: #389e0d;
  font-weight: 500;
  background: rgba(82, 196, 26, 0.06);
}

.diff-empty {
  padding: 60px 0;
  text-align: center;
}
</style>
