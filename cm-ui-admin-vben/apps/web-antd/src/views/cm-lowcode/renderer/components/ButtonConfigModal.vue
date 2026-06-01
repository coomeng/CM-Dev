<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 按钮配置弹窗
 * 管理员可配置按钮的显示、启用、排序等
 */
import { ref, watch, computed } from 'vue'
import { message } from 'ant-design-vue'
import VueDraggable from 'vuedraggable'
import { IconifyIcon } from '@vben/icons'

defineOptions({ name: 'ButtonConfigModal' })

const props = defineProps<{
  open: boolean
  configCode?: string
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'save', buttons: ButtonConfig[]): void
}>()

interface ButtonConfig {
  key: string
  label: string
  icon: string
  visible: boolean
  enabled: boolean
  newTab: boolean
  order: number
}

// 默认按钮配置
const defaultButtons: ButtonConfig[] = [
  { key: 'submit', label: '提交', icon: 'PaperPlaneOutlined', visible: true, enabled: true, newTab: false, order: 1 },
  { key: 'approval', label: '审批情况', icon: 'AuditOutlined', visible: true, enabled: true, newTab: false, order: 2 },
  { key: 'rollback', label: '申请撤销', icon: 'RollbackOutlined', visible: true, enabled: true, newTab: false, order: 3 },
  { key: 'delete', label: '删除', icon: 'TrashOutline', visible: true, enabled: true, newTab: false, order: 4 },
  { key: 'save', label: '保存', icon: 'SaveOutlined', visible: true, enabled: true, newTab: false, order: 5 },
  { key: 'back', label: '返回', icon: 'RollbackOutlined', visible: true, enabled: true, newTab: false, order: 6 },
]

const buttons = ref<ButtonConfig[]>([])
const loading = ref(false)

// 存储键
const storageKey = computed(() => `cm-button-config-${props.configCode || 'default'}`)

// 监听弹窗打开，加载配置
watch(() => props.open, (open) => {
  if (open) {
    loadConfig()
  }
})

// 加载配置
function loadConfig() {
  const saved = localStorage.getItem(storageKey.value)
  if (saved) {
    try {
      buttons.value = JSON.parse(saved)
    } catch {
      buttons.value = JSON.parse(JSON.stringify(defaultButtons))
    }
  } else {
    buttons.value = JSON.parse(JSON.stringify(defaultButtons))
  }
}

// 保存配置
function handleSave() {
  loading.value = true
  try {
    // 更新排序
    buttons.value.forEach((btn, idx) => {
      btn.order = idx + 1
    })
    localStorage.setItem(storageKey.value, JSON.stringify(buttons.value))
    emit('save', buttons.value)
    emit('update:open', false)
    message.success('按钮配置保存成功')
  } finally {
    loading.value = false
  }
}

// 重置为默认
function resetToDefault() {
  buttons.value = JSON.parse(JSON.stringify(defaultButtons))
  message.info('已重置为默认配置')
}

// 关闭弹窗
function handleClose() {
  emit('update:open', false)
}
</script>

<template>
  <a-modal
    :open="open"
    title="按钮配置"
    :width="600"
    @cancel="handleClose"
  >
    <div class="button-config-tip">
      <a-alert type="info" show-icon>
        <template #message>
          配置按钮的显示、启用状态。配置保存后对所有用户生效。
        </template>
      </a-alert>
    </div>

    <div class="button-config-table">
      <div class="table-header">
        <span class="col-order">排序</span>
        <span class="col-name">按钮</span>
        <span class="col-icon">图标</span>
        <span class="col-visible">显示</span>
        <span class="col-enabled">启用</span>
        <span class="col-newtab">新标签页</span>
      </div>

      <VueDraggable
        v-model="buttons"
        :animation="200"
        handle=".drag-handle"
        item-key="key"
        class="table-body"
      >
        <template #item="{ element, index }">
          <div class="table-row">
            <span class="col-order">
              <span class="drag-handle"><IconifyIcon icon="lucide:grip-vertical" /></span>
              <a-input-number v-model:value="element.order" size="small" :min="1" :max="10" style="width: 50px" />
            </span>
            <span class="col-name">{{ element.label }}</span>
            <span class="col-icon">{{ element.icon }}</span>
            <span class="col-visible">
              <a-switch v-model:checked="element.visible" size="small" />
            </span>
            <span class="col-enabled">
              <a-switch v-model:checked="element.enabled" size="small" />
            </span>
            <span class="col-newtab">-</span>
          </div>
        </template>
      </VueDraggable>
    </div>

    <template #footer>
      <a-button @click="resetToDefault">重置默认</a-button>
      <a-button @click="handleClose">取消</a-button>
      <a-button type="primary" :loading="loading" @click="handleSave">保存</a-button>
    </template>
  </a-modal>
</template>

<style scoped lang="scss">
.button-config-tip {
  margin-bottom: 16px;
}

.button-config-table {
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  overflow: hidden;
}

.table-header {
  display: flex;
  background: #fafafa;
  padding: 12px 16px;
  font-weight: 500;
  border-bottom: 1px solid #e8e8e8;
}

.table-body {
  max-height: 300px;
  overflow-y: auto;
}

.table-row {
  display: flex;
  padding: 12px 16px;
  border-bottom: 1px solid #f0f0f0;
  align-items: center;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: #f5f5f5;
  }
}

.col-order {
  width: 80px;
  display: flex;
  align-items: center;
  gap: 8px;

  .drag-handle {
    cursor: grab;
    color: #999;
    &:hover {
      color: #1890ff;
    }
  }
}

.col-name {
  width: 100px;
}

.col-icon {
  width: 120px;
  color: #666;
  font-size: 12px;
}

.col-visible,
.col-enabled,
.col-newtab {
  width: 80px;
  text-align: center;
}
</style>
