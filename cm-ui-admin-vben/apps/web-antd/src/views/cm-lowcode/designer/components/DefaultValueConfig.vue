<script lang="ts" setup>
/**
 * 默认值配置组件
 * 支持三种模式：fixed（固定值）、dynamic（动态值）、expression（表达式）
 */
import { ref, computed, watch } from 'vue'
import { IconifyIcon } from '@vben/icons'
import CodeEditor from './CodeEditor.vue'

const props = defineProps<{
  modelValue?: {
    type: 'fixed' | 'dynamic' | 'expression'
    value: any
  }
  fieldType?: string
  fields?: Array<{ field: string; label: string }>
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: any): void
}>()

// 默认值类型
const valueType = ref<'fixed' | 'dynamic' | 'expression'>(props.modelValue?.type || 'fixed')
const fixedValue = ref(props.modelValue?.type === 'fixed' ? props.modelValue.value : '')
const dynamicSource = ref(props.modelValue?.type === 'dynamic' ? props.modelValue.value : 'currentUser')
const expressionValue = ref(props.modelValue?.type === 'expression' ? props.modelValue.value : '')

// 监听外部 modelValue 变化，同步更新内部状态（切换字段时触发）
watch(() => props.modelValue, (newVal) => {
  valueType.value = newVal?.type || 'fixed'
  fixedValue.value = newVal?.type === 'fixed' ? newVal.value : ''
  dynamicSource.value = newVal?.type === 'dynamic' ? newVal.value : 'currentUser'
  expressionValue.value = newVal?.type === 'expression' ? newVal.value : ''
}, { immediate: false, deep: true })

// 动态值选项
const dynamicOptions = [
  { value: 'currentUser', label: '当前用户ID', icon: 'lucide:user' },
  { value: 'currentUserName', label: '当前用户名', icon: 'lucide:user-circle' },
  { value: 'currentDept', label: '当前部门ID', icon: 'lucide:building' },
  { value: 'currentDeptName', label: '当前部门名', icon: 'lucide:building-2' },
  { value: 'currentDate', label: '当前日期', icon: 'lucide:calendar' },
  { value: 'currentDateTime', label: '当前时间', icon: 'lucide:clock' },
  { value: 'currentTimestamp', label: '时间戳', icon: 'lucide:timer' },
  { value: 'uuid', label: 'UUID', icon: 'lucide:key' },
  { value: 'autoIncrement', label: '自增序号', icon: 'lucide:hash' },
]

// 表达式示例
const expressionExamples = [
  { label: '字段引用', code: '{fieldName}' },
  { label: '字符串拼接', code: '"{prefix}_" + {code}' },
  { label: '条件判断', code: '{status} === 1 ? "启用" : "禁用"' },
  { label: '日期格式化', code: 'dayjs().format("YYYY-MM-DD")' },
  { label: '数学计算', code: '{price} * {quantity}' },
]

// 监听变化并同步
watch([valueType, fixedValue, dynamicSource, expressionValue], () => {
  let value: any
  switch (valueType.value) {
    case 'fixed':
      value = fixedValue.value
      break
    case 'dynamic':
      value = dynamicSource.value
      break
    case 'expression':
      value = expressionValue.value
      break
  }
  emit('update:modelValue', {
    type: valueType.value,
    value
  })
}, { deep: true })

// 插入字段引用
function insertFieldRef(field: string) {
  expressionValue.value += `{${field}}`
}

// 插入示例
function insertExample(code: string) {
  expressionValue.value = code
}

// 可用字段列表
const availableFields = computed(() => props.fields || [])
</script>

<template>
  <div class="default-value-config">
    <a-form-item label="默认值类型">
      <a-radio-group v-model:value="valueType" size="small">
        <a-radio value="fixed">固定值</a-radio>
        <a-radio value="dynamic">动态值</a-radio>
        <a-radio value="expression">表达式</a-radio>
      </a-radio-group>
    </a-form-item>

    <!-- 固定值 -->
    <template v-if="valueType === 'fixed'">
      <a-form-item label="固定值" :label-col="{ span: 6 }">
        <a-input
          v-if="fieldType === 'input' || fieldType === 'textarea' || !fieldType"
          v-model:value="fixedValue"
          placeholder="输入固定默认值"
        />
        <a-input-number
          v-else-if="fieldType === 'number'"
          v-model:value="fixedValue"
          placeholder="输入数字"
          style="width: 100%"
        />
        <a-date-picker
          v-else-if="fieldType === 'date'"
          v-model:value="fixedValue"
          style="width: 100%"
        />
        <a-select
          v-else-if="fieldType === 'select'"
          v-model:value="fixedValue"
          placeholder="选择默认值"
          allow-clear
        />
        <a-switch
          v-else-if="fieldType === 'switch'"
          v-model:checked="fixedValue"
        />
        <a-input
          v-else
          v-model:value="fixedValue"
          placeholder="输入固定默认值"
        />
      </a-form-item>
    </template>

    <!-- 动态值 -->
    <template v-else-if="valueType === 'dynamic'">
      <a-form-item label="动态来源" :label-col="{ span: 6 }">
        <a-select v-model:value="dynamicSource" placeholder="选择动态值来源" size="small">
          <a-select-option v-for="opt in dynamicOptions" :key="opt.value" :value="opt.value">
            <div class="dynamic-option">
              <IconifyIcon :icon="opt.icon" />
              <span>{{ opt.label }}</span>
            </div>
          </a-select-option>
        </a-select>
      </a-form-item>
      <div class="dynamic-hint">
        <span class="hint-icon">💡</span>
        <span class="hint-text">动态值会在表单加载时自动填充</span>
      </div>
    </template>

    <!-- 表达式 -->
    <template v-else-if="valueType === 'expression'">
      <a-form-item label="表达式" :label-col="{ span: 6 }">
        <a-textarea
          v-model:value="expressionValue"
          :rows="3"
          placeholder="输入JavaScript表达式，使用 {fieldName} 引用其他字段"
        />
      </a-form-item>

      <!-- 可用字段 -->
      <div v-if="availableFields.length" class="field-refs">
        <div class="section-label">可用字段：</div>
        <div class="field-tags">
          <a-tag
            v-for="f in availableFields"
            :key="f.field"
            color="blue"
            class="field-tag"
            @click="insertFieldRef(f.field)"
          >
            {{ f.label || f.field }}
          </a-tag>
        </div>
      </div>

      <!-- 示例 -->
      <div class="expression-examples">
        <div class="section-label">表达式示例：</div>
        <div class="example-list">
          <div
            v-for="ex in expressionExamples"
            :key="ex.label"
            class="example-item"
            @click="insertExample(ex.code)"
          >
            <span class="example-label">{{ ex.label }}</span>
            <code class="example-code">{{ ex.code }}</code>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.default-value-config {
  :deep(.ant-form-item) {
    margin-bottom: 12px;
  }

  :deep(.ant-form-item-label) {
    padding-bottom: 4px;
  }

  :deep(.ant-form-item-label > label) {
    font-size: 12px;
    color: #666;
  }

  :deep(.ant-radio-wrapper) {
    font-size: 12px;
  }

  :deep(.ant-select-selection-item) {
    font-size: 12px;
  }
}

.dynamic-option {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dynamic-hint {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 8px;
  padding: 8px 10px;
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: 4px;
  font-size: 12px;
}

.hint-icon {
  flex-shrink: 0;
}

.hint-text {
  color: #52c41a;
  line-height: 1.4;
}

.field-refs,
.expression-examples {
  margin-top: 12px;
  padding: 8px;
  background: #f5f5f5;
  border-radius: 4px;
}

.section-label {
  font-size: 12px;
  color: #666;
  margin-bottom: 8px;
}

.field-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.field-tag {
  cursor: pointer;
}

.field-tag:hover {
  opacity: 0.8;
}

.example-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.example-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 8px;
  background: #fff;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.example-item:hover {
  background: #e6f7ff;
}

.example-label {
  color: #666;
}

.example-code {
  color: #1890ff;
  font-family: monospace;
}
</style>
