<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 属性面板
 * 字段属性配置
 */
import { ref, computed, watch } from 'vue'
import { IconifyIcon } from '@vben/icons'
import type { FieldSchema } from '../../../shared/types/form'

defineOptions({ name: 'CmPropertyPanel' })

const props = defineProps<{
  field?: FieldSchema
}>()

const emit = defineEmits<{
  (e: 'update', field: FieldSchema): void
  (e: 'delete'): void
}>()

// 当前编辑的字段副本
const editingField = ref<FieldSchema | null>(null)

// 同步外部值
watch(() => props.field, (val) => {
  editingField.value = val ? { ...val } : null
}, { immediate: true, deep: true })

// 更新字段属性
function updateField(key: string, value: any) {
  if (!editingField.value) return
  ;(editingField.value as any)[key] = value
  emit('update', { ...editingField.value })
}

// 更新props
function updateProps(key: string, value: any) {
  if (!editingField.value) return
  if (!editingField.value.props) {
    editingField.value.props = {}
  }
  editingField.value.props[key] = value
  emit('update', { ...editingField.value })
}

// 删除字段
function deleteField() {
  emit('delete')
}

// 活动Tab
const activeTab = ref('basic')
</script>

<template>
  <div class="property-panel">
    <div class="panel-header">
      <span class="panel-title">属性配置</span>
    </div>

    <div v-if="!editingField" class="empty-tip">
      <IconifyIcon icon="lucide:mouse-pointer-click" class="empty-icon" />
      <p>请选择一个字段进行配置</p>
    </div>

    <div v-else class="property-content">
      <a-tabs v-model:activeKey="activeTab" size="small">
        <!-- 基础属性 -->
        <a-tab-pane key="basic" tab="基础">
          <a-form layout="vertical" size="small">
            <a-form-item label="字段标识">
              <a-input
                :value="editingField.field"
                placeholder="字段名"
                @change="(e: any) => updateField('field', e.target.value)"
              />
            </a-form-item>
            <a-form-item label="标签名称">
              <a-input
                :value="editingField.label"
                placeholder="显示标签"
                @change="(e: any) => updateField('label', e.target.value)"
              />
            </a-form-item>
            <a-form-item label="占位提示">
              <a-input
                :value="editingField.placeholder"
                placeholder="placeholder"
                @change="(e: any) => updateField('placeholder', e.target.value)"
              />
            </a-form-item>
            <a-form-item label="默认值">
              <a-input
                :value="editingField.defaultValue"
                placeholder="默认值"
                @change="(e: any) => updateField('defaultValue', e.target.value)"
              />
            </a-form-item>
            <a-form-item label="栅格宽度">
              <a-slider
                :value="editingField.span || 24"
                :min="1"
                :max="24"
                @change="(v: number) => updateField('span', v)"
              />
            </a-form-item>
          </a-form>
        </a-tab-pane>

        <!-- 校验规则 -->
        <a-tab-pane key="rules" tab="校验">
          <a-form layout="vertical" size="small">
            <a-form-item>
              <a-checkbox
                :checked="editingField.required"
                @change="(e: any) => updateField('required', e.target.checked)"
              >
                必填
              </a-checkbox>
            </a-form-item>
            <a-form-item>
              <a-checkbox
                :checked="editingField.disabled"
                @change="(e: any) => updateField('disabled', e.target.checked)"
              >
                禁用
              </a-checkbox>
            </a-form-item>
            <a-form-item>
              <a-checkbox
                :checked="editingField.hidden"
                @change="(e: any) => updateField('hidden', e.target.checked)"
              >
                隐藏
              </a-checkbox>
            </a-form-item>
          </a-form>
        </a-tab-pane>

        <!-- 高级属性 -->
        <a-tab-pane key="advanced" tab="高级">
          <a-form layout="vertical" size="small">
            <a-form-item label="提示信息">
              <a-input
                :value="editingField.tooltip"
                placeholder="字段提示"
                @change="(e: any) => updateField('tooltip', e.target.value)"
              />
            </a-form-item>
          </a-form>
        </a-tab-pane>
      </a-tabs>

      <div class="panel-footer">
        <a-button type="primary" danger block @click="deleteField">
          <template #icon><IconifyIcon icon="lucide:trash-2" /></template>
          删除字段
        </a-button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.property-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-left: 1px solid #e8e8e8;
}

.panel-header {
  padding: 12px 16px;
  border-bottom: 1px solid #e8e8e8;

  .panel-title {
    font-weight: 500;
    font-size: 14px;
  }
}

.empty-tip {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #999;

  .empty-icon {
    font-size: 48px;
    margin-bottom: 16px;
    opacity: 0.5;
  }
}

.property-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 12px;
  overflow: hidden;

  :deep(.ant-tabs) {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  :deep(.ant-tabs-content) {
    flex: 1;
    overflow-y: auto;
  }

  :deep(.ant-tabs-tabpane) {
    height: 100%;
    overflow-y: auto;
    padding-right: 4px;
  }
}

.panel-footer {
  padding: 12px;
  border-top: 1px solid #e8e8e8;
}
</style>
