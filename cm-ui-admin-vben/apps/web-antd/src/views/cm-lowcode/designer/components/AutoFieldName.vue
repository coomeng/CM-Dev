<script lang="ts" setup>
/**
 * 自动字段名生成组件
 * 输入中文标签，自动生成字段名
 */
import { ref, watch } from 'vue'
import { IconifyIcon } from '@vben/icons'
import { smartFieldName, toPinyin, toUnderscoreName } from '../utils/pinyin'

const props = defineProps<{
  label: string
  field: string
}>()

const emit = defineEmits<{
  (e: 'update:field', field: string): void
}>()

const autoMode = ref(true)
const nameStyle = ref<'camel' | 'underscore'>('camel')

// 监听标签变化，自动生成字段名
watch(() => props.label, (newLabel) => {
  if (autoMode.value && newLabel) {
    generateFieldName(newLabel)
  }
}, { immediate: true })

function generateFieldName(label: string) {
  let fieldName = ''
  if (nameStyle.value === 'camel') {
    fieldName = smartFieldName(label)
  } else {
    fieldName = toUnderscoreName(label)
  }
  emit('update:field', fieldName)
}

function handleManualInput(value: string) {
  autoMode.value = false
  emit('update:field', value)
}

function handleAutoGenerate() {
  autoMode.value = true
  if (props.label) {
    generateFieldName(props.label)
  }
}
</script>

<template>
  <div class="auto-field-name">
    <a-input
      :value="field"
      placeholder="字段名"
      @input="(e) => handleManualInput(e.target.value)"
    >
      <template #addonAfter>
        <a-tooltip :title="autoMode ? '自动生成中' : '点击重新生成'">
          <a-button
            type="text"
            size="small"
            :class="{ 'auto-active': autoMode }"
            @click="handleAutoGenerate"
          >
            <IconifyIcon :icon="autoMode ? 'lucide:wand-2' : 'lucide:refresh-cw'" />
          </a-button>
        </a-tooltip>
      </template>
    </a-input>

    <div class="name-style">
      <a-radio-group v-model:value="nameStyle" size="small" @change="() => autoMode && props.label && generateFieldName(props.label)">
        <a-radio-button value="camel">驼峰 (userName)</a-radio-button>
        <a-radio-button value="underscore">下划线 (user_name)</a-radio-button>
      </a-radio-group>
    </div>
  </div>
</template>

<style scoped>
.auto-field-name {
  width: 100%;
}

.name-style {
  margin-top: 6px;
}

.auto-active {
  color: #1890ff;
}

:deep(.ant-input-group-addon) {
  padding: 0 4px;
}
</style>
