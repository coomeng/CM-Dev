<script lang="ts" setup>
/**
 * 配置导入/导出组件
 * 支持: JSON导出、JSON导入、剪贴板复制、模板导出、配置预览
 */
import { ref, computed } from 'vue'
import { IconifyIcon } from '@vben/icons'
import { message } from 'ant-design-vue'

const props = defineProps<{
  config: any
  configType: string
}>()

const emit = defineEmits<{
  (e: 'import', config: any): void
}>()

const showImportModal = ref(false)
const showPreviewModal = ref(false)
const importJson = ref('')
const importError = ref('')

// 配置统计信息
const configStats = computed(() => {
  const stats = {
    masterFieldCount: 0,
    moduleCount: 0,
    detailCount: 0,
    detailColumnCount: 0,
    linkageRuleCount: 0,
    buttonCount: 0,
  }
  if (props.config) {
    stats.moduleCount = props.config.master?.modules?.length || 0
    props.config.master?.modules?.forEach((m: any) => {
      stats.masterFieldCount += m.fields?.length || 0
    })
    stats.detailCount = props.config.details?.length || 0
    props.config.details?.forEach((d: any) => {
      stats.detailColumnCount += d.columns?.length || 0
    })
    stats.linkageRuleCount = props.config.linkageRules?.length || 0
    stats.buttonCount = props.config.formButtons?.length || 0
  }
  return stats
})

// 导出格式化的JSON
const formattedJson = computed(() => {
  return JSON.stringify(props.config, null, 2)
})

// 导出为JSON文件
function handleExport(type: 'full' | 'master' | 'detail' | 'template' = 'full') {
  let exportData: any
  let filename: string

  switch (type) {
    case 'master':
      exportData = {
        code: props.config.code,
        type: props.configType,
        master: props.config.master
      }
      filename = `${props.config.code || 'config'}_master_${Date.now()}.json`
      break
    case 'detail':
      exportData = {
        code: props.config.code,
        type: props.configType,
        details: props.config.details
      }
      filename = `${props.config.code || 'config'}_details_${Date.now()}.json`
      break
    case 'template':
      exportData = createTemplate()
      filename = `${props.configType}_template_${Date.now()}.json`
      break
    default:
      exportData = props.config
      filename = `${props.config.code || 'config'}_${props.configType}_${Date.now()}.json`
  }

  const json = JSON.stringify(exportData, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
  message.success('导出成功')
}

// 创建空白模板
function createTemplate() {
  return {
    code: '',
    name: '',
    type: props.configType,
    master: {
      title: '主表',
      tableName: '',
      apiPath: '',
      modules: [{ id: 'basic', name: '基础信息', fields: [], fixed: false, collapsed: false }],
      layout: { type: 'horizontal', labelWidth: 120, columns: 2 },
    },
    details: [{ key: 'detail_1', title: '从表1', relationField: '', columns: [], editable: true }],
    api: { get: '', save: '' },
    linkageRules: [],
    formButtons: [],
  }
}

// 复制到剪贴板
function handleCopy() {
  const json = JSON.stringify(props.config, null, 2)
  navigator.clipboard.writeText(json)
  message.success('已复制到剪贴板')
}

// 打开导入弹窗
function openImportModal() {
  importJson.value = ''
  importError.value = ''
  showImportModal.value = true
}

// 验证并导入
function handleImport() {
  importError.value = ''

  if (!importJson.value.trim()) {
    importError.value = '请输入JSON配置'
    return
  }

  try {
    const config = JSON.parse(importJson.value)

    // 基础验证
    if (!config.code) {
      importError.value = '配置缺少 code 字段'
      return
    }
    if (!config.type) {
      importError.value = '配置缺少 type 字段'
      return
    }
    if (config.type !== props.configType) {
      importError.value = `配置类型不匹配，期望 ${props.configType}，实际 ${config.type}`
      return
    }

    emit('import', config)
    showImportModal.value = false
    message.success('导入成功')
  } catch (e) {
    importError.value = 'JSON格式错误，请检查'
  }
}

// 从文件导入
function handleFileImport(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = (e) => {
    importJson.value = e.target?.result as string || ''
  }
  reader.readAsText(file)
  input.value = '' // 重置以允许重复选择同一文件
}

// 从剪贴板粘贴
async function handlePaste() {
  try {
    const text = await navigator.clipboard.readText()
    importJson.value = text
  } catch (e) {
    message.error('读取剪贴板失败')
  }
}
</script>

<template>
  <div class="config-import-export">
    <a-dropdown>
      <a-button>
        <IconifyIcon icon="lucide:download" /> 导入/导出
        <IconifyIcon icon="lucide:chevron-down" style="margin-left: 4px" />
      </a-button>
      <template #overlay>
        <a-menu>
          <a-menu-item-group title="导出">
            <a-menu-item key="export-full" @click="handleExport('full')">
              <span class="menu-item-content"><IconifyIcon icon="lucide:file-json" /><span>导出完整配置</span></span>
            </a-menu-item>
            <a-menu-item key="export-master" @click="handleExport('master')">
              <span class="menu-item-content"><IconifyIcon icon="lucide:file-text" /><span>仅导出主表配置</span></span>
            </a-menu-item>
            <a-menu-item key="export-detail" @click="handleExport('detail')">
              <span class="menu-item-content"><IconifyIcon icon="lucide:table" /><span>仅导出从表配置</span></span>
            </a-menu-item>
            <a-menu-item key="export-template" @click="handleExport('template')">
              <span class="menu-item-content"><IconifyIcon icon="lucide:file-plus" /><span>导出空白模板</span></span>
            </a-menu-item>
          </a-menu-item-group>
          <a-menu-divider />
          <a-menu-item-group title="其他">
            <a-menu-item key="copy" @click="handleCopy">
              <span class="menu-item-content"><IconifyIcon icon="lucide:copy" /><span>复制到剪贴板</span></span>
            </a-menu-item>
            <a-menu-item key="preview" @click="showPreviewModal = true">
              <span class="menu-item-content"><IconifyIcon icon="lucide:eye" /><span>预览配置JSON</span></span>
            </a-menu-item>
          </a-menu-item-group>
          <a-menu-divider />
          <a-menu-item key="import" @click="openImportModal">
            <span class="menu-item-content"><IconifyIcon icon="lucide:file-up" /><span>导入配置</span></span>
          </a-menu-item>
        </a-menu>
      </template>
    </a-dropdown>

    <!-- 导入弹窗 -->
    <a-modal
      v-model:open="showImportModal"
      title="导入配置"
      width="600px"
      @ok="handleImport"
    >
      <div class="import-actions">
        <a-space>
          <a-upload
            :show-upload-list="false"
            :before-upload="() => false"
            accept=".json"
            @change="handleFileImport"
          >
            <a-button size="small">
              <IconifyIcon icon="lucide:file" /> 选择文件
            </a-button>
          </a-upload>
          <a-button size="small" @click="handlePaste">
            <IconifyIcon icon="lucide:clipboard" /> 从剪贴板粘贴
          </a-button>
        </a-space>
      </div>

      <a-textarea
        v-model:value="importJson"
        placeholder="粘贴JSON配置内容..."
        :rows="15"
        style="font-family: monospace; font-size: 12px"
      />

      <a-alert
        v-if="importError"
        type="error"
        :message="importError"
        show-icon
        style="margin-top: 12px"
      />

      <div class="import-tips">
        <div class="tips-title">注意事项：</div>
        <ul>
          <li>导入的配置类型必须与当前设计器类型一致</li>
          <li>导入会覆盖当前配置，请先备份</li>
          <li>确保JSON格式正确且包含必要字段（code, type）</li>
        </ul>
      </div>
    </a-modal>

    <!-- 预览弹窗 -->
    <a-modal
      v-model:open="showPreviewModal"
      title="配置预览"
      width="800px"
      :footer="null"
    >
      <div class="preview-stats">
        <a-row :gutter="12">
          <a-col :span="4">
            <a-statistic title="主表字段" :value="configStats.masterFieldCount" />
          </a-col>
          <a-col :span="4">
            <a-statistic title="模块数" :value="configStats.moduleCount" />
          </a-col>
          <a-col :span="4">
            <a-statistic title="从表数" :value="configStats.detailCount" />
          </a-col>
          <a-col :span="4">
            <a-statistic title="从表列" :value="configStats.detailColumnCount" />
          </a-col>
          <a-col :span="4">
            <a-statistic title="联动规则" :value="configStats.linkageRuleCount" />
          </a-col>
          <a-col :span="4">
            <a-statistic title="操作按钮" :value="configStats.buttonCount" />
          </a-col>
        </a-row>
      </div>
      <a-divider style="margin: 12px 0" />
      <div class="preview-actions">
        <a-space>
          <a-button size="small" @click="handleCopy">
            <IconifyIcon icon="lucide:copy" /> 复制JSON
          </a-button>
          <a-button size="small" @click="handleExport('full')">
            <IconifyIcon icon="lucide:download" /> 下载JSON
          </a-button>
        </a-space>
      </div>
      <a-textarea
        :value="formattedJson"
        :rows="20"
        readonly
        style="font-family: 'Monaco', 'Menlo', monospace; font-size: 12px; margin-top: 12px"
      />
    </a-modal>
  </div>
</template>

<style scoped>
.config-import-export {
  display: inline-block;
}

.menu-item-content {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.import-actions {
  margin-bottom: 12px;
}

.import-tips {
  margin-top: 12px;
  padding: 12px;
  background: #fafafa;
  border-radius: 4px;
  font-size: 12px;
}

.tips-title {
  font-weight: 500;
  margin-bottom: 8px;
}

.import-tips ul {
  margin: 0;
  padding-left: 20px;
  color: #666;
}

.import-tips li {
  margin-bottom: 4px;
}
</style>
