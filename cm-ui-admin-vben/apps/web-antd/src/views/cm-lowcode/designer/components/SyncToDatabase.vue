<script lang="ts" setup>
/**
 * 字段同步到数据库组件
 * 支持: 预览待创建字段、确认后创建
 */
import { ref, computed } from 'vue'
import { IconifyIcon } from '@vben/icons'
import { message, Modal } from 'ant-design-vue'
import { syncFieldsToDatabase, getTableSchema, type FieldDef, type SyncFieldsResult } from '#/api/cm-lowcode/config'

const props = defineProps<{
  tableName: string
  fields: Array<{ field: string; label: string; type: string; required?: boolean }>
}>()

const emit = defineEmits<{
  (e: 'success'): void
}>()

const showModal = ref(false)
const loading = ref(false)
const previewLoading = ref(false)
const previewResult = ref<{
  toCreate: FieldDef[]
  existing: string[]
}>({ toCreate: [], existing: [] })

// 预览变更（检查哪些字段需要创建）
async function handlePreview() {
  if (!props.tableName) {
    message.warning('请先设置数据表名')
    return
  }
  if (!props.fields || props.fields.length === 0) {
    message.warning('没有字段需要同步')
    return
  }

  previewLoading.value = true
  try {
    // 获取表现有字段
    const existingFields = await getTableSchema(props.tableName)
    const existingFieldNames = new Set(existingFields.map(f => f.field.toLowerCase()))

    // 分类字段
    const toCreate: FieldDef[] = []
    const existing: string[] = []

    for (const field of props.fields) {
      if (existingFieldNames.has(field.field.toLowerCase())) {
        existing.push(field.field)
      } else {
        toCreate.push({
          field: field.field,
          label: field.label,
          type: field.type,
          required: field.required
        })
      }
    }

    previewResult.value = { toCreate, existing }
    showModal.value = true
  } catch (e: any) {
    message.error('获取表结构失败: ' + (e.message || '未知错误'))
  } finally {
    previewLoading.value = false
  }
}

// 执行同步
async function handleSync() {
  if (previewResult.value.toCreate.length === 0) {
    message.info('没有需要创建的字段')
    showModal.value = false
    return
  }

  loading.value = true
  try {
    const result: SyncFieldsResult = await syncFieldsToDatabase(props.tableName, previewResult.value.toCreate)

    if (result.failedFields.length > 0) {
      message.warning(result.message)
    } else {
      message.success(result.message)
    }
    showModal.value = false
    emit('success')
  } catch (e: any) {
    message.error('同步失败: ' + (e.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

// 打开确认弹窗
function openConfirmModal() {
  handlePreview()
}

const hasChanges = computed(() => {
  return previewResult.value.toCreate.length > 0
})
</script>

<template>
  <div class="sync-to-database">
    <a-button :loading="previewLoading" @click="handlePreview">
      <IconifyIcon icon="lucide:database" /> 同步到数据库
    </a-button>

    <a-modal
      v-model:open="showModal"
      title="同步字段到数据库"
      width="600px"
      ok-text="确认创建"
      :ok-button-props="{ disabled: !hasChanges, danger: true }"
      :confirm-loading="loading"
      @ok="handleSync"
    >
      <!-- 表名提示 -->
      <a-alert
        type="info"
        :message="`目标表: ${tableName}`"
        show-icon
        style="margin-bottom: 16px"
      />

      <!-- 变更汇总 -->
      <div class="summary-cards">
        <div class="summary-card add">
          <div class="card-value">{{ previewResult.toCreate.length }}</div>
          <div class="card-label">待创建字段</div>
        </div>
        <div class="summary-card existing">
          <div class="card-value">{{ previewResult.existing.length }}</div>
          <div class="card-label">已存在字段</div>
        </div>
      </div>

      <!-- 待创建字段列表 -->
      <div v-if="previewResult.toCreate.length > 0" class="field-list" style="margin-top: 16px">
        <div class="list-header">以下字段将被创建：</div>
        <div v-for="field in previewResult.toCreate" :key="field.field" class="change-item add">
          <IconifyIcon icon="lucide:plus" />
          <span class="col-name">{{ field.field }}</span>
          <a-tag size="small">{{ field.type }}</a-tag>
          <span class="col-comment">{{ field.label }}</span>
          <a-tag v-if="field.required" size="small" color="red">必填</a-tag>
        </div>
      </div>

      <!-- 已存在字段 -->
      <div v-if="previewResult.existing.length > 0" class="field-list" style="margin-top: 16px">
        <div class="list-header">以下字段已存在（跳过）：</div>
        <div class="existing-fields">
          <a-tag v-for="field in previewResult.existing" :key="field" color="default">{{ field }}</a-tag>
        </div>
      </div>

      <a-empty v-if="!hasChanges && previewResult.existing.length === 0" description="没有字段需要同步" style="margin-top: 16px" />

      <!-- 警告提示 -->
      <a-alert
        v-if="hasChanges"
        type="warning"
        message="请确认以上字段信息正确，创建后无法自动回滚"
        show-icon
        style="margin-top: 16px"
      />
    </a-modal>
  </div>
</template>

<style scoped>
.sync-to-database {
  display: inline-block;
}

.summary-cards {
  display: flex;
  gap: 12px;
}

.summary-card {
  flex: 1;
  padding: 12px;
  border-radius: 6px;
  text-align: center;
}

.summary-card.add { background: #f6ffed; border: 1px solid #b7eb8f; }
.summary-card.existing { background: #f0f0f0; border: 1px solid #d9d9d9; }

.card-value {
  font-size: 24px;
  font-weight: 600;
}

.summary-card.add .card-value { color: #52c41a; }
.summary-card.existing .card-value { color: #666; }

.card-label {
  font-size: 12px;
  color: #666;
  margin-top: 4px;
}

.list-header {
  font-weight: 500;
  margin-bottom: 8px;
  color: #333;
}

.change-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  margin-bottom: 4px;
  border-radius: 4px;
  font-size: 13px;
}

.change-item.add { background: #f6ffed; color: #52c41a; }

.col-name {
  font-family: monospace;
  font-weight: 500;
  color: #333;
}

.col-comment {
  color: #666;
  font-size: 12px;
}

.existing-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
