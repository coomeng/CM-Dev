<script lang="ts" setup>
/**
 * CodeEditor 代码编辑器组件
 * 基于 Monaco Editor，支持语法高亮、代码补全、代码片段等
 * 从 MG-A 系统迁移，适配 Ant Design Vue
 */
import { ref, computed, onMounted, watch, onBeforeUnmount, nextTick } from 'vue'
import { Modal, Input, List, ListItem, Tag, Empty, Button, Space, message } from 'ant-design-vue'
import type { CodeSnippet } from './utils/code-snippets'

defineOptions({ name: 'CodeEditor' })

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  language: {
    type: String,
    default: 'javascript'
  },
  height: {
    type: [String, Number],
    default: 400
  },
  showToolbar: {
    type: Boolean,
    default: true
  },
  hookType: {
    type: String,
    default: 'beforeLoad',
    validator: (value: string) => ['beforeLoad', 'afterLoad', 'beforeSave', 'afterSave', 'fieldChange'].includes(value)
  },
  snippets: {
    type: Array as () => CodeSnippet[],
    default: () => []
  },
  readonly: {
    type: Boolean,
    default: false
  },
  theme: {
    type: String,
    default: 'vs-dark',
    validator: (value: string) => ['vs', 'vs-dark', 'hc-black'].includes(value)
  }
})

const emit = defineEmits(['update:modelValue', 'change', 'ready'])

// 响应式数据
const editorContainer = ref<HTMLElement | null>(null)
let editor: any = null
let monaco: any = null

const currentTheme = ref(props.theme)
const showSnippetDialog = ref(false)
const snippetSearch = ref('')
const isFullscreen = ref(false)
const editorReady = ref(false)

// 计算属性
const editorHeight = computed(() => {
  return typeof props.height === 'number' ? `${props.height}px` : props.height
})

const filteredSnippets = computed(() => {
  if (!snippetSearch.value) {
    return props.snippets
  }
  const search = snippetSearch.value.toLowerCase()
  return props.snippets.filter(s =>
    s.label.toLowerCase().includes(search) ||
    s.description?.toLowerCase().includes(search) ||
    s.code.toLowerCase().includes(search)
  )
})

// 动态导入 Monaco Editor
async function loadMonaco() {
  try {
    monaco = await import('monaco-editor')
    return monaco
  } catch (error) {
    console.error('Failed to load Monaco Editor:', error)
    return null
  }
}

// 初始化编辑器
onMounted(async () => {
  await nextTick()

  if (!editorContainer.value) {
    console.error('Editor container not found')
    return
  }

  const monacoModule = await loadMonaco()
  if (!monacoModule) {
    message.error('Monaco Editor 加载失败')
    return
  }

  // 配置 JavaScript 选项
  if (props.language === 'javascript' || props.language === 'typescript') {
    monacoModule.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false
    })

    monacoModule.languages.typescript.javascriptDefaults.setCompilerOptions({
      target: monacoModule.languages.typescript.ScriptTarget.ES2020,
      allowNonTsExtensions: true
    })
  }

  // 创建编辑器实例
  editor = monacoModule.editor.create(editorContainer.value, {
    value: props.modelValue || '',
    language: props.language,
    theme: currentTheme.value,
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    fontSize: 14,
    lineNumbers: 'on',
    roundedSelection: true,
    readOnly: props.readonly,
    cursorStyle: 'line',
    wordWrap: 'on',
    formatOnPaste: true,
    formatOnType: false,
    quickSuggestions: {
      other: true,
      comments: false,
      strings: true
    },
    suggestOnTriggerCharacters: true,
    acceptSuggestionOnEnter: 'on',
    tabCompletion: 'on'
  })

  // 监听内容变化
  editor.onDidChangeModelContent(() => {
    const value = editor.getValue()
    emit('update:modelValue', value)
    emit('change', value)
  })

  editorReady.value = true
  emit('ready', editor)

  // 添加键盘监听
  document.addEventListener('keydown', handleKeyDown)
})

// 格式化 JavaScript 代码
function formatJavaScriptCode(code: string): string {
  code = code.replace(/\s+/g, ' ').trim()

  let result = ''
  let indent = 0
  const indentStr = '  '
  let inString = false
  let stringChar = ''

  for (let i = 0; i < code.length; i++) {
    const char = code[i]
    const prevChar = code[i - 1]
    const nextChar = code[i + 1]

    if ((char === '"' || char === "'" || char === '`') && prevChar !== '\\') {
      if (!inString) {
        inString = true
        stringChar = char
      } else if (char === stringChar) {
        inString = false
      }
    }

    if (inString) {
      result += char
      continue
    }

    if (char === '{') {
      result += ' {\n'
      indent++
      result += indentStr.repeat(indent)
    } else if (char === '}') {
      indent = Math.max(0, indent - 1)
      result = result.trimEnd() + '\n' + indentStr.repeat(indent) + '}'
      if (nextChar && nextChar !== ',' && nextChar !== ')' && nextChar !== ';') {
        result += '\n' + indentStr.repeat(indent)
      }
    } else if (char === ';') {
      result += ';\n'
      if (nextChar && nextChar !== '}') {
        result += indentStr.repeat(indent)
      }
    } else if (char === ' ') {
      if (result.length > 0 && result[result.length - 1] !== ' ' && result[result.length - 1] !== '\n') {
        result += ' '
      }
    } else {
      result += char
    }
  }

  return result.replace(/\n\n+/g, '\n\n').trim()
}

// 格式化代码
async function formatCode() {
  if (!editor) return

  try {
    const action = editor.getAction('editor.action.formatDocument')
    if (action) {
      await action.run()
    } else {
      manualFormatCode()
    }
  } catch (error) {
    manualFormatCode()
  }
}

// 手动格式化
function manualFormatCode() {
  if (!editor) return

  try {
    const code = editor.getValue()
    const formatted = formatJavaScriptCode(code)

    const fullRange = editor.getModel().getFullModelRange()
    editor.executeEdits('format', [{
      range: fullRange,
      text: formatted
    }])

    message.success('代码格式化成功')
  } catch (error: any) {
    message.error('代码格式化失败: ' + error.message)
  }
}

// 打开代码片段对话框
function insertSnippet() {
  if (props.snippets && props.snippets.length > 0) {
    showSnippetDialog.value = true
    snippetSearch.value = ''
  }
}

// 应用代码片段
function applySnippet(snippet: CodeSnippet) {
  if (!editor) return

  const selection = editor.getSelection()
  const id = { major: 1, minor: 1 }
  const op = {
    identifier: id,
    range: selection,
    text: snippet.code,
    forceMoveMarkers: true
  }
  editor.executeEdits('insert-snippet', [op])

  showSnippetDialog.value = false
  editor.focus()

  setTimeout(() => {
    formatCode()
  }, 100)
}

// 切换主题
function toggleTheme() {
  if (!monaco) return
  currentTheme.value = currentTheme.value === 'vs-dark' ? 'vs' : 'vs-dark'
  monaco.editor.setTheme(currentTheme.value)
}

// 切换全屏
function toggleFullscreen() {
  isFullscreen.value = !isFullscreen.value
  setTimeout(() => {
    if (editor) {
      editor.layout()
    }
  }, 100)
}

// ESC 退出全屏
function handleKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isFullscreen.value) {
    toggleFullscreen()
  }
}

// 清空编辑器
function clearEditor() {
  if (editor) {
    editor.setValue('')
    emit('update:modelValue', '')
    emit('change', '')
  }
}

// 监听变化
watch(() => props.modelValue, (newValue) => {
  if (editor && editor.getValue() !== newValue) {
    editor.setValue(newValue || '')
  }
})

watch(() => props.readonly, (newValue) => {
  if (editor) {
    editor.updateOptions({ readOnly: newValue })
  }
})

watch(() => props.theme, (newValue) => {
  currentTheme.value = newValue
  if (monaco) {
    monaco.editor.setTheme(newValue)
  }
})

// 组件卸载
onBeforeUnmount(() => {
  if (editor) {
    editor.dispose()
  }
  document.removeEventListener('keydown', handleKeyDown)
})

// 暴露方法
defineExpose({
  getEditor: () => editor,
  getValue: () => editor?.getValue() || '',
  setValue: (value: string) => editor?.setValue(value || ''),
  format: formatCode,
  insertSnippet,
  toggleTheme,
  toggleFullscreen,
  clear: clearEditor,
  focus: () => editor?.focus()
})
</script>

<template>
  <div class="code-editor-container" :class="{ fullscreen: isFullscreen }">
    <!-- 工具栏 -->
    <div v-if="showToolbar" class="editor-toolbar">
      <Space :size="8">
        <slot name="toolbar">
          <Button size="small" @click="formatCode">格式化</Button>
          <Button size="small" :disabled="!snippets || snippets.length === 0" @click="insertSnippet">
            代码片段
          </Button>
          <Button size="small" @click="toggleTheme">
            {{ currentTheme === 'vs-dark' ? '亮色' : '暗色' }}
          </Button>
          <Button size="small" @click="toggleFullscreen">
            {{ isFullscreen ? '退出全屏' : '全屏' }}
          </Button>
        </slot>
      </Space>
    </div>

    <!-- 编辑器容器 -->
    <div
      ref="editorContainer"
      class="monaco-editor-wrapper"
      :style="{ height: editorHeight }"
    />

    <!-- 代码片段选择对话框 -->
    <Modal
      v-model:open="showSnippetDialog"
      title="选择代码片段"
      width="800px"
      :footer="null"
    >
      <Input
        v-model:value="snippetSearch"
        placeholder="搜索代码片段..."
        allow-clear
        style="margin-bottom: 16px"
      />

      <List :data-source="filteredSnippets" item-layout="vertical">
        <template #renderItem="{ item }">
          <ListItem style="cursor: pointer" @click="applySnippet(item)">
            <List.Item.Meta :title="item.label" :description="item.description">
              <template #avatar>
                <Tag color="blue">{{ item.id }}</Tag>
              </template>
            </List.Item.Meta>
            <pre style="background: #f5f5f5; padding: 8px; border-radius: 4px; font-size: 12px; margin-top: 8px; overflow: auto; max-height: 150px">{{ item.code }}</pre>
          </ListItem>
        </template>
      </List>

      <Empty v-if="filteredSnippets.length === 0" description="没有找到匹配的代码片段" />
    </Modal>
  </div>
</template>

<style scoped>
.code-editor-container {
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  position: relative;
  transition: all 0.3s ease;
}

.code-editor-container.fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100vw !important;
  height: 100vh !important;
  z-index: 9999;
  border-radius: 0;
  margin: 0;
}

.code-editor-container.fullscreen .monaco-editor-wrapper {
  height: calc(100vh - 48px) !important;
  overflow: hidden;
  background: #1e1e1e;
}

.code-editor-container.fullscreen .editor-toolbar {
  background: #252526;
  border-bottom-color: #3e3e42;
}

.editor-toolbar {
  padding: 8px 12px;
  background: #fafafa;
  border-bottom: 1px solid #d9d9d9;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.monaco-editor-wrapper {
  width: 100%;
}

:deep(.monaco-editor.vs-dark) {
  background: #1e1e1e;
}

:deep(.monaco-editor.vs) {
  background: #ffffff;
}

:deep(.monaco-editor .view-lines) {
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
}
</style>
