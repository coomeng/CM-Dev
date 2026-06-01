<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 操作按钮面板
 * 配置列表操作按钮
 */
import { ref } from 'vue'
import { IconifyIcon } from '@vben/icons'
import type { ActionButtonSchema } from '../../../shared/types/list'

defineOptions({ name: 'CmActionPanel' })

const props = defineProps<{
  buttons: ActionButtonSchema[]
}>()

const emit = defineEmits<{
  (e: 'update:buttons', buttons: ActionButtonSchema[]): void
  (e: 'add'): void
  (e: 'remove', index: number): void
}>()

// 按钮类型
const buttonTypes = [
  { value: 'create', label: '新增' },
  { value: 'edit', label: '编辑' },
  { value: 'view', label: '查看' },
  { value: 'delete', label: '删除' },
  { value: 'export', label: '导出' },
  { value: 'import', label: '导入' },
  { value: 'custom', label: '自定义' },
]

// 位置选项
const positionOptions = [
  { value: 'toolbar', label: '工具栏' },
  { value: 'row', label: '行操作' },
  { value: 'batch', label: '批量操作' },
]

// 常用图标
const iconOptions = [
  { value: 'lucide:plus', label: '添加' },
  { value: 'lucide:edit', label: '编辑' },
  { value: 'lucide:eye', label: '查看' },
  { value: 'lucide:trash-2', label: '删除' },
  { value: 'lucide:download', label: '下载' },
  { value: 'lucide:upload', label: '上传' },
  { value: 'lucide:refresh-cw', label: '刷新' },
  { value: 'lucide:search', label: '搜索' },
]

// 更新按钮
function updateButton(index: number, key: string, value: any) {
  const newButtons = [...props.buttons]
  ;(newButtons[index] as any)[key] = value
  emit('update:buttons', newButtons)
}

// 移动按钮
function moveButton(fromIndex: number, direction: 'up' | 'down') {
  const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1
  if (toIndex < 0 || toIndex >= props.buttons.length) return

  const newButtons = [...props.buttons]
  const [removed] = newButtons.splice(fromIndex, 1)
  newButtons.splice(toIndex, 0, removed)
  emit('update:buttons', newButtons)
}
</script>

<template>
  <div class="action-panel">
    <div class="panel-header">
      <span class="panel-title">操作按钮</span>
      <a-button type="primary" size="small" @click="emit('add')">
        <template #icon><IconifyIcon icon="lucide:plus" /></template>
        添加按钮
      </a-button>
    </div>

    <div class="panel-content">
      <a-table
        :data-source="buttons"
        :pagination="false"
        size="small"
        :row-key="(r: any) => r.key"
      >
        <a-table-column title="标识" dataIndex="key" width="100">
          <template #default="{ record, index }">
            <a-input
              :value="record.key"
              size="small"
              @change="(e: any) => updateButton(index, 'key', e.target.value)"
            />
          </template>
        </a-table-column>
        <a-table-column title="文本" dataIndex="label" width="80">
          <template #default="{ record, index }">
            <a-input
              :value="record.label"
              size="small"
              @change="(e: any) => updateButton(index, 'label', e.target.value)"
            />
          </template>
        </a-table-column>
        <a-table-column title="类型" dataIndex="type" width="90">
          <template #default="{ record, index }">
            <a-select
              :value="record.type"
              size="small"
              style="width: 100%"
              :options="buttonTypes"
              @change="(v: any) => updateButton(index, 'type', v)"
            />
          </template>
        </a-table-column>
        <a-table-column title="位置" dataIndex="position" width="90">
          <template #default="{ record, index }">
            <a-select
              :value="record.position || 'toolbar'"
              size="small"
              style="width: 100%"
              :options="positionOptions"
              @change="(v: any) => updateButton(index, 'position', v)"
            />
          </template>
        </a-table-column>
        <a-table-column title="图标" dataIndex="icon" width="100">
          <template #default="{ record, index }">
            <a-select
              :value="record.icon"
              size="small"
              style="width: 100%"
              :options="iconOptions"
              allow-clear
              @change="(v: any) => updateButton(index, 'icon', v)"
            >
              <template #option="{ value, label }">
                <IconifyIcon :icon="value" /> {{ label }}
              </template>
            </a-select>
          </template>
        </a-table-column>
        <a-table-column title="确认提示" dataIndex="confirm" width="120">
          <template #default="{ record, index }">
            <a-input
              :value="record.confirm"
              size="small"
              placeholder="删除确认?"
              @change="(e: any) => updateButton(index, 'confirm', e.target.value)"
            />
          </template>
        </a-table-column>
        <a-table-column title="操作" width="100">
          <template #default="{ index }">
            <a-space>
              <a-button
                type="text"
                size="small"
                :disabled="index === 0"
                @click="moveButton(index, 'up')"
              >
                <IconifyIcon icon="lucide:arrow-up" />
              </a-button>
              <a-button
                type="text"
                size="small"
                :disabled="index === buttons.length - 1"
                @click="moveButton(index, 'down')"
              >
                <IconifyIcon icon="lucide:arrow-down" />
              </a-button>
              <a-button
                type="text"
                size="small"
                danger
                @click="emit('remove', index)"
              >
                <IconifyIcon icon="lucide:trash-2" />
              </a-button>
            </a-space>
          </template>
        </a-table-column>
      </a-table>
    </div>
  </div>
</template>

<style scoped>
.action-panel {
  background: #fff;
  border-radius: 6px;
  border: 1px solid #e8e8e8;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #e8e8e8;
}

.panel-title {
  font-weight: 500;
}

.panel-content {
  padding: 12px;
}
</style>
