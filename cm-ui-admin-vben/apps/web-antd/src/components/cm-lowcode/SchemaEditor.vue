<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - Schema编辑器
 * JSON Schema可视化编辑
 */
import { ref, computed, watch } from 'vue'
import { message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'

defineOptions({ name: 'CmSchemaEditor' })

const props = withDefaults(defineProps<{
  value?: string
  height?: string
  readonly?: boolean
  showToolbar?: boolean
}>(), {
  height: '400px',
  readonly: false,
  showToolbar: true,
})

const emit = defineEmits<{
  (e: 'update:value', value: string): void
  (e: 'change', value: string): void
}>()

// 编辑模式
const editMode = ref<'visual' | 'code'>('code')

// 代码内容
const codeContent = ref(props.value || '{}')

// JSON解析后的对象
const parsedSchema = ref<any>(null)

// 解析错误
const parseError = ref('')

// 同步外部值
watch(() => props.value, (val) => {
  if (val !== codeContent.value) {
    codeContent.value = val || '{}'
    tryParseJson()
  }
}, { immediate: true })

// 尝试解析JSON
function tryParseJson() {
  try {
    parsedSchema.value = JSON.parse(codeContent.value)
    parseError.value = ''
  } catch (e: any) {
    parseError.value = e.message
    parsedSchema.value = null
  }
}

// 代码变化
function handleCodeChange(e: Event) {
  const value = (e.target as HTMLTextAreaElement).value
  codeContent.value = value
  tryParseJson()
  if (!parseError.value) {
    emit('update:value', value)
    emit('change', value)
  }
}

// 格式化JSON
function formatJson() {
  try {
    const obj = JSON.parse(codeContent.value)
    codeContent.value = JSON.stringify(obj, null, 2)
    emit('update:value', codeContent.value)
    message.success('格式化成功')
  } catch (e) {
    message.error('JSON格式错误，无法格式化')
  }
}

// 压缩JSON
function compressJson() {
  try {
    const obj = JSON.parse(codeContent.value)
    codeContent.value = JSON.stringify(obj)
    emit('update:value', codeContent.value)
    message.success('压缩成功')
  } catch (e) {
    message.error('JSON格式错误，无法压缩')
  }
}

// 复制到剪贴板
async function copyToClipboard() {
  try {
    await navigator.clipboard.writeText(codeContent.value)
    message.success('已复制到剪贴板')
  } catch (e) {
    message.error('复制失败')
  }
}

// 清空
function clearContent() {
  codeContent.value = '{}'
  tryParseJson()
  emit('update:value', '{}')
}
</script>

<template>
  <div class="schema-editor">
    <!-- 工具栏 -->
    <div v-if="showToolbar" class="editor-toolbar">
      <a-space>
        <a-radio-group v-model:value="editMode" size="small">
          <a-radio-button value="code">
            <IconifyIcon icon="lucide:code" />
            代码
          </a-radio-button>
          <a-radio-button value="visual" disabled>
            <IconifyIcon icon="lucide:layout" />
            可视化
          </a-radio-button>
        </a-radio-group>
      </a-space>
      <a-space>
        <a-button size="small" @click="formatJson">
          <template #icon><IconifyIcon icon="lucide:align-left" /></template>
          格式化
        </a-button>
        <a-button size="small" @click="compressJson">
          <template #icon><IconifyIcon icon="lucide:minimize-2" /></template>
          压缩
        </a-button>
        <a-button size="small" @click="copyToClipboard">
          <template #icon><IconifyIcon icon="lucide:copy" /></template>
          复制
        </a-button>
        <a-button size="small" danger @click="clearContent">
          <template #icon><IconifyIcon icon="lucide:trash-2" /></template>
          清空
        </a-button>
      </a-space>
    </div>

    <!-- 代码编辑区 -->
    <div class="editor-content" :style="{ height }">
      <textarea
        :value="codeContent"
        :readonly="readonly"
        class="code-textarea"
        spellcheck="false"
        @input="handleCodeChange"
      />
    </div>

    <!-- 错误提示 -->
    <div v-if="parseError" class="parse-error">
      <IconifyIcon icon="lucide:alert-circle" />
      JSON解析错误: {{ parseError }}
    </div>

    <!-- 状态栏 -->
    <div class="editor-status">
      <span v-if="parsedSchema">
        <IconifyIcon icon="lucide:check-circle" class="status-ok" />
        有效JSON
      </span>
      <span v-else>
        <IconifyIcon icon="lucide:x-circle" class="status-error" />
        无效JSON
      </span>
      <span class="char-count">{{ codeContent.length }} 字符</span>
    </div>
  </div>
</template>

<style scoped>
.schema-editor {
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  overflow: hidden;
}

.editor-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #fafafa;
  border-bottom: 1px solid #e8e8e8;
}

.editor-content {
  position: relative;
}

.code-textarea {
  width: 100%;
  height: 100%;
  padding: 12px;
  border: none;
  outline: none;
  resize: none;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 13px;
  line-height: 1.5;
  background: #1e1e1e;
  color: #d4d4d4;
}

.code-textarea:read-only {
  background: #2d2d2d;
}

.parse-error {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: #fff2f0;
  color: #ff4d4f;
  font-size: 12px;
}

.editor-status {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 12px;
  background: #fafafa;
  border-top: 1px solid #e8e8e8;
  font-size: 12px;
  color: #666;
}

.status-ok {
  color: #52c41a;
}

.status-error {
  color: #ff4d4f;
}

.char-count {
  color: #999;
}
</style>
