<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 联动动作构建器
 * 配置联动规则的执行动作
 */
import { ref, computed, watch } from 'vue'
import { IconifyIcon } from '@vben/icons'
import type { LinkageAction, FieldSchema, FieldOption } from '../../../shared/types/form'

defineOptions({ name: 'CmActionBuilder' })

const props = defineProps<{
  actions: LinkageAction[]
  fields: FieldSchema[]
}>()

const emit = defineEmits<{
  (e: 'update:actions', actions: LinkageAction[]): void
}>()

// 编辑中的动作列表
const editingActions = ref<LinkageAction[]>([...props.actions])

// 同步外部值
watch(() => props.actions, (val) => {
  editingActions.value = [...val]
}, { deep: true })

// 字段选项
const fieldOptions = computed(() =>
  props.fields.map(f => ({ value: f.field, label: f.label }))
)

// 动作类型选项
const actionTypeOptions = [
  { value: 'show', label: '显示字段', icon: 'lucide:eye' },
  { value: 'hide', label: '隐藏字段', icon: 'lucide:eye-off' },
  { value: 'enable', label: '启用字段', icon: 'lucide:unlock' },
  { value: 'disable', label: '禁用字段', icon: 'lucide:lock' },
  { value: 'setValue', label: '设置值', icon: 'lucide:edit-3' },
  { value: 'setOptions', label: '设置选项', icon: 'lucide:list' },
  { value: 'setRequired', label: '设置必填', icon: 'lucide:asterisk' },
  { value: 'validate', label: '触发校验', icon: 'lucide:check-circle' },
  { value: 'api', label: '调用接口', icon: 'lucide:globe' },
]

// 添加动作
function addAction() {
  editingActions.value.push({
    type: 'show',
    target: '',
  })
  emitUpdate()
}

// 删除动作
function removeAction(index: number) {
  editingActions.value.splice(index, 1)
  emitUpdate()
}

// 更新动作
function updateAction(index: number, key: string, value: any) {
  (editingActions.value[index] as any)[key] = value
  emitUpdate()
}

// 触发更新
function emitUpdate() {
  emit('update:actions', [...editingActions.value])
}

// 复制动作
function copyAction(index: number) {
  const action = { ...editingActions.value[index] }
  editingActions.value.splice(index + 1, 0, action)
  emitUpdate()
}

// 移动动作
function moveAction(index: number, direction: 'up' | 'down') {
  const toIndex = direction === 'up' ? index - 1 : index + 1
  if (toIndex < 0 || toIndex >= editingActions.value.length) return

  const [action] = editingActions.value.splice(index, 1)
  editingActions.value.splice(toIndex, 0, action)
  emitUpdate()
}

// 获取动作类型图标
function getActionIcon(type: string): string {
  return actionTypeOptions.find(o => o.value === type)?.icon || 'lucide:zap'
}

// 获取动作类型标签
function getActionLabel(type: string): string {
  return actionTypeOptions.find(o => o.value === type)?.label || type
}

// 获取目标字段的选项
function getTargetFieldOptions(fieldName: string): FieldOption[] {
  const field = props.fields.find(f => f.field === fieldName)
  return field?.options || []
}

// 选项编辑
const optionsText = ref('')

function parseOptions(text: string): FieldOption[] {
  try {
    return JSON.parse(text)
  } catch {
    // 支持简单格式: label:value 每行一个
    return text.split('\n')
      .filter(line => line.trim())
      .map(line => {
        const [label, value] = line.split(':')
        return { label: label.trim(), value: value?.trim() || label.trim() }
      })
  }
}

function formatOptions(options?: FieldOption[]): string {
  if (!options || options.length === 0) return ''
  return options.map(o => `${o.label}:${o.value}`).join('\n')
}
</script>

<template>
  <div class="action-builder">
    <div class="builder-header">
      <span class="builder-title">执行动作 ({{ editingActions.length }})</span>
      <a-button type="primary" size="small" @click="addAction">
        <template #icon><IconifyIcon icon="lucide:plus" /></template>
        添加动作
      </a-button>
    </div>

    <div v-if="editingActions.length === 0" class="empty-tip">
      <IconifyIcon icon="lucide:zap" class="empty-icon" />
      <p>暂无动作，点击上方按钮添加</p>
    </div>

    <div v-else class="action-list">
      <div
        v-for="(action, index) in editingActions"
        :key="index"
        class="action-item"
      >
        <div class="action-header">
          <div class="action-type">
            <IconifyIcon :icon="getActionIcon(action.type)" class="type-icon" />
            <span class="type-label">{{ getActionLabel(action.type) }}</span>
          </div>
          <div class="action-ops">
            <a-button
              type="text"
              size="small"
              :disabled="index === 0"
              @click="moveAction(index, 'up')"
            >
              <IconifyIcon icon="lucide:arrow-up" />
            </a-button>
            <a-button
              type="text"
              size="small"
              :disabled="index === editingActions.length - 1"
              @click="moveAction(index, 'down')"
            >
              <IconifyIcon icon="lucide:arrow-down" />
            </a-button>
            <a-button type="text" size="small" @click="copyAction(index)">
              <IconifyIcon icon="lucide:copy" />
            </a-button>
            <a-button type="text" size="small" danger @click="removeAction(index)">
              <IconifyIcon icon="lucide:trash-2" />
            </a-button>
          </div>
        </div>

        <div class="action-body">
          <a-row :gutter="12">
            <!-- 动作类型 -->
            <a-col :span="8">
              <a-form-item label="动作类型">
                <a-select
                  :value="action.type"
                  :options="actionTypeOptions"
                  @change="(v: any) => updateAction(index, 'type', v)"
                >
                  <template #option="{ value, label, icon }">
                    <IconifyIcon :icon="icon" /> {{ label }}
                  </template>
                </a-select>
              </a-form-item>
            </a-col>

            <!-- 目标字段 -->
            <a-col :span="8">
              <a-form-item label="目标字段">
                <a-select
                  :value="action.target"
                  placeholder="选择目标字段"
                  :options="fieldOptions"
                  @change="(v: any) => updateAction(index, 'target', v)"
                />
              </a-form-item>
            </a-col>

            <!-- 根据动作类型显示不同配置 -->
            <a-col :span="8">
              <!-- 设置值 -->
              <template v-if="action.type === 'setValue'">
                <a-form-item label="设置值">
                  <a-select
                    v-if="getTargetFieldOptions(action.target).length > 0"
                    :value="action.value"
                    placeholder="选择值"
                    :options="getTargetFieldOptions(action.target)"
                    allow-clear
                    @change="(v: any) => updateAction(index, 'value', v)"
                  />
                  <a-input
                    v-else
                    :value="action.value"
                    placeholder="输入值或表达式"
                    @change="(e: any) => updateAction(index, 'value', e.target.value)"
                  />
                </a-form-item>
              </template>

              <!-- 设置必填 -->
              <template v-else-if="action.type === 'setRequired'">
                <a-form-item label="必填状态">
                  <a-radio-group
                    :value="action.value"
                    @change="(e: any) => updateAction(index, 'value', e.target.value)"
                  >
                    <a-radio :value="true">必填</a-radio>
                    <a-radio :value="false">非必填</a-radio>
                  </a-radio-group>
                </a-form-item>
              </template>

              <!-- 调用接口 -->
              <template v-else-if="action.type === 'api'">
                <a-form-item label="接口地址">
                  <a-input
                    :value="action.apiConfig?.url"
                    placeholder="/api/xxx"
                    @change="(e: any) => updateAction(index, 'apiConfig', { ...action.apiConfig, url: e.target.value })"
                  />
                </a-form-item>
              </template>
            </a-col>
          </a-row>

          <!-- 设置选项的额外配置 -->
          <template v-if="action.type === 'setOptions'">
            <a-form-item label="选项列表">
              <a-textarea
                :value="formatOptions(action.options)"
                placeholder="每行一个选项，格式: 显示文本:值&#10;例如:&#10;男:1&#10;女:2"
                :rows="4"
                @change="(e: any) => updateAction(index, 'options', parseOptions(e.target.value))"
              />
            </a-form-item>
          </template>

          <!-- 表达式配置 -->
          <template v-if="['setValue'].includes(action.type)">
            <a-form-item label="表达式(可选)">
              <a-input
                :value="action.expression"
                placeholder="如: formData.price * formData.quantity"
                @change="(e: any) => updateAction(index, 'expression', e.target.value)"
              />
              <template #extra>
                <span class="form-item-tip">使用表达式动态计算值，可访问 formData 对象</span>
              </template>
            </a-form-item>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.action-builder {
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
}

.builder-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #e8e8e8;

  .builder-title {
    font-weight: 500;
  }
}

.empty-tip {
  padding: 40px 20px;
  text-align: center;
  color: #999;

  .empty-icon {
    font-size: 40px;
    margin-bottom: 12px;
    opacity: 0.5;
  }
}

.action-list {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.action-item {
  background: #fafafa;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  overflow: hidden;
}

.action-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #f0f0f0;
  border-bottom: 1px solid #e8e8e8;
}

.action-type {
  display: flex;
  align-items: center;
  gap: 8px;

  .type-icon {
    color: #1890ff;
  }

  .type-label {
    font-weight: 500;
    font-size: 13px;
  }
}

.action-ops {
  display: flex;
  gap: 4px;
}

.action-body {
  padding: 12px;
}

.form-item-tip {
  color: #999;
  font-size: 12px;
}
</style>
