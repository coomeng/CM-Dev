<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 仪表盘渲染器
 * 支持统计卡片 + CSS柱状图/饼图 + 快速统计
 */
import { ref, computed, onMounted, watch } from 'vue'
import { message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import { getQuickStats, getStats } from '../../shared/api/lowcodeApi'
import type { StatsRequest, DashboardResult, CardConfig, ChartConfig } from '../../shared/api/lowcodeApi'

const props = withDefaults(defineProps<{
  configCode: string
  cards?: CardConfig[]
  charts?: ChartConfig[]
  showQuickStats?: boolean
}>(), {
  showQuickStats: true,
})

const loading = ref(false)
const quickStats = ref<Record<string, number>>({})
const dashboardResult = ref<DashboardResult>({})

// 快速统计卡片配置
const quickStatsCards = computed(() => [
  { key: 'total', title: '总记录数', icon: 'lucide:database', color: '#1890ff' },
  { key: 'todayCount', title: '今日新增', icon: 'lucide:calendar-plus', color: '#52c41a' },
  { key: 'weekCount', title: '本周新增', icon: 'lucide:trending-up', color: '#faad14' },
  { key: 'monthCount', title: '本月新增', icon: 'lucide:bar-chart-3', color: '#722ed1' },
])

// 自定义统计卡片
const customCards = computed(() => dashboardResult.value?.cards || [])

// 图表数据
const chartList = computed(() => dashboardResult.value?.charts || [])

async function loadData() {
  loading.value = true
  try {
    // 加载快速统计
    if (props.showQuickStats) {
      const res = await getQuickStats(props.configCode)
      quickStats.value = (res as any)?.data || res || {}
    }
    // 加载自定义统计
    if ((props.cards && props.cards.length > 0) || (props.charts && props.charts.length > 0)) {
      const request: StatsRequest = {
        cards: props.cards,
        charts: props.charts,
      }
      const res = await getStats(props.configCode, request)
      dashboardResult.value = (res as any)?.data || res || {}
    }
  } catch (e: any) {
    message.error('统计数据加载失败')
  } finally {
    loading.value = false
  }
}

// 计算柱状图中最大值（用于比例计算）
function getMaxValue(values: number[]): number {
  return Math.max(...values, 1)
}

// 生成饼图CSS渐变
function getPieGradient(values: number[]): string {
  const colors = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2', '#eb2f96', '#fa8c16']
  const total = values.reduce((a, b) => a + b, 0) || 1
  let accumulated = 0
  const segments: string[] = []
  values.forEach((v, i) => {
    const start = (accumulated / total) * 360
    accumulated += v
    const end = (accumulated / total) * 360
    segments.push(`${colors[i % colors.length]} ${start}deg ${end}deg`)
  })
  return `conic-gradient(${segments.join(', ')})`
}

const barColors = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2', '#eb2f96', '#fa8c16']

onMounted(loadData)
watch(() => props.configCode, loadData)
</script>

<template>
  <div class="dashboard-renderer">
    <a-spin :spinning="loading">
      <!-- 快速统计卡片 -->
      <div v-if="showQuickStats && Object.keys(quickStats).length > 0" class="stats-section">
        <div class="section-title">数据概览</div>
        <div class="stats-cards">
          <div
            v-for="card in quickStatsCards"
            :key="card.key"
            class="stat-card"
            :style="{ borderTopColor: card.color }"
          >
            <div class="stat-icon" :style="{ backgroundColor: card.color + '15', color: card.color }">
              <IconifyIcon :icon="card.icon" :size="24" />
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ quickStats[card.key] ?? '-' }}</div>
              <div class="stat-label">{{ card.title }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 自定义统计卡片 -->
      <div v-if="customCards.length > 0" class="stats-section">
        <div class="section-title">统计指标</div>
        <div class="stats-cards">
          <div
            v-for="card in customCards"
            :key="card.key"
            class="stat-card"
            :style="{ borderTopColor: card.color || '#1890ff' }"
          >
            <div class="stat-icon" :style="{ backgroundColor: (card.color || '#1890ff') + '15', color: card.color || '#1890ff' }">
              <IconifyIcon :icon="card.icon || 'lucide:hash'" :size="24" />
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ card.value ?? '-' }}</div>
              <div class="stat-label">{{ card.title }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 图表区域 -->
      <div v-if="chartList.length > 0" class="charts-section">
        <div class="section-title">数据图表</div>
        <div class="charts-grid">
          <div v-for="chart in chartList" :key="chart.key" class="chart-card">
            <div class="chart-title">{{ chart.title }}</div>

            <!-- 柱状图 / 折线图 -->
            <div v-if="chart.type === 'bar' || chart.type === 'line'" class="bar-chart">
              <div
                v-for="(label, idx) in chart.labels"
                :key="idx"
                class="bar-item"
              >
                <div class="bar-label" :title="label">{{ label }}</div>
                <div class="bar-track">
                  <div
                    class="bar-fill"
                    :style="{
                      width: (chart.values[idx] / getMaxValue(chart.values)) * 100 + '%',
                      backgroundColor: barColors[idx % barColors.length],
                    }"
                  />
                </div>
                <div class="bar-value">{{ chart.values[idx] }}</div>
              </div>
            </div>

            <!-- 饼图 -->
            <div v-else-if="chart.type === 'pie' || chart.type === 'doughnut'" class="pie-chart">
              <div class="pie-visual">
                <div
                  class="pie-circle"
                  :class="{ 'pie-doughnut': chart.type === 'doughnut' }"
                  :style="{ background: getPieGradient(chart.values) }"
                />
              </div>
              <div class="pie-legend">
                <div v-for="(label, idx) in chart.labels" :key="idx" class="legend-item">
                  <span class="legend-dot" :style="{ backgroundColor: barColors[idx % barColors.length] }" />
                  <span class="legend-label">{{ label }}</span>
                  <span class="legend-value">{{ chart.values[idx] }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-if="!loading && Object.keys(quickStats).length === 0 && customCards.length === 0 && chartList.length === 0" class="empty-state">
        <IconifyIcon icon="lucide:bar-chart-big" :size="48" style="color: #d9d9d9" />
        <div style="color: #999; margin-top: 8px">暂无统计数据</div>
      </div>
    </a-spin>
  </div>
</template>

<style scoped lang="scss">
.dashboard-renderer {
  padding: 16px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 16px;
  color: #333;
}

.stats-section {
  margin-bottom: 24px;
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
}

.stat-card {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  border-top: 3px solid #1890ff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
  transition: transform 0.2s, box-shadow 0.2s;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  }
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-info {
  flex: 1;
  min-width: 0;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
  color: #333;
}

.stat-label {
  font-size: 13px;
  color: #999;
  margin-top: 4px;
}

.charts-section {
  margin-bottom: 24px;
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: 16px;
}

.chart-card {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.chart-title {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 16px;
  color: #333;
}

// 柱状图样式
.bar-chart {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bar-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bar-label {
  width: 80px;
  font-size: 12px;
  color: #666;
  text-align: right;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex-shrink: 0;
}

.bar-track {
  flex: 1;
  height: 20px;
  background: #f5f5f5;
  border-radius: 4px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.6s ease;
  min-width: 4px;
}

.bar-value {
  width: 50px;
  font-size: 12px;
  font-weight: 600;
  color: #333;
  flex-shrink: 0;
}

// 饼图样式
.pie-chart {
  display: flex;
  align-items: center;
  gap: 24px;
}

.pie-visual {
  flex-shrink: 0;
}

.pie-circle {
  width: 120px;
  height: 120px;
  border-radius: 50%;
}

.pie-doughnut {
  position: relative;

  &::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 60px;
    height: 60px;
    background: #fff;
    border-radius: 50%;
  }
}

.pie-legend {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.legend-label {
  flex: 1;
  color: #666;
}

.legend-value {
  font-weight: 600;
  color: #333;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
}

// 移动端适配
@media (max-width: 768px) {
  .stats-cards {
    grid-template-columns: repeat(2, 1fr);
  }

  .charts-grid {
    grid-template-columns: 1fr;
  }

  .pie-chart {
    flex-direction: column;
  }

  .stat-card {
    padding: 14px;
  }

  .stat-value {
    font-size: 22px;
  }
}

@media (max-width: 480px) {
  .stats-cards {
    grid-template-columns: 1fr;
  }
}
</style>
