<script lang="ts" setup>
/**
 * 按钮配置增强组件
 * 支持: 选择限制、确认弹窗、显示数量、操作后刷新
 */
import { ref, computed } from 'vue'
import { IconifyIcon } from '@vben/icons'

interface ButtonConfig {
  key: string
  label: string
  icon?: string
  type?: string
  position?: 'toolbar' | 'row'
  actionType?: string
  apiUrl?: string
  // 增强配置
  minSelection?: number
  maxSelection?: number
  showCount?: boolean
  confirm?: {
    enabled: boolean
    title: string
    content: string
    okText?: string
    cancelText?: string
    type?: 'info' | 'warning' | 'error'
  }
  refreshAfterSuccess?: boolean
  successMessage?: string
  errorMessage?: string
  permission?: string
  visible?: {
    condition: string
    value: any
  }
}

const props = defineProps<{
  button: ButtonConfig
}>()

const emit = defineEmits<{
  (e: 'update:button', button: ButtonConfig): void
}>()

const activePanel = ref(['selection', 'confirm', 'behavior'])

// 更新按钮配置
function updateButton(key: string, value: any) {
  emit('update:button', {
    ...props.button,
    [key]: value
  })
}

// 更新确认弹窗配置
function updateConfirm(key: string, value: any) {
  const confirm = props.button.confirm || { enabled: false, title: '', content: '' }
  emit('update:button', {
    ...props.button,
    confirm: { ...confirm, [key]: value }
  })
}

// 预设确认弹窗模板
const confirmTemplates = [
  { label: '删除确认', title: '确认删除', content: '确定要删除选中的数据吗？此操作不可恢复。', type: 'warning' },
  { label: '提交确认', title: '确认提交', content: '确定要提交吗？提交后不可修改。', type: 'info' },
  { label: '审批确认', title: '确认审批', content: '确定要审批通过吗？', type: 'info' },
  { label: '驳回确认', title: '确认驳回', content: '确定要驳回吗？', type: 'warning' },
]

function applyConfirmTemplate(template: any) {
  emit('update:button', {
    ...props.button,
    confirm: {
      enabled: true,
      title: template.title,
      content: template.content,
      type: template.type,
      okText: '确定',
      cancelText: '取消'
    }
  })
}
</script>

<template>
  <div class="button-config-enhanced">
    <a-collapse v-model:activeKey="activePanel" :bordered="false">
      <!-- 选择限制 -->
      <a-collapse-panel key="selection" header="选择限制">
        <a-form layout="vertical" size="small">
          <a-row :gutter="12">
            <a-col :span="12">
              <a-form-item label="最少选择">
                <a-input-number
                  :value="button.minSelection"
                  :min="0"
                  :max="100"
                  placeholder="0为不限制"
                  style="width: 100%"
                  @change="(v) => updateButton('minSelection', v)"
                />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="最多选择">
                <a-input-number
                  :value="button.maxSelection"
                  :min="0"
                  :max="100"
                  placeholder="0为不限制"
                  style="width: 100%"
                  @change="(v) => updateButton('maxSelection', v)"
                />
              </a-form-item>
            </a-col>
          </a-row>
          <a-form-item>
            <a-checkbox
              :checked="button.showCount"
              @change="(e) => updateButton('showCount', e.target.checked)"
            >
              显示选中数量
            </a-checkbox>
            <div class="form-tip">如：删除(3) 表示选中了3条数据</div>
          </a-form-item>
        </a-form>
      </a-collapse-panel>

      <!-- 确认弹窗 -->
      <a-collapse-panel key="confirm" header="确认弹窗">
        <a-form layout="vertical" size="small">
          <a-form-item>
            <a-checkbox
              :checked="button.confirm?.enabled"
              @change="(e) => updateConfirm('enabled', e.target.checked)"
            >
              操作前弹出确认框
            </a-checkbox>
          </a-form-item>

          <template v-if="button.confirm?.enabled">
            <a-form-item label="快速应用模板">
              <a-space wrap>
                <a-tag
                  v-for="tpl in confirmTemplates"
                  :key="tpl.label"
                  color="blue"
                  style="cursor: pointer"
                  @click="applyConfirmTemplate(tpl)"
                >
                  {{ tpl.label }}
                </a-tag>
              </a-space>
            </a-form-item>

            <a-form-item label="弹窗标题">
              <a-input
                :value="button.confirm?.title"
                placeholder="确认操作"
                @change="(e) => updateConfirm('title', e.target.value)"
              />
            </a-form-item>
            <a-form-item label="弹窗内容">
              <a-textarea
                :value="button.confirm?.content"
                :rows="2"
                placeholder="确定要执行此操作吗？"
                @change="(e) => updateConfirm('content', e.target.value)"
              />
            </a-form-item>
            <a-row :gutter="12">
              <a-col :span="12">
                <a-form-item label="确认按钮文字">
                  <a-input
                    :value="button.confirm?.okText"
                    placeholder="确定"
                    @change="(e) => updateConfirm('okText', e.target.value)"
                  />
                </a-form-item>
              </a-col>
              <a-col :span="12">
                <a-form-item label="取消按钮文字">
                  <a-input
                    :value="button.confirm?.cancelText"
                    placeholder="取消"
                    @change="(e) => updateConfirm('cancelText', e.target.value)"
                  />
                </a-form-item>
              </a-col>
            </a-row>
            <a-form-item label="弹窗类型">
              <a-radio-group
                :value="button.confirm?.type || 'info'"
                @change="(e) => updateConfirm('type', e.target.value)"
              >
                <a-radio value="info">信息</a-radio>
                <a-radio value="warning">警告</a-radio>
                <a-radio value="error">危险</a-radio>
              </a-radio-group>
            </a-form-item>
          </template>
        </a-form>
      </a-collapse-panel>

      <!-- 操作行为 -->
      <a-collapse-panel key="behavior" header="操作行为">
        <a-form layout="vertical" size="small">
          <a-form-item>
            <a-checkbox
              :checked="button.refreshAfterSuccess"
              @change="(e) => updateButton('refreshAfterSuccess', e.target.checked)"
            >
              操作成功后刷新列表
            </a-checkbox>
          </a-form-item>
          <a-form-item label="成功提示语">
            <a-input
              :value="button.successMessage"
              placeholder="操作成功"
              @change="(e) => updateButton('successMessage', e.target.value)"
            />
          </a-form-item>
          <a-form-item label="失败提示语">
            <a-input
              :value="button.errorMessage"
              placeholder="操作失败"
              @change="(e) => updateButton('errorMessage', e.target.value)"
            />
          </a-form-item>
          <a-form-item label="权限标识">
            <a-input
              :value="button.permission"
              placeholder="如：system:user:delete"
              @change="(e) => updateButton('permission', e.target.value)"
            />
            <div class="form-tip">用于权限控制，无权限时按钮不显示</div>
          </a-form-item>
        </a-form>
      </a-collapse-panel>
    </a-collapse>
  </div>
</template>

<style scoped>
.button-config-enhanced {
  padding: 8px 0;
}

.form-tip {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

:deep(.ant-collapse-content-box) {
  padding: 12px !important;
}
</style>
