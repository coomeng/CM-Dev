<script setup lang="ts">
import { ref, watch } from 'vue'
import { getStatusLogs } from '#/api/bill-runtime/statusLog'
import type { BillStatusLogVO } from '#/api/bill-runtime/statusLog'

const props = defineProps<{
  configCode: string
  billId: string | number
}>()

const loading = ref(false)
const error = ref(false)
const logs = ref<BillStatusLogVO[]>([])

const actionColorMap: Record<string, string> = {
  submit: 'blue',
  approve: 'green',
  revoke: 'orange',
  void: 'red',
}

function getActionColor(action: string): string {
  return actionColorMap[action] || 'blue'
}

async function loadLogs() {
  if (!props.configCode || !props.billId) return
  loading.value = true
  error.value = false
  logs.value = []
  try {
    const data = await getStatusLogs(props.configCode, props.billId)
    logs.value = data || []
  } catch (e) {
    console.error('[BillStatusTimeline] 加载状态日志失败:', e)
    error.value = true
  } finally {
    loading.value = false
  }
}

watch(
  () => props.billId,
  (val) => {
    if (val) loadLogs()
  },
  { immediate: true },
)

defineExpose({ reload: loadLogs })
</script>

<template>
  <a-spin :spinning="loading">
    <template v-if="error">
      <a-empty description="加载失败，请稍后重试" />
    </template>
    <template v-else-if="!logs.length && !loading">
      <a-empty description="暂无状态变更记录" />
    </template>
    <template v-else>
      <a-timeline>
        <a-timeline-item
          v-for="log in logs"
          :key="log.id"
          :color="getActionColor(log.action)"
        >
          <div style="font-weight: 500">
            {{ log.actionLabel }}
            <span style="color: #666; font-weight: 400; margin-left: 8px">
              {{ log.fromStatusLabel }} → {{ log.toStatusLabel }}
            </span>
          </div>
          <div style="color: #666; font-size: 12px; margin-top: 4px">
            {{ log.operatorName }}
          </div>
          <div
            v-if="log.remark"
            style="color: #999; font-size: 12px; margin-top: 4px"
          >
            {{ log.remark }}
          </div>
          <div style="color: #bbb; font-size: 11px; margin-top: 2px">
            {{ log.createTime }}
          </div>
        </a-timeline-item>
      </a-timeline>
    </template>
  </a-spin>
</template>
