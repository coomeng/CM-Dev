<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 表单渲染器
 * 根据Schema动态渲染表单
 */
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { message, Spin as ASpin, Space as ASpace, Form as AForm, Row as ARow, Col as ACol, Button as AButton } from 'ant-design-vue'
import type { FormInstance, Rule } from 'ant-design-vue/es/form'
import DynamicField from './components/DynamicField.vue'
import type { FormSchema, FormFieldSchema } from '../shared/types/form'
import { usePermission } from '../shared/hooks/usePermission'
import type { PermissionConfig } from '../shared/hooks/usePermission'

defineOptions({ name: 'CmLowcodeFormRenderer' })

const props = withDefaults(defineProps<{
  schema: FormSchema
  modelValue?: Record<string, any>
  readonly?: boolean
  loading?: boolean
  permissionConfig?: PermissionConfig
}>(), {
  modelValue: () => ({}),
  readonly: false,
  loading: false,
  permissionConfig: undefined,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: Record<string, any>): void
  (e: 'submit', value: Record<string, any>): void
  (e: 'reset'): void
  (e: 'fieldChange', field: string, value: any, formData: Record<string, any>): void
}>()

// 表单实例
const formRef = ref<FormInstance>()

// 表单数据
const formData = reactive<Record<string, any>>({})

// 字段显隐状态
const fieldVisibility = reactive<Record<string, boolean>>({})

// 字段禁用状态
const fieldDisabled = reactive<Record<string, boolean>>({})

// 字段必填状态（联动动态设置）
const fieldRequired = reactive<Record<string, boolean | undefined>>({})

// 字段选项（联动动态设置）
const fieldLinkageOptions = reactive<Record<string, any[] | undefined>>({})

// 初始化表单数据
watch(() => props.modelValue, (val) => {
  Object.assign(formData, val)
}, { immediate: true, deep: true })

// 初始化字段状态
onMounted(() => {
  initFieldStates()
})

// 权限检查
const permissionHook = usePermission(props.permissionConfig || (props.schema as any).permissions)
const permResult = permissionHook.checkPermissions()

function initFieldStates() {
  props.schema.fields?.forEach(field => {
    // 权限隐藏优先于Schema配置
    const isPermHidden = permResult.hiddenFields.includes(field.field)
    fieldVisibility[field.field] = !field.hidden && !isPermHidden
    // 权限只读优先于Schema配置
    const isPermReadonly = permResult.readonlyFields.includes(field.field)
    fieldDisabled[field.field] = field.disabled || (field as any).readonly || isPermReadonly || false
  })
}

// 计算表单属性
const formProps = computed(() => ({
  layout: props.schema.layout?.type || 'horizontal',
  labelCol: props.schema.layout?.type === 'horizontal'
    ? { style: { width: `${props.schema.layout?.labelWidth || 120}px` } }
    : undefined,
  wrapperCol: props.schema.layout?.type === 'horizontal'
    ? { style: { flex: 1 } }
    : undefined,
}))

// 计算栅格列数
const columns = computed(() => props.schema.layout?.columns || 2)

// 可见字段列表
const visibleFields = computed(() => {
  return props.schema.fields?.filter(field => fieldVisibility[field.field] !== false) || []
})

// 生成校验规则
function getFieldRules(field: FormFieldSchema): Rule[] {
  const rules: Rule[] = []

  // 联动required优先于静态required
  const isRequired = fieldRequired[field.field] !== undefined
    ? fieldRequired[field.field]
    : field.required
  if (isRequired) {
    rules.push({
      required: true,
      message: `请输入${field.label}`,
      trigger: ['change', 'blur'],
    })
  }

  if (field.rules) {
    field.rules.forEach(rule => {
      if (rule.type === 'pattern' && rule.pattern) {
        rules.push({
          pattern: new RegExp(rule.pattern),
          message: rule.message || '格式不正确',
          trigger: ['change', 'blur'],
        })
      }
      if (rule.type === 'min' && rule.min !== undefined) {
        rules.push({
          min: rule.min,
          message: rule.message || `最小长度为${rule.min}`,
          trigger: ['change', 'blur'],
        })
      }
      if (rule.type === 'max' && rule.max !== undefined) {
        rules.push({
          max: rule.max,
          message: rule.message || `最大长度为${rule.max}`,
          trigger: ['change', 'blur'],
        })
      }
    })
  }

  return rules
}

// 字段值变化处理
function handleFieldChange(field: FormFieldSchema, value: any) {
  formData[field.field] = value
  emit('update:modelValue', { ...formData })
  emit('fieldChange', field.field, value, formData)

  // 执行联动规则
  executeLinkage(field.field, value)
}

// 执行联动规则
function executeLinkage(triggerField: string, value: any) {
  const linkages = props.schema.linkages || []

  linkages
    .filter(rule => rule.trigger === triggerField)
    .forEach(rule => {
      // 条件判断
      if (rule.condition) {
        const conditionMet = evalCondition(rule.condition, formData)
        if (!conditionMet) return
      }

      // 执行动作
      rule.actions?.forEach(action => {
        executeAction(action, formData)
      })
    })
}

// 条件表达式求值
function evalCondition(condition: string, data: Record<string, any>): boolean {
  try {
    const fn = new Function('data', `with(data) { return ${condition} }`)
    return fn(data)
  } catch (e) {
    console.warn('联动条件求值失败:', condition, e)
    return false
  }
}

// 执行联动动作
function executeAction(action: any, data: Record<string, any>) {
  const { type, target, value } = action

  switch (type) {
    case 'show':
      fieldVisibility[target] = true
      break
    case 'hide':
      fieldVisibility[target] = false
      break
    case 'enable':
      fieldDisabled[target] = false
      break
    case 'disable':
      fieldDisabled[target] = true
      break
    case 'setValue':
      if (typeof value === 'string' && value.startsWith('=')) {
        // 表达式求值
        try {
          const expr = value.substring(1)
          const fn = new Function('data', `with(data) { return ${expr} }`)
          formData[target] = fn(data)
        } catch (e) {
          console.warn('联动赋值表达式求值失败:', value, e)
        }
      } else {
        formData[target] = value
      }
      break
    case 'setRequired':
      fieldRequired[target] = !!value
      break
    case 'setOptions':
      if (Array.isArray(value)) {
        fieldLinkageOptions[target] = value
      } else if (typeof value === 'string' && value.startsWith('=')) {
        try {
          const expr = value.substring(1)
          const fn = new Function('data', `with(data) { return ${expr} }`)
          fieldLinkageOptions[target] = fn(data)
        } catch (e) {
          console.warn('联动setOptions表达式求值失败:', value, e)
        }
      }
      break
  }
}

// 提交表单
async function handleSubmit() {
  try {
    await formRef.value?.validate()
    emit('submit', { ...formData })
  } catch (error) {
    message.warning('请检查表单填写是否正确')
  }
}

// 重置表单
function handleReset() {
  formRef.value?.resetFields()
  Object.keys(formData).forEach(key => {
    formData[key] = props.modelValue[key] ?? undefined
  })
  initFieldStates()
  emit('reset')
}

// 手动校验
async function validate() {
  return formRef.value?.validate()
}

// 清除校验
function clearValidate(fields?: string[]) {
  formRef.value?.clearValidate(fields)
}

// 暴露方法
defineExpose({
  validate,
  clearValidate,
  handleSubmit,
  handleReset,
  formData,
})
</script>

<template>
  <a-spin :spinning="loading">
    <a-form
      ref="formRef"
      :model="formData"
      v-bind="formProps"
      class="form-renderer"
    >
      <a-row :gutter="16">
        <a-col
          v-for="field in visibleFields"
          :key="field.field"
          :span="field.span || (24 / columns)"
        >
          <a-form-item
            :label="field.label"
            :name="field.field"
            :rules="getFieldRules(field)"
            :tooltip="field.tooltip"
          >
            <DynamicField
              :schema="fieldLinkageOptions[field.field]
                ? { ...field, options: fieldLinkageOptions[field.field] }
                : field"
              :value="formData[field.field]"
              :disabled="readonly || fieldDisabled[field.field]"
              :form-data="formData"
              @update:value="handleFieldChange(field, $event)"
            />
          </a-form-item>
        </a-col>
      </a-row>

      <slot name="footer">
        <a-form-item v-if="!readonly" :wrapper-col="{ offset: formProps.layout === 'horizontal' ? 4 : 0 }">
          <a-space>
            <a-button type="primary" @click="handleSubmit">提交</a-button>
            <a-button @click="handleReset">重置</a-button>
          </a-space>
        </a-form-item>
      </slot>
    </a-form>
  </a-spin>
</template>

<style scoped lang="scss">
.form-renderer {
  padding: 16px;

  // 统一按钮圆角
  :deep(.ant-btn) {
    border-radius: 2px;
  }

  // 提交按钮 - 灰色
  :deep(.ant-btn-primary) {
    color: #595959;
    border-color: #d9d9d9;
    background: transparent;
    &:hover {
      color: #1890ff;
      border-color: #1890ff;
      background: rgba(24, 144, 255, 0.06);
    }
  }

  // 重置按钮 - 灰色
  :deep(.ant-btn-default) {
    color: #595959;
    border-color: #d9d9d9;
    background: transparent;
    &:hover {
      color: #1890ff;
      border-color: #1890ff;
      background: rgba(24, 144, 255, 0.06);
    }
  }
}
</style>
