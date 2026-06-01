<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 数据源选择器
 * 配置字段的数据来源
 */
import { ref, reactive, computed, watch } from 'vue'
import { IconifyIcon } from '@vben/icons'

defineOptions({ name: 'CmDataSourcePicker' })

interface DataSourceConfig {
  type: 'static' | 'dict' | 'api' | 'sql'
  config: any
}

const props = withDefaults(defineProps<{
  value?: DataSourceConfig
  disabled?: boolean
}>(), {
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:value', value: DataSourceConfig): void
  (e: 'change', value: DataSourceConfig): void
}>()

// 数据源类型
const sourceTypes = [
  { value: 'static', label: '静态数据', icon: 'lucide:list' },
  { value: 'dict', label: '数据字典', icon: 'lucide:book' },
  { value: 'api', label: 'API接口', icon: 'lucide:globe' },
  { value: 'sql', label: 'SQL查询', icon: 'lucide:database' },
]

// 内部配置
const internalConfig = reactive<DataSourceConfig>({
  type: props.value?.type || 'static',
  config: props.value?.config || {},
})

// 静态数据
const staticOptions = ref<Array<{ label: string; value: any }>>([])

// 初始化
watch(() => props.value, (val) => {
  if (val) {
    internalConfig.type = val.type
    internalConfig.config = val.config || {}
    if (val.type === 'static' && val.config?.options) {
      staticOptions.value = val.config.options
    }
  }
}, { immediate: true })

// 切换类型
function handleTypeChange(type: string) {
  internalConfig.type = type as DataSourceConfig['type']
  internalConfig.config = {}
  emitChange()
}

// 添加静态选项
function addStaticOption() {
  staticOptions.value.push({ label: '', value: '' })
}

// 删除静态选项
function removeStaticOption(index: number) {
  staticOptions.value.splice(index, 1)
  internalConfig.config.options = [...staticOptions.value]
  emitChange()
}

// 更新静态选项
function updateStaticOptions() {
  internalConfig.config.options = [...staticOptions.value]
  emitChange()
}

// 触发变更
function emitChange() {
  const value = { ...internalConfig }
  emit('update:value', value)
  emit('change', value)
}

// 字典列表(模拟)
const dictTypes = ref([
  { dictType: 'sys_user_sex', dictName: '用户性别' },
  { dictType: 'sys_common_status', dictName: '通用状态' },
  { dictType: 'sys_notice_type', dictName: '通知类型' },
])
</script>

<template>
  <div class="datasource-picker">
    <!-- 类型选择 -->
    <div class="type-selector">
      <a-radio-group
        :value="internalConfig.type"
        :disabled="disabled"
        button-style="solid"
        size="small"
        @change="(e: any) => handleTypeChange(e.target.value)"
      >
        <a-radio-button
          v-for="item in sourceTypes"
          :key="item.value"
          :value="item.value"
        >
          <IconifyIcon :icon="item.icon" />
          {{ item.label }}
        </a-radio-button>
      </a-radio-group>
    </div>

    <!-- 静态数据配置 -->
    <div v-if="internalConfig.type === 'static'" class="config-panel">
      <div class="option-list">
        <div
          v-for="(opt, index) in staticOptions"
          :key="index"
          class="option-item"
        >
          <a-input
            v-model:value="opt.label"
            placeholder="显示文本"
            style="width: 45%"
            @change="updateStaticOptions"
          />
          <a-input
            v-model:value="opt.value"
            placeholder="值"
            style="width: 45%"
            @change="updateStaticOptions"
          />
          <a-button type="text" danger size="small" @click="removeStaticOption(index)">
            <IconifyIcon icon="lucide:x" />
          </a-button>
        </div>
      </div>
      <a-button type="dashed" size="small" block @click="addStaticOption">
        <template #icon><IconifyIcon icon="lucide:plus" /></template>
        添加选项
      </a-button>
    </div>

    <!-- 字典配置 -->
    <div v-else-if="internalConfig.type === 'dict'" class="config-panel">
      <a-form-item label="字典类型" :label-col="{ span: 6 }">
        <a-select
          v-model:value="internalConfig.config.dictType"
          placeholder="选择字典类型"
          :disabled="disabled"
          :options="dictTypes.map(d => ({ value: d.dictType, label: d.dictName }))"
          @change="emitChange"
        />
      </a-form-item>
    </div>

    <!-- API配置 -->
    <div v-else-if="internalConfig.type === 'api'" class="config-panel">
      <a-form layout="vertical" size="small">
        <a-form-item label="接口地址">
          <a-input
            v-model:value="internalConfig.config.url"
            placeholder="/api/xxx/list"
            :disabled="disabled"
            @change="emitChange"
          />
        </a-form-item>
        <a-row :gutter="8">
          <a-col :span="12">
            <a-form-item label="Label字段">
              <a-input
                v-model:value="internalConfig.config.labelField"
                placeholder="name"
                :disabled="disabled"
                @change="emitChange"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="Value字段">
              <a-input
                v-model:value="internalConfig.config.valueField"
                placeholder="id"
                :disabled="disabled"
                @change="emitChange"
              />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </div>

    <!-- SQL配置 -->
    <div v-else-if="internalConfig.type === 'sql'" class="config-panel">
      <a-form layout="vertical" size="small">
        <a-form-item label="SQL语句">
          <a-textarea
            v-model:value="internalConfig.config.sql"
            :rows="3"
            placeholder="SELECT id as value, name as label FROM table"
            :disabled="disabled"
            @change="emitChange"
          />
        </a-form-item>
        <a-form-item label="数据源">
          <a-select
            v-model:value="internalConfig.config.datasource"
            placeholder="默认数据源"
            allow-clear
            :disabled="disabled"
            @change="emitChange"
          >
            <a-select-option value="master">主数据源</a-select-option>
            <a-select-option value="slave">从数据源</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </div>
  </div>
</template>

<style scoped>
.datasource-picker {
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  padding: 12px;
  background: #fafafa;
}

.type-selector {
  margin-bottom: 12px;
}

.config-panel {
  padding-top: 8px;
  border-top: 1px dashed #e8e8e8;
}

.option-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 8px;
}

.option-item {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
