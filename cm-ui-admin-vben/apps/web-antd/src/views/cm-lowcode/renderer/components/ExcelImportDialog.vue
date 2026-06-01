<script lang="ts" setup>
/**
 * Excel导入对话框组件
 * 支持：选择文件 → 上传 → 显示结果（成功/失败/错误详情）
 */
import { ref, computed } from 'vue'
import { message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import { importExcel, downloadTemplate } from '../../shared/api/excelApi'

defineOptions({ name: 'ExcelImportDialog' })

const props = defineProps<{
  configCode: string
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void
  (e: 'success'): void
}>()

// 状态
const uploading = ref(false)
const fileList = ref<File[]>([])
const importResult = ref<{
  successCount: number
  failCount: number
  errors: string[]
} | null>(null)

const dialogVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val),
})

// 选择文件（手动上传模式）
function handleBeforeUpload(file: File) {
  const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls')
  if (!isExcel) {
    message.error('请选择Excel文件(.xlsx / .xls)')
    return false
  }
  if (file.size > 10 * 1024 * 1024) {
    message.error('文件大小不能超过10MB')
    return false
  }
  fileList.value = [file]
  return false // 阻止自动上传
}

// 移除文件
function handleRemove() {
  fileList.value = []
  importResult.value = null
}

// 执行导入
async function handleImport() {
  if (fileList.value.length === 0) {
    message.warning('请先选择要导入的Excel文件')
    return
  }
  uploading.value = true
  importResult.value = null
  try {
    const res = await importExcel(props.configCode, fileList.value[0]!)
    importResult.value = res as any
    if (res && (res as any).failCount === 0) {
      message.success(`导入成功，共 ${(res as any).successCount} 条数据`)
      emit('success')
    } else {
      message.warning(`导入完成：成功 ${(res as any)?.successCount || 0} 条，失败 ${(res as any)?.failCount || 0} 条`)
    }
  } catch (e: any) {
    message.error('导入失败：' + (e?.message || '未知错误'))
    importResult.value = { successCount: 0, failCount: 0, errors: [e?.message || '导入异常'] }
  } finally {
    uploading.value = false
  }
}

// 下载模板
async function handleDownloadTemplate() {
  try {
    await downloadTemplate(props.configCode)
    message.success('模板下载成功')
  } catch (e) {
    message.error('模板下载失败')
  }
}

// 关闭对话框
function handleClose() {
  fileList.value = []
  importResult.value = null
  dialogVisible.value = false
}
</script>

<template>
  <a-modal
    v-model:open="dialogVisible"
    title="Excel数据导入"
    :width="560"
    :footer="null"
    @cancel="handleClose"
  >
    <div class="import-dialog">
      <!-- 步骤1：下载模板 -->
      <div class="import-step">
        <div class="step-header">
          <span class="step-num">1</span>
          <span class="step-title">下载导入模板</span>
        </div>
        <a-button type="link" @click="handleDownloadTemplate">
          <template #icon><IconifyIcon icon="lucide:download" /></template>
          下载Excel模板
        </a-button>
      </div>

      <!-- 步骤2：选择文件 -->
      <div class="import-step">
        <div class="step-header">
          <span class="step-num">2</span>
          <span class="step-title">选择导入文件</span>
        </div>
        <a-upload
          :file-list="[]"
          :before-upload="handleBeforeUpload"
          accept=".xlsx,.xls"
          :max-count="1"
        >
          <a-button>
            <template #icon><IconifyIcon icon="lucide:upload" /></template>
            选择Excel文件
          </a-button>
        </a-upload>
        <div v-if="fileList.length > 0" class="file-info">
          <IconifyIcon icon="lucide:file-spreadsheet" class="file-icon" />
          <span class="file-name">{{ fileList[0]?.name }}</span>
          <a-button type="link" size="small" danger @click="handleRemove">移除</a-button>
        </div>
      </div>

      <!-- 步骤3：执行导入 -->
      <div class="import-step">
        <div class="step-header">
          <span class="step-num">3</span>
          <span class="step-title">执行导入</span>
        </div>
        <a-button
          type="primary"
          :loading="uploading"
          :disabled="fileList.length === 0"
          @click="handleImport"
        >
          {{ uploading ? '导入中...' : '开始导入' }}
        </a-button>
      </div>

      <!-- 导入结果 -->
      <div v-if="importResult" class="import-result">
        <a-alert
          v-if="importResult.failCount === 0"
          type="success"
          :message="`导入成功！共 ${importResult.successCount} 条数据`"
          show-icon
        />
        <a-alert
          v-else
          type="warning"
          :message="`导入完成：成功 ${importResult.successCount} 条，失败 ${importResult.failCount} 条`"
          show-icon
        >
          <template #description>
            <div v-if="importResult.errors?.length" class="error-list">
              <div v-for="(err, idx) in importResult.errors.slice(0, 10)" :key="idx" class="error-item">
                {{ err }}
              </div>
              <div v-if="importResult.errors.length > 10" class="error-more">
                ... 还有 {{ importResult.errors.length - 10 }} 条错误
              </div>
            </div>
          </template>
        </a-alert>
      </div>
    </div>
  </a-modal>
</template>

<style scoped lang="scss">
.import-dialog {
  padding: 8px 0;
}

.import-step {
  padding: 12px 0;
  border-bottom: 1px dashed #f0f0f0;

  &:last-of-type {
    border-bottom: none;
  }
}

.step-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.step-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #1890ff;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
}

.step-title {
  font-weight: 500;
  color: #262626;
}

.file-info {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  padding: 6px 12px;
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: 4px;

  .file-icon {
    color: #52c41a;
    font-size: 16px;
  }

  .file-name {
    flex: 1;
    color: #262626;
    font-size: 13px;
  }
}

.import-result {
  margin-top: 16px;
}

.error-list {
  margin-top: 8px;
  max-height: 200px;
  overflow-y: auto;
}

.error-item {
  padding: 2px 0;
  font-size: 12px;
  color: #ff4d4f;
}

.error-more {
  padding: 4px 0;
  font-size: 12px;
  color: #8c8c8c;
  font-style: italic;
}
</style>
