<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - SQL执行监控
 */
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { Page } from '@vben/common-ui'
import { message } from 'ant-design-vue'

import {
  getMonitorStats,
  getRecentLogs,
  getSlowQueries,
  type MonitorStats,
  type SqlExecutionLog,
} from '#/api/cm-lowcode/config'

defineOptions({ name: 'CmLowcodeMonitor' })

const stats = ref<MonitorStats>({
  totalCount: 0,
  slowCount: 0,
  errorCount: 0,
  slowQueryThresholdMs: 500,
  recentLogSize: 0,
})
const recentLogs = ref<SqlExecutionLog[]>([])
const slowLogs = ref<SqlExecutionLog[]>([])
const loading = ref(false)
const activeTab = ref('recent')
let autoRefreshTimer: ReturnType<typeof setInterval> | null = null
const autoRefresh = ref(false)

const recentColumns = [
  { title: '方法', dataIndex: 'method', width: 140 },
  { title: '配置编码', dataIndex: 'configCode', width: 180 },
  { title: '耗时(ms)', dataIndex: 'durationMs', width: 100, sorter: (a: SqlExecutionLog, b: SqlExecutionLog) => a.durationMs - b.durationMs },
  { title: '状态', key: 'status', width: 80 },
  { title: '执行时间', key: 'timestamp', width: 180 },
  { title: '参数', dataIndex: 'args', ellipsis: true },
]

const slowColumns = [
  { title: '方法', dataIndex: 'method', width: 140 },
  { title: '配置编码', dataIndex: 'configCode', width: 180 },
  { title: '耗时(ms)', dataIndex: 'durationMs', width: 100, sorter: (a: SqlExecutionLog, b: SqlExecutionLog) => a.durationMs - b.durationMs },
  { title: '错误信息', dataIndex: 'errorMessage', ellipsis: true },
  { title: '执行时间', key: 'timestamp', width: 180 },
]

const successRate = computed(() => {
  if (stats.value.totalCount === 0) return '100%'
  const rate = ((stats.value.totalCount - stats.value.errorCount) / stats.value.totalCount * 100).toFixed(1)
  return `${rate}%`
})

async function loadData() {
  loading.value = true
  try {
    const [s, r, sl] = await Promise.all([
      getMonitorStats(),
      getRecentLogs(100),
      getSlowQueries(50),
    ])
    stats.value = s
    recentLogs.value = r
    slowLogs.value = sl
  } catch (e) {
    message.error('加载监控数据失败')
  } finally {
    loading.value = false
  }
}

function formatTimestamp(ts: number): string {
  if (!ts) return '-'
  const d = new Date(ts)
  const h = String(d.getHours()).padStart(2, '0')
  const m = String(d.getMinutes()).padStart(2, '0')
  const s = String(d.getSeconds()).padStart(2, '0')
  const ms = String(d.getMilliseconds()).padStart(3, '0')
  return `${d.getMonth() + 1}/${d.getDate()} ${h}:${m}:${s}.${ms}`
}

function getDurationColor(ms: number): string {
  if (ms >= 500) return '#f5222d'
  if (ms >= 200) return '#faad14'
  return '#52c41a'
}

function toggleAutoRefresh() {
  autoRefresh.value = !autoRefresh.value
  if (autoRefresh.value) {
    autoRefreshTimer = setInterval(loadData, 5000)
    message.success('已开启自动刷新(5秒)')
  } else {
    if (autoRefreshTimer) clearInterval(autoRefreshTimer)
    autoRefreshTimer = null
    message.info('已关闭自动刷新')
  }
}

onMounted(() => {
  loadData()
})

onUnmounted(() => {
  if (autoRefreshTimer) clearInterval(autoRefreshTimer)
})
</script>

<template>
  <Page
    title="SQL执行监控"
    description="CooMeng Low-Code Platform - 实时监控SQL执行情况与慢查询告警"
  >
    <!-- 统计卡片 -->
    <div class="stats-grid">
      <a-card :bordered="false" class="stat-card">
        <a-statistic title="总执行次数" :value="stats.totalCount">
          <template #prefix>
            <span style="color: #1890ff; font-size: 20px">📊</span>
          </template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" class="stat-card">
        <a-statistic title="慢查询次数" :value="stats.slowCount" :value-style="{ color: stats.slowCount > 0 ? '#f5222d' : '#52c41a' }">
          <template #prefix>
            <span style="font-size: 20px">🐢</span>
          </template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" class="stat-card">
        <a-statistic title="错误次数" :value="stats.errorCount" :value-style="{ color: stats.errorCount > 0 ? '#f5222d' : '#52c41a' }">
          <template #prefix>
            <span style="font-size: 20px">❌</span>
          </template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" class="stat-card">
        <a-statistic title="成功率" :value="successRate" :value-style="{ color: '#52c41a' }">
          <template #prefix>
            <span style="font-size: 20px">✅</span>
          </template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" class="stat-card">
        <a-statistic title="慢查询阈值" :value="stats.slowQueryThresholdMs" suffix="ms">
          <template #prefix>
            <span style="font-size: 20px">⏱️</span>
          </template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" class="stat-card">
        <a-statistic title="日志缓冲" :value="stats.recentLogSize" suffix="条">
          <template #prefix>
            <span style="font-size: 20px">📋</span>
          </template>
        </a-statistic>
      </a-card>
    </div>

    <!-- 操作栏 -->
    <a-card :bordered="false" class="mb-4">
      <a-space :size="12">
        <a-button type="primary" :loading="loading" @click="loadData">刷新数据</a-button>
        <a-button :type="autoRefresh ? 'primary' : 'default'" :danger="autoRefresh" @click="toggleAutoRefresh">
          {{ autoRefresh ? '关闭自动刷新' : '开启自动刷新' }}
        </a-button>
      </a-space>
    </a-card>

    <!-- 日志表格 -->
    <a-card :bordered="false">
      <a-tabs v-model:activeKey="activeTab">
        <a-tab-pane key="recent" :tab="`最近执行 (${recentLogs.length})`">
          <a-table
            :columns="recentColumns"
            :data-source="recentLogs"
            :loading="loading"
            :pagination="{ pageSize: 20, showSizeChanger: true, showQuickJumper: true }"
            row-key="timestamp"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.dataIndex === 'durationMs'">
                <span :style="{ color: getDurationColor(record.durationMs), fontWeight: 'bold' }">
                  {{ record.durationMs }}
                </span>
              </template>
              <template v-else-if="column.key === 'status'">
                <a-tag v-if="record.success" color="success">成功</a-tag>
                <a-tooltip v-else :title="record.errorMessage">
                  <a-tag color="error">失败</a-tag>
                </a-tooltip>
              </template>
              <template v-else-if="column.key === 'timestamp'">
                {{ formatTimestamp(record.timestamp) }}
              </template>
            </template>
          </a-table>
        </a-tab-pane>
        <a-tab-pane key="slow" :tab="`慢查询 (${slowLogs.length})`">
          <a-alert
            v-if="slowLogs.length > 0"
            type="warning"
            show-icon
            :message="`检测到 ${slowLogs.length} 条慢查询（阈值: ${stats.slowQueryThresholdMs}ms）`"
            class="mb-3"
          />
          <a-empty v-if="slowLogs.length === 0" description="暂无慢查询记录" />
          <a-table
            v-else
            :columns="slowColumns"
            :data-source="slowLogs"
            :loading="loading"
            :pagination="false"
            row-key="timestamp"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.dataIndex === 'durationMs'">
                <span style="color: #f5222d; font-weight: bold">{{ record.durationMs }}ms</span>
              </template>
              <template v-else-if="column.key === 'timestamp'">
                {{ formatTimestamp(record.timestamp) }}
              </template>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </Page>
</template>

<style scoped>
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}
.stat-card {
  text-align: center;
}
.mb-4 {
  margin-bottom: 16px;
}
.mb-3 {
  margin-bottom: 12px;
}
</style>
