<script lang="ts" setup>
/**
 * 动态表单页生成器
 * 根据页面配置自动渲染表单页
 * 从 MG-A 系统迁移，适配 Ant Design Vue
 */
import { ref, computed, onMounted, watch, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Spin, Result, Button, Card, Form, FormItem, Input, InputNumber, Select, DatePicker, Switch, Checkbox, Radio, Space, Row, Col, message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import type { FormConfig, FieldConfig } from '../enhanced-config'

defineOptions({ name: 'DynamicFormPage' })

const props = defineProps({
  configCode: {
    type: String,
    default: ''
  },
  config: {
    type: Object as () => FormConfig | null,
    default: null
  },
  id: {
    type: String,
    default: ''
  },
  mockMode: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['save', 'cancel'])
const route = useRoute()
const router = useRouter()

const pageConfigCode = computed(() => {
  return props.configCode || (route.meta?.pageConfig as string) || ''
})

const recordId = computed(() => {
  return props.id || (route.params.id as string) || ''
})

const isEdit = computed(() => !!recordId.value)

const pageConfig = ref<FormConfig | null>(null)
const configLoaded = ref(false)
const error = ref<string | null>(null)
const loading = ref(false)
const saving = ref(false)

// 表单数据
const formData = reactive<Record<string, any>>({})
const formRef = ref()

// 表单布局
const formLayout = computed(() => ({
  labelCol: { span: pageConfig.value?.layout?.labelWidth ? undefined : 6 },
  wrapperCol: { span: pageConfig.value?.layout?.labelWidth ? undefined : 18 },
  labelWidth: pageConfig.value?.layout?.labelWidth
}))

// 加载配置
async function loadPageConfig() {
  if (props.config) {
    pageConfig.value = props.config
    configLoaded.value = true
    initFormData()
    if (isEdit.value) loadFormData()
    return
  }

  if (!pageConfigCode.value) {
    console.warn('未指定页面配置编码')
    configLoaded.value = true
    return
  }

  try {
    console.log('加载页面配置:', pageConfigCode.value)
    // TODO: 从后端API加载配置
    configLoaded.value = true
  } catch (err: any) {
    console.error('加载页面配置失败:', err)
    error.value = err.message || '加载失败'
    configLoaded.value = true
  }
}

// 初始化表单数据
function initFormData() {
  if (!pageConfig.value?.fields) return
  pageConfig.value.fields.forEach(field => {
    formData[field.field] = field.defaultValue ?? undefined
  })
}

// 加载表单数据
async function loadFormData() {
  if (props.mockMode) {
    generateMockData()
    return
  }

  if (!recordId.value) return

  loading.value = true
  try {
    // TODO: 从后端API加载数据
    // const res = await request.get('/api/data/' + recordId.value)
    // Object.assign(formData, res.data)
  } catch (err: any) {
    message.error('加载数据失败: ' + err.message)
  } finally {
    loading.value = false
  }
}

// 生成模拟数据
function generateMockData() {
  if (!pageConfig.value?.fields) return
  pageConfig.value.fields.forEach(field => {
    switch (field.component) {
      case 'a-input':
      case 'a-textarea':
        formData[field.field] = `示例${field.label}`
        break
      case 'a-input-number':
        formData[field.field] = 100
        break
      case 'a-switch':
      case 'a-checkbox':
        formData[field.field] = true
        break
      default:
        formData[field.field] = field.defaultValue || ''
    }
  })
}

// 保存
async function handleSave() {
  try {
    await formRef.value?.validate()
  } catch (e) {
    message.warning('请检查表单填写是否正确')
    return
  }

  saving.value = true
  try {
    // TODO: 调用后端API保存
    // await request.post('/api/data/save', formData)
    emit('save', { ...formData })
    message.success('保存成功')
    if (!props.mockMode) {
      router.back()
    }
  } catch (err: any) {
    message.error('保存失败: ' + err.message)
  } finally {
    saving.value = false
  }
}

// 取消
function handleCancel() {
  emit('cancel')
  router.back()
}

// 重置
function handleReset() {
  initFormData()
  if (isEdit.value) loadFormData()
}

function reload() {
  configLoaded.value = false
  error.value = null
  loadPageConfig()
}

watch(() => props.config, (newConfig) => {
  if (newConfig) {
    pageConfig.value = newConfig
    configLoaded.value = true
    initFormData()
    if (isEdit.value) loadFormData()
  }
}, { deep: true })

onMounted(() => {
  loadPageConfig()
})

watch(pageConfigCode, () => {
  configLoaded.value = false
  loadPageConfig()
})
</script>

<template>
  <div class="dynamic-form-page">
    <div v-if="!configLoaded" class="loading-container">
      <Spin size="large" />
      <p>加载配置中...</p>
    </div>

    <div v-else-if="pageConfig" class="page-content">
      <Card :title="isEdit ? '编辑' : '新增'" :loading="loading">
        <template #extra>
          <Space :size="8">
            <Button @click="handleReset">
              <template #icon><IconifyIcon icon="ant-design:reload-outlined" /></template>
              重置
            </Button>
            <Button @click="handleCancel">
              <template #icon><IconifyIcon icon="ant-design:close-outlined" /></template>
              取消
            </Button>
            <Button type="primary" :loading="saving" @click="handleSave">
              <template #icon><IconifyIcon icon="ant-design:save-outlined" /></template>
              保存
            </Button>
          </Space>
        </template>

        <Form
          ref="formRef"
          :model="formData"
          :label-col="formLayout.labelCol"
          :wrapper-col="formLayout.wrapperCol"
        >
          <Row :gutter="16">
            <Col
              v-for="field in pageConfig.fields"
              :key="field.field"
              :span="field.span || 12"
              v-show="!field.hidden"
            >
              <FormItem
                :label="field.label"
                :name="field.field"
                :rules="field.required ? [{ required: true, message: `请输入${field.label}` }] : undefined"
              >
                <!-- 文本输入 -->
                <Input
                  v-if="field.component === 'a-input' || !field.component"
                  v-model:value="formData[field.field]"
                  :placeholder="field.placeholder || `请输入${field.label}`"
                  :disabled="field.disabled || field.readonly"
                  v-bind="field.componentProps"
                />

                <!-- 多行文本 -->
                <Input.TextArea
                  v-else-if="field.component === 'a-textarea'"
                  v-model:value="formData[field.field]"
                  :placeholder="field.placeholder || `请输入${field.label}`"
                  :disabled="field.disabled || field.readonly"
                  :rows="4"
                  v-bind="field.componentProps"
                />

                <!-- 数字输入 -->
                <InputNumber
                  v-else-if="field.component === 'a-input-number'"
                  v-model:value="formData[field.field]"
                  :placeholder="field.placeholder || `请输入${field.label}`"
                  :disabled="field.disabled || field.readonly"
                  style="width: 100%"
                  v-bind="field.componentProps"
                />

                <!-- 下拉选择 -->
                <Select
                  v-else-if="field.component === 'a-select'"
                  v-model:value="formData[field.field]"
                  :placeholder="field.placeholder || `请选择${field.label}`"
                  :disabled="field.disabled || field.readonly"
                  :options="field.options"
                  style="width: 100%"
                  v-bind="field.componentProps"
                />

                <!-- 日期选择 -->
                <DatePicker
                  v-else-if="field.component === 'a-date-picker'"
                  v-model:value="formData[field.field]"
                  :placeholder="field.placeholder || `请选择${field.label}`"
                  :disabled="field.disabled || field.readonly"
                  style="width: 100%"
                  v-bind="field.componentProps"
                />

                <!-- 开关 -->
                <Switch
                  v-else-if="field.component === 'a-switch'"
                  v-model:checked="formData[field.field]"
                  :disabled="field.disabled || field.readonly"
                  v-bind="field.componentProps"
                />

                <!-- 复选框 -->
                <Checkbox
                  v-else-if="field.component === 'a-checkbox'"
                  v-model:checked="formData[field.field]"
                  :disabled="field.disabled || field.readonly"
                  v-bind="field.componentProps"
                />

                <!-- 单选框组 -->
                <Radio.Group
                  v-else-if="field.component === 'a-radio-group'"
                  v-model:value="formData[field.field]"
                  :disabled="field.disabled || field.readonly"
                  :options="field.options"
                  v-bind="field.componentProps"
                />

                <!-- 默认文本输入 -->
                <Input
                  v-else
                  v-model:value="formData[field.field]"
                  :placeholder="field.placeholder || `请输入${field.label}`"
                  :disabled="field.disabled || field.readonly"
                />
              </FormItem>
            </Col>
          </Row>
        </Form>
      </Card>
    </div>

    <div v-else class="error-container">
      <Result
        status="warning"
        title="配置加载失败"
        :sub-title="error || '请检查页面配置是否存在'"
      >
        <template #extra>
          <Button type="primary" @click="reload">重新加载</Button>
        </template>
      </Result>
    </div>
  </div>
</template>

<style scoped>
.dynamic-form-page {
  height: 100%;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 300px;
  color: #999;
}

.loading-container p {
  margin-top: 16px;
}

.error-container {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 300px;
}

.page-content {
  height: 100%;
  padding: 16px;
}
</style>
