<script lang="ts" setup>
/**
 * 操作日志查看器 - 抽屉组件
 * 展示低代码数据的增删改操作审计日志
 */
import { ref, computed, watch } from 'vue'
import { message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import { getOperationLogs, type OperationLogItem } from '../../shared/api/lowcodeApi'

defineOptions({ name: 'OperationLogDrawer' })

const props = defineProps<{
  visible: boolean
  configCode: string
  dataId?: string
}>()

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void
}>()

const drawerVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val),
})

const loading = ref(false)
const logs = ref<OperationLogItem[]>([])
const expandedLogId = ref<number | null>(null)
const filterOp = ref<string>('ALL')

// 加载日志
async function loadLogs() {
  if (!props.configCode) return
  loading.value = true
  try {
    const res = await getOperationLogs(props.configCode, props.dataId, 100)
    logs.value = (res as any) || []
  } catch (e) {
    message.error('加载操作日志失败')
    logs.value = []
  } finally {
    loading.value = false
  }
}

// 打开时自动加载
watch(() => props.visible, (val) => {
  if (val) loadLogs()
})

// 过滤后的日志
const filteredLogs = computed(() => {
  if (filterOp.value === 'ALL') return logs.value
  return logs.value.filter(log => log.operation === filterOp.value)
})

// 操作类型标签颜色
function getOpColor(op: string): string {
  switch (op) {
    case 'INSERT': return 'green'
    case 'UPDATE': return 'orange'
    case 'DELETE': return 'red'
    default: return 'default'
  }
}

// 操作类型中文
function getOpLabel(op: string): string {
  switch (op) {
    case 'INSERT': return '新增'
    case 'UPDATE': return '更新'
    case 'DELETE': return '删除'
    default: return op
  }
}

// 展开/折叠日志详情
function toggleExpand(logId: number) {
  expandedLogId.value = expandedLogId.value === logId ? null : logId
}

// 解析JSON数据
function parseJsonSafe(str: string | null): Record<string, any> | null {
  if (!str) return null
  try {
    return JSON.parse(str)
  } catch {
    return null
  }
}

// 计算变更字段差异
function getFieldChanges(log: OperationLogItem): Array<{ field: string; oldVal: any; newVal: any }> {
  const oldData = parseJsonSafe(log.old_data)
  const newData = parseJsonSafe(log.new_data)
  if (!oldData && !newData) return []

  const changes: Array<{ field: string; oldVal: any; newVal: any }> = []

  if (log.operation === 'INSERT' && newData) {
    Object.entries(newData).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') {
        changes.push({ field: k, oldVal: '-', newVal: v })
      }
    })
  } else if (log.operation === 'DELETE' && oldData) {
    Object.entries(oldData).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') {
        changes.push({ field: k, oldVal: v, newVal: '-' })
      }
    })
  } else if (log.operation === 'UPDATE' && oldData && newData) {
    Object.keys(newData).forEach(k => {
      const oldVal = oldData[k]
      const newVal = newData[k]
      if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
        changes.push({ field: k, oldVal: oldVal ?? '-', newVal: newVal ?? '-' })
      }
    })
  }

  return changes
}

// 格式化值
function fmtVal(val: any): string {
  if (val === null || val === undefined) return '-'
  if (typeof val === 'object') return JSON.stringify(val)
  return String(val)
}
</script>

<template>
  <a-drawer
    v-model:open="drawerVisible"
    title="操作日志"
    :width="640"
    placement="right"
  >
    <!-- 顶部工具栏 -->
    <div class="log-toolbar">
      <a-radio-group v-model:value="filterOp" button-style="solid" size="small">
        <a-radio-button value="ALL">全部</a-radio-button>
        <a-radio-button value="INSERT">新增</a-radio-button>
        <a-radio-button value="UPDATE">更新</a-radio-button>
        <a-radio-button value="DELETE">删除</a-radio-button>
      </a-radio-group>
      <a-button size="small" @click="loadLogs" :loading="loading">
        <template #icon><IconifyIcon icon="lucide:refresh-cw" /></template>
        刷新
      </a-button>
    </div>

    <!-- 日志时间线 -->
    <a-spin :spinning="loading">
      <div v-if="filteredLogs.length === 0" class="log-empty">
        <a-empty description="暂无操作日志" />
      </div>
      <a-timeline v-else class="log-timeline">
        <a-timeline-item
          v-for="log in filteredLogs"
          :key="log.id"
          :color="getOpColor(log.operation)"
        >
          <div class="log-item" @click="toggleExpand(log.id)">
            <div class="log-header">
              <a-tag :color="getOpColor(log.operation)" size="small">
                {{ getOpLabel(log.operation) }}
              </a-tag>
              <span class="log-summary">{{ log.change_summary }}</span>
              <IconifyIcon
                :icon="expandedLogId === log.id ? 'lucide:chevron-up' : 'lucide:chevron-down'"
                class="expand-icon"
              />
            </div>
            <div class="log-meta">
              <span>
                <IconifyIcon icon="lucide:user" />
                {{ log.user_name || '系统' }}
              </span>
              <span>
                <IconifyIcon icon="lucide:clock" />
                {{ log.create_time }}
              </span>
              <span v-if="log.data_id">
                <IconifyIcon icon="lucide:hash" />
                ID: {{ log.data_id }}
              </span>
            </div>

            <!-- 展开的详情 -->
            <div v-if="expandedLogId === log.id" class="log-detail">
              <div class="detail-title">变更详情</div>
              <a-table
                :data-source="getFieldChanges(log)"
                :columns="[
                  { title: '字段', dataIndex: 'field', width: 160 },
                  { title: '旧值', dataIndex: 'oldVal', ellipsis: true },
                  { title: '新值', dataIndex: 'newVal', ellipsis: true },
                ]"
                :pagination="false"
                size="small"
                bordered
              >
                <template #bodyCell="{ column, record }">
                  <template v-if="column.dataIndex === 'oldVal'">
                    <span :class="{ 'val-removed': log.operation === 'UPDATE' }">
                      {{ fmtVal(record.oldVal) }}
                    </span>
                  </template>
                  <template v-if="column.dataIndex === 'newVal'">
                    <span :class="{ 'val-added': log.operation === 'UPDATE' }">
                      {{ fmtVal(record.newVal) }}
                    </span>
                  </template>
                </template>
              </a-table>
            </div>
          </div>
        </a-timeline-item>
      </a-timeline>
    </a-spin>
  </a-drawer>
</template>

<style scoped lang="scss">
.log-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.log-timeline {
  padding-top: 8px;
}

.log-item {
  cursor: pointer;
  padding: 8px;
  border-radius: 6px;
  transition: background 0.2s;

  &:hover {
    background: #fafafa;
  }
}

.log-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.log-summary {
  flex: 1;
  font-size: 13px;
  color: #262626;
}

.expand-icon {
  color: #bfbfbf;
  font-size: 14px;
  transition: transform 0.2s;
}

.log-meta {
  display: flex;
  gap: 16px;
  margin-top: 6px;
  font-size: 12px;
  color: #8c8c8c;

  span {
    display: flex;
    align-items: center;
    gap: 4px;
  }
}

.log-detail {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed #e8e8e8;
}

.detail-title {
  font-size: 12px;
  font-weight: 500;
  color: #595959;
  margin-bottom: 8px;
}

.val-removed {
  color: #ff4d4f;
  text-decoration: line-through;
}

.val-added {
  color: #52c41a;
  font-weight: 500;
}

.log-empty {
  padding: 60px 0;
}
</style>
