<script lang="ts" setup>
/**
 * 表单预览弹窗
 */
import { ref, watch } from 'vue'
import { message, Space } from 'ant-design-vue'
import dayjs from 'dayjs'
import { useUserStore } from '@vben/stores'
import type { FormFieldSchema, FormSchema } from '../../../shared/types/form'

defineOptions({ name: 'FormPreviewModal' })

const props = defineProps<{
  open: boolean
  schema: Partial<FormSchema>
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
}>()

// 表单数据
const formData = ref<Record<string, any>>({})

// 表单实例
const formRef = ref()

// 解析默认值配置
function resolveDefaultValue(field: FormFieldSchema): any {
  // 优先使用新的 defaultValueConfig
  const config = field.defaultValueConfig
  if (config) {
    switch (config.type) {
      case 'fixed':
        // 日期类型需要转换为 dayjs 对象
        if (field.type === 'date' && config.value) {
          return dayjs(config.value)
        }
        // 日期范围类型需要转换为 [dayjs, dayjs] 数组
        if (field.type === 'dateRange' && config.value) {
          if (Array.isArray(config.value)) {
            return config.value.map((v: string) => dayjs(v))
          }
          return undefined
        }
        return config.value
      case 'dynamic':
        return resolveDynamicValue(config.value, field.type)
      case 'expression':
        return resolveExpression(config.value, formData.value)
    }
  }
  // 兼容旧的 defaultValue
  if (field.type === 'date' && field.defaultValue) {
    return dayjs(field.defaultValue)
  }
  if (field.type === 'dateRange' && field.defaultValue) {
    if (Array.isArray(field.defaultValue)) {
      return field.defaultValue.map((v: string) => dayjs(v))
    }
    return undefined
  }
  return field.defaultValue
}

// 解析动态值
function resolveDynamicValue(source: string, fieldType?: string): any {
  const isDateField = fieldType === 'date'
  const isDateRangeField = fieldType === 'dateRange'

  const userStore = useUserStore()
  const userInfo = userStore.userInfo
  const dynamicMap: Record<string, () => any> = {
    currentUser: () => String(userInfo?.id ?? '1'),
    currentUserName: () => userInfo?.nickname ?? userInfo?.username ?? 'admin',
    currentDept: () => String(userInfo?.deptId ?? '1'),
    currentDeptName: () => userInfo?.deptName ?? '',
    currentDate: () => {
      if (isDateRangeField) return [dayjs(), dayjs()]
      if (isDateField) return dayjs()
      return dayjs().format('YYYY-MM-DD')
    },
    currentDateTime: () => {
      if (isDateRangeField) return [dayjs(), dayjs()]
      if (isDateField) return dayjs()
      return dayjs().format('YYYY-MM-DD HH:mm:ss')
    },
    currentTimestamp: () => Date.now(),
    uuid: () => crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    autoIncrement: () => Date.now(),
  }
  return dynamicMap[source]?.() ?? ''
}

// 解析表达式
function resolveExpression(expr: string, data: Record<string, any>): any {
  if (!expr) return ''
  try {
    // 替换 {fieldName} 为实际值
    const replaced = expr.replace(/\{(\w+)\}/g, (_, field) => {
      return JSON.stringify(data[field] ?? '')
    })
    // eslint-disable-next-line no-new-func
    return new Function('dayjs', `return ${replaced}`)(dayjs)
  } catch {
    return ''
  }
}

// 监听schema变化，重置表单数据
watch(() => props.schema, () => {
  formData.value = {}
  // 设置默认值
  props.schema.fields?.forEach(field => {
    const defaultVal = resolveDefaultValue(field)
    if (defaultVal !== undefined && defaultVal !== '') {
      formData.value[field.field] = defaultVal
    }
  })
}, { immediate: true, deep: true })

// 关闭弹窗
function handleClose() {
  emit('update:open', false)
}

// 提交表单
async function handleSubmit() {
  try {
    await formRef.value?.validate()
    message.success('表单验证通过！')
    console.log('表单数据:', formData.value)
  } catch (error) {
    message.error('表单验证失败，请检查必填项')
  }
}

// 重置表单
function handleReset() {
  formRef.value?.resetFields()
  formData.value = {}
  props.schema.fields?.forEach(field => {
    const defaultVal = resolveDefaultValue(field)
    if (defaultVal !== undefined && defaultVal !== '') {
      formData.value[field.field] = defaultVal
    }
  })
}

// 获取字段校验规则
function getFieldRules(field: FormFieldSchema) {
  const rules: any[] = []
  if (field.required) {
    rules.push({ required: true, message: `请输入${field.label}` })
  }
  return rules
}

// 获取栅格span
function getColSpan(field: FormFieldSchema) {
  return field.span || 12
}
</script>

<template>
  <a-modal
    :open="open"
    title="表单预览"
    width="800px"
    :footer="null"
    @cancel="handleClose"
  >
    <div class="preview-container">
      <div class="preview-header">
        <span class="preview-title">{{ schema.name || '未命名表单' }}</span>
        <a-tag color="blue">预览模式</a-tag>
      </div>

      <a-form
        ref="formRef"
        :model="formData"
        :label-col="{ style: { width: `${schema.layout?.labelWidth || 120}px` } }"
        :layout="schema.layout?.type || 'horizontal'"
      >
        <a-row :gutter="16">
          <template v-for="field in schema.fields" :key="field.field">
            <a-col v-if="!field.hidden" :span="getColSpan(field)">
              <a-form-item
                :label="field.label"
                :name="field.field"
                :rules="getFieldRules(field)"
                :tooltip="field.tooltip"
              >
                <!-- 输入框 -->
                <a-input
                  v-if="field.type === 'input'"
                  v-model:value="formData[field.field]"
                  :placeholder="field.placeholder || `请输入${field.label}`"
                  :disabled="field.disabled"
                  :readonly="field.readonly"
                  allow-clear
                />

                <!-- 多行文本 -->
                <a-textarea
                  v-else-if="field.type === 'textarea'"
                  v-model:value="formData[field.field]"
                  :placeholder="field.placeholder || `请输入${field.label}`"
                  :disabled="field.disabled"
                  :readonly="field.readonly"
                  :rows="3"
                  allow-clear
                />

                <!-- 数字输入 -->
                <a-input-number
                  v-else-if="field.type === 'number'"
                  v-model:value="formData[field.field]"
                  :placeholder="field.placeholder || `请输入${field.label}`"
                  :disabled="field.disabled"
                  :readonly="field.readonly"
                  style="width: 100%"
                />

                <!-- 下拉选择 -->
                <a-select
                  v-else-if="field.type === 'select'"
                  v-model:value="formData[field.field]"
                  :placeholder="field.placeholder || `请选择${field.label}`"
                  :disabled="field.disabled"
                  :options="field.dataSource?.staticData || []"
                  allow-clear
                  style="width: 100%"
                />

                <!-- 日期 -->
                <a-date-picker
                  v-else-if="field.type === 'date'"
                  v-model:value="formData[field.field]"
                  :placeholder="field.placeholder || `请选择${field.label}`"
                  :disabled="field.disabled"
                  :show-time="field.defaultValueConfig?.value === 'currentDateTime'"
                  :format="field.defaultValueConfig?.value === 'currentDateTime' ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD'"
                  style="width: 100%"
                />

                <!-- 日期范围 -->
                <a-range-picker
                  v-else-if="field.type === 'dateRange'"
                  v-model:value="formData[field.field]"
                  :disabled="field.disabled"
                  style="width: 100%"
                />

                <!-- 开关 -->
                <a-switch
                  v-else-if="field.type === 'switch'"
                  v-model:checked="formData[field.field]"
                  :disabled="field.disabled"
                />

                <!-- 单选 -->
                <a-radio-group
                  v-else-if="field.type === 'radio'"
                  v-model:value="formData[field.field]"
                  :disabled="field.disabled"
                  :options="field.dataSource?.staticData || [
                    { label: '选项1', value: '1' },
                    { label: '选项2', value: '2' },
                  ]"
                />

                <!-- 多选 -->
                <a-checkbox-group
                  v-else-if="field.type === 'checkbox'"
                  v-model:value="formData[field.field]"
                  :disabled="field.disabled"
                  :options="field.dataSource?.staticData || [
                    { label: '选项1', value: '1' },
                    { label: '选项2', value: '2' },
                  ]"
                />

                <!-- 文件上传 -->
                <a-upload
                  v-else-if="field.type === 'upload'"
                  :disabled="field.disabled"
                >
                  <a-button :disabled="field.disabled">点击上传</a-button>
                </a-upload>

                <!-- 图片上传 -->
                <a-upload
                  v-else-if="field.type === 'uploadImage'"
                  list-type="picture-card"
                  :disabled="field.disabled"
                >
                  <div>
                    <span>+</span>
                    <div>上传图片</div>
                  </div>
                </a-upload>

                <!-- 富文本 -->
                <a-textarea
                  v-else-if="field.type === 'editor'"
                  v-model:value="formData[field.field]"
                  :placeholder="field.placeholder || `请输入${field.label}`"
                  :disabled="field.disabled"
                  :rows="5"
                />

                <!-- 其他类型 -->
                <a-input
                  v-else
                  v-model:value="formData[field.field]"
                  :placeholder="field.placeholder || `请输入${field.label}`"
                  :disabled="field.disabled"
                  allow-clear
                />
              </a-form-item>
            </a-col>
          </template>
        </a-row>
      </a-form>

      <div class="preview-footer">
        <Space>
          <a-button @click="handleReset">重置</a-button>
          <a-button type="primary" @click="handleSubmit">提交</a-button>
        </Space>
      </div>

      <div class="preview-data">
        <a-collapse>
          <a-collapse-panel key="data" header="表单数据 (调试)">
            <pre>{{ JSON.stringify(formData, null, 2) }}</pre>
          </a-collapse-panel>
        </a-collapse>
      </div>
    </div>
  </a-modal>
</template>

<style scoped lang="scss">
.preview-container {
  padding: 16px 0;
}

.preview-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f0f0;
}

.preview-title {
  font-size: 16px;
  font-weight: 500;
}

.preview-footer {
  display: flex;
  justify-content: center;
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
}

.preview-data {
  margin-top: 24px;

  pre {
    margin: 0;
    padding: 12px;
    background: #f5f5f5;
    border-radius: 4px;
    font-size: 12px;
    overflow: auto;
    max-height: 200px;
  }
}
</style>
