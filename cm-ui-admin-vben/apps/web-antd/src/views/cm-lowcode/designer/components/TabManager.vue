<script lang="ts" setup>
/**
 * 主表/明细表Tab管理组件
 * 支持: 多Tab布局、拖拽排序、属性配置
 */
import { ref } from 'vue'
import { IconifyIcon } from '@vben/icons'
import VueDraggable from 'vuedraggable'

interface TabItem {
  key: string
  title: string
  icon?: string
  closable?: boolean
  disabled?: boolean
  tableName?: string
  apiPath?: string
}

const props = defineProps<{
  tabs: TabItem[]
  activeKey: string
  enableMultiTab: boolean
}>()

const emit = defineEmits<{
  (e: 'update:tabs', tabs: TabItem[]): void
  (e: 'update:activeKey', key: string): void
  (e: 'update:enableMultiTab', enabled: boolean): void
  (e: 'select', key: string): void
  (e: 'add'): void
  (e: 'remove', key: string): void
}>()

const showTabModal = ref(false)
const editingTab = ref<TabItem | null>(null)
const editingIndex = ref(-1)

const iconOptions = [
  { value: '', label: '无图标' },
  { value: 'lucide:file-text', label: '文档' },
  { value: 'lucide:list', label: '列表' },
  { value: 'lucide:table', label: '表格' },
  { value: 'lucide:settings', label: '设置' },
  { value: 'lucide:user', label: '用户' },
  { value: 'lucide:package', label: '产品' },
  { value: 'lucide:shopping-cart', label: '订单' },
  { value: 'lucide:credit-card', label: '支付' },
  { value: 'lucide:truck', label: '物流' },
]

function handleTabClick(key: string) {
  emit('update:activeKey', key)
  emit('select', key)
}

function handleAddTab() {
  emit('add')
}

function handleRemoveTab(key: string) {
  if (props.tabs.length <= 1) return
  emit('remove', key)
}

function editTab(tab: TabItem, index: number) {
  editingTab.value = { ...tab }
  editingIndex.value = index
  showTabModal.value = true
}

function saveTab() {
  if (!editingTab.value) return
  const newTabs = [...props.tabs]
  newTabs[editingIndex.value] = editingTab.value
  emit('update:tabs', newTabs)
  showTabModal.value = false
}

function onDragEnd() {
  emit('update:tabs', [...props.tabs])
}
</script>

<template>
  <div class="tab-manager">
    <!-- 控制栏 -->
    <div class="tab-controls">
      <a-switch
        :checked="enableMultiTab"
        size="small"
        @change="(checked: boolean) => emit('update:enableMultiTab', checked)"
      />
      <span class="control-label">启用多Tab布局</span>
    </div>

    <!-- Tab列表 -->
    <div v-if="enableMultiTab" class="tab-list-wrapper">
      <VueDraggable
        :model-value="tabs"
        :animation="200"
        handle=".drag-handle"
        item-key="key"
        class="tab-list"
        @update:model-value="(val) => emit('update:tabs', val)"
        @end="onDragEnd"
      >
        <template #item="{ element: tab, index }">
          <div
            class="tab-item"
            :class="{ active: activeKey === tab.key }"
            @click="handleTabClick(tab.key)"
          >
            <IconifyIcon icon="lucide:grip-vertical" class="drag-handle" />
            <IconifyIcon v-if="tab.icon" :icon="tab.icon" class="tab-icon" />
            <span class="tab-title">{{ tab.title }}</span>
            <div class="tab-actions">
              <a-button type="text" size="small" @click.stop="editTab(tab, index)">
                <IconifyIcon icon="lucide:edit" />
              </a-button>
              <a-button
                v-if="tabs.length > 1"
                type="text"
                size="small"
                danger
                @click.stop="handleRemoveTab(tab.key)"
              >
                <IconifyIcon icon="lucide:x" />
              </a-button>
            </div>
          </div>
        </template>
      </VueDraggable>

      <a-button type="dashed" class="add-tab-btn" @click="handleAddTab">
        <IconifyIcon icon="lucide:plus" /> 添加Tab
      </a-button>
    </div>

    <!-- Tab编辑弹窗 -->
    <a-modal v-model:open="showTabModal" title="编辑Tab属性" width="450px" @ok="saveTab">
      <a-form v-if="editingTab" layout="vertical" size="small">
        <a-form-item label="Tab标识">
          <a-input v-model:value="editingTab.key" placeholder="唯一标识，如: detail_1" />
        </a-form-item>
        <a-form-item label="Tab标题">
          <a-input v-model:value="editingTab.title" placeholder="显示名称" />
        </a-form-item>
        <a-form-item label="Tab图标">
          <a-select v-model:value="editingTab.icon" :options="iconOptions" placeholder="选择图标" allowClear />
        </a-form-item>
        <a-form-item label="关联表名">
          <a-input v-model:value="editingTab.tableName" placeholder="数据库表名，如: order_detail" />
        </a-form-item>
        <a-form-item label="API路径">
          <a-input v-model:value="editingTab.apiPath" placeholder="接口路径，如: /api/order/detail" />
        </a-form-item>
        <a-form-item>
          <a-checkbox v-model:checked="editingTab.disabled">禁用此Tab</a-checkbox>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<style scoped>
.tab-manager {
  padding: 12px;
}

.tab-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e8e8e8;
}

.control-label {
  font-size: 13px;
  color: #666;
}

.tab-list-wrapper {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tab-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.tab-item {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  background: #fafafa;
  cursor: pointer;
  transition: all 0.2s;
}

.tab-item:hover {
  border-color: #1890ff;
}

.tab-item.active {
  border-color: #1890ff;
  background: #e6f7ff;
}

.drag-handle {
  cursor: move;
  color: #999;
  margin-right: 8px;
}

.tab-icon {
  margin-right: 6px;
  color: #666;
}

.tab-title {
  flex: 1;
  font-size: 13px;
}

.tab-actions {
  display: flex;
  gap: 2px;
  opacity: 0;
  transition: opacity 0.2s;
}

.tab-item:hover .tab-actions {
  opacity: 1;
}

.add-tab-btn {
  margin-top: 4px;
}
</style>
