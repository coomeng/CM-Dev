<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 数据操作审计日志
 */
import { ref, onMounted, computed } from 'vue'
import { Page } from '@vben/common-ui'
import { message } from 'ant-design-vue'

import {
  getConfigPage,
  getAuditLogs,
  type ConfigVO,
  type AuditLog,
} from '#/api/cm-lowcode/config'

defineOptions({ name: 'CmLowcodeAudit' })

const configList = ref<ConfigVO[]>([])
const selectedConfig = ref<string>('')
const dataIdFilter = ref('')
const auditLogs = ref<AuditLog[]>([])
const loading = ref(false)
const detailVisible = ref(false)
const detailRecord = ref<AuditLog | null>(null)

const columns = [
  { title: 'ID', dataIndex: 'id', width: 60 },
  { title: '操作', key: 'operation', width: 80 },
  { title: '数据ID', dataIndex: 'data_id', width: 100 },
  { title: '变更摘要', dataIndex: 'change_summary', ellipsis: true },
  { title: '操作人', dataIndex: 'user_name', width: 100 },
  { title: '操作时间', dataIndex: 'create_time', width: 180 },
  { title: '', key: 'action', width: 80 },
]

async function loadConfigs() {
  try {
    const res = await getConfigPage({ pageNo: 1, pageSize: 100 })
    configList.value = res?.list || []
    if (configList.value.length > 0 && !selectedConfig.value) {
      selectedConfig.value = configList.value[0]!.code
    }
  } catch (e) {
    console.error('加载配置列表失败', e)
  }
}

async function loadLogs() {
  if (!selectedConfig.value) {
    message.warning('请选择配置')
    return
  }
  loading.value = true
  try {
    const logs = await getAuditLogs(
      selectedConfig.value,
      dataIdFilter.value || undefined,
      200,
    )
    auditLogs.value = logs || []
  } catch (e) {
    auditLogs.value = []
    message.error('加载审计日志失败')
  } finally {
    loading.value = false
  }
}

function getOpColor(op: string): string {
  if (op === 'INSERT') return 'success'
  if (op === 'DELETE') return 'error'
  return 'processing'
}

function getOpLabel(op: string): string {
  if (op === 'INSERT') return '新增'
  if (op === 'DELETE') return '删除'
  if (op === 'UPDATE') return '更新'
  return op
}

function showDetail(record: AuditLog) {
  detailRecord.value = record
  detailVisible.value = true
}

const parsedOldData = computed(() => {
  if (!detailRecord.value?.old_data) return null
  try { return JSON.parse(detailRecord.value.old_data) } catch { return null }
})

const parsedNewData = computed(() => {
  if (!detailRecord.value?.new_data) return null
  try { return JSON.parse(detailRecord.value.new_data) } catch { return null }
})

const changedFields = computed(() => {
  if (!parsedOldData.value || !parsedNewData.value) return []
  const changes: Array<{ field: string; oldVal: any; newVal: any }> = []
  for (const key of Object.keys(parsedNewData.value)) {
    const oldVal = parsedOldData.value[key]
    const newVal = parsedNewData.value[key]
    if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
      changes.push({ field: key, oldVal, newVal })
    }
  }
  return changes
})

onMounted(async () => {
  await loadConfigs()
  if (selectedConfig.value) {
    loadLogs()
  }
})
</script>

<template>
  <Page
    title="审计日志"
    description="CooMeng Low-Code Platform - 数据操作变更追踪"
  >
    <!-- 筛选区域 -->
    <a-card :bordered="false" class="mb-4">
      <a-form layout="inline">
        <a-form-item label="配置">
          <a-select
            v-model:value="selectedConfig"
            placeholder="选择配置"
            style="width: 220px"
            show-search
            :filter-option="(input: string, option: any) => option.label?.toLowerCase().includes(input.toLowerCase())"
          >
            <a-select-option
              v-for="c in configList"
              :key="c.code"
              :value="c.code"
              :label="`${c.name}(${c.code})`"
            >
              {{ c.name }} <span style="color: #999">({{ c.code }})</span>
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="数据ID">
          <a-input v-model:value="dataIdFilter" placeholder="可选，精确匹配" allow-clear style="width: 160px" />
        </a-form-item>
        <a-form-item>
          <a-space :size="8">
            <a-button type="primary" :loading="loading" @click="loadLogs">查询</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- 日志表格 -->
    <a-card :bordered="false">
      <template #title>
        操作记录 <a-tag>{{ auditLogs.length }} 条</a-tag>
      </template>
      <a-table
        :columns="columns"
        :data-source="auditLogs"
        :loading="loading"
        :pagination="{ pageSize: 20, showSizeChanger: true, showQuickJumper: true }"
        row-key="id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'operation'">
            <a-tag :color="getOpColor(record.operation)">{{ getOpLabel(record.operation) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" @click="showDetail(record)">详情</a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 详情弹窗 -->
    <a-modal
      v-model:open="detailVisible"
      title="变更详情"
      width="700px"
      :footer="null"
    >
      <template v-if="detailRecord">
        <a-descriptions :column="2" size="small" bordered class="mb-3">
          <a-descriptions-item label="操作">
            <a-tag :color="getOpColor(detailRecord.operation)">{{ getOpLabel(detailRecord.operation) }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="数据ID">{{ detailRecord.data_id }}</a-descriptions-item>
          <a-descriptions-item label="操作人">{{ detailRecord.user_name }}</a-descriptions-item>
          <a-descriptions-item label="操作时间">{{ detailRecord.create_time }}</a-descriptions-item>
          <a-descriptions-item label="表名" :span="2">{{ detailRecord.table_name }}</a-descriptions-item>
          <a-descriptions-item label="变更摘要" :span="2">{{ detailRecord.change_summary }}</a-descriptions-item>
        </a-descriptions>

        <!-- 字段级变更对比 -->
        <template v-if="changedFields.length > 0">
          <h4 style="margin: 12px 0 8px">字段变更对比</h4>
          <a-table
            :columns="[
              { title: '字段', dataIndex: 'field', width: 150 },
              { title: '变更前', dataIndex: 'oldVal', ellipsis: true },
              { title: '变更后', dataIndex: 'newVal', ellipsis: true },
            ]"
            :data-source="changedFields"
            :pagination="false"
            row-key="field"
            size="small"
          >
            <template #bodyCell="{ column, record: row }">
              <template v-if="column.dataIndex === 'oldVal'">
                <span style="color: #f5222d">{{ row.oldVal ?? '-' }}</span>
              </template>
              <template v-else-if="column.dataIndex === 'newVal'">
                <span style="color: #52c41a">{{ row.newVal ?? '-' }}</span>
              </template>
            </template>
          </a-table>
        </template>

        <!-- 原始JSON -->
        <a-collapse v-if="detailRecord.old_data || detailRecord.new_data" class="mt-3">
          <a-collapse-panel key="raw" header="原始JSON数据">
            <template v-if="detailRecord.old_data">
              <h5>变更前</h5>
              <pre style="font-size: 12px; max-height: 200px; overflow: auto; background: #fafafa; padding: 8px; border-radius: 4px">{{ detailRecord.old_data }}</pre>
            </template>
            <template v-if="detailRecord.new_data">
              <h5>变更后</h5>
              <pre style="font-size: 12px; max-height: 200px; overflow: auto; background: #fafafa; padding: 8px; border-radius: 4px">{{ detailRecord.new_data }}</pre>
            </template>
          </a-collapse-panel>
        </a-collapse>
      </template>
    </a-modal>
  </Page>
</template>

<style scoped>
.mb-4 {
  margin-bottom: 16px;
}
.mb-3 {
  margin-bottom: 12px;
}
.mt-3 {
  margin-top: 12px;
}
</style>
