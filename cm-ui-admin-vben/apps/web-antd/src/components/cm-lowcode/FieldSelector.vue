<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 字段选择器
 * 从数据源或配置中选择字段
 */
import { ref, computed, watch } from 'vue'
import { IconifyIcon } from '@vben/icons'

defineOptions({ name: 'CmFieldSelector' })

const props = withDefaults(defineProps<{
  value?: string | string[]
  fields?: Array<{ field: string; label: string; type?: string }>
  multiple?: boolean
  placeholder?: string
  allowClear?: boolean
  disabled?: boolean
  showType?: boolean
}>(), {
  multiple: false,
  placeholder: '请选择字段',
  allowClear: true,
  disabled: false,
  showType: false,
})

const emit = defineEmits<{
  (e: 'update:value', value: string | string[] | undefined): void
  (e: 'change', value: string | string[] | undefined): void
}>()

const selectedValue = computed({
  get: () => props.value,
  set: (val) => {
    emit('update:value', val)
    emit('change', val)
  },
})

// 字段类型图标映射
const typeIcons: Record<string, string> = {
  input: 'lucide:type',
  textarea: 'lucide:align-left',
  number: 'lucide:hash',
  select: 'lucide:list',
  radio: 'lucide:circle-dot',
  checkbox: 'lucide:check-square',
  date: 'lucide:calendar',
  datetime: 'lucide:calendar-clock',
  switch: 'lucide:toggle-left',
  upload: 'lucide:upload',
  treeSelect: 'lucide:git-branch',
}

function getTypeIcon(type?: string): string {
  return typeIcons[type || ''] || 'lucide:square'
}

// 选项列表
const options = computed(() => {
  return props.fields?.map(f => ({
    value: f.field,
    label: f.label,
    type: f.type,
  })) || []
})
</script>

<template>
  <a-select
    v-model:value="selectedValue"
    :mode="multiple ? 'multiple' : undefined"
    :placeholder="placeholder"
    :allow-clear="allowClear"
    :disabled="disabled"
    style="width: 100%"
  >
    <a-select-option
      v-for="opt in options"
      :key="opt.value"
      :value="opt.value"
    >
      <div class="field-option">
        <IconifyIcon
          v-if="showType"
          :icon="getTypeIcon(opt.type)"
          class="field-icon"
        />
        <span class="field-label">{{ opt.label }}</span>
        <span class="field-name">({{ opt.value }})</span>
      </div>
    </a-select-option>
  </a-select>
</template>

<style scoped>
.field-option {
  display: flex;
  align-items: center;
  gap: 6px;
}

.field-icon {
  color: #999;
  font-size: 14px;
}

.field-label {
  flex: 1;
}

.field-name {
  color: #999;
  font-size: 12px;
}
</style>
