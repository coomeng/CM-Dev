<script lang="ts" setup>
/**
 * 智能代码编辑器组件
 * 基于 Monaco Editor，支持代码片段、自动补全、语法高亮
 */
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { IconifyIcon } from '@vben/icons'

const props = withDefaults(defineProps<{
  modelValue: string
  language?: string
  height?: string
  readOnly?: boolean
  minimap?: boolean
  theme?: 'vs' | 'vs-dark'
}>(), {
  language: 'javascript',
  height: '300px',
  readOnly: false,
  minimap: false,
  theme: 'vs'
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const editorRef = ref<HTMLElement | null>(null)
const editor = ref<any>(null)
const showSnippets = ref(false)

// 代码片段库
const snippets = ref([
  { name: 'API请求', category: 'http', code: `fetch('/api/xxx', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify(data)\n}).then(res => res.json())` },
  { name: 'Try-Catch', category: 'control', code: `try {\n  // 代码\n} catch (error) {\n  console.error(error)\n}` },
  { name: 'For循环', category: 'control', code: `for (let i = 0; i < array.length; i++) {\n  const item = array[i]\n  // 处理\n}` },
  { name: 'ForEach', category: 'control', code: `array.forEach((item, index) => {\n  // 处理\n})` },
  { name: 'Map转换', category: 'array', code: `const result = array.map(item => ({\n  ...item,\n  newField: item.field\n}))` },
  { name: 'Filter过滤', category: 'array', code: `const filtered = array.filter(item => item.field === value)` },
  { name: 'Find查找', category: 'array', code: `const found = array.find(item => item.id === id)` },
  { name: 'Reduce聚合', category: 'array', code: `const sum = array.reduce((acc, item) => acc + item.value, 0)` },
  { name: 'Async函数', category: 'async', code: `async function fetchData() {\n  const res = await fetch('/api/xxx')\n  const data = await res.json()\n  return data\n}` },
  { name: 'Promise', category: 'async', code: `new Promise((resolve, reject) => {\n  // 异步操作\n  resolve(result)\n})` },
  { name: 'SQL查询', category: 'sql', code: `SELECT * FROM table_name\nWHERE field = 'value'\nORDER BY id DESC\nLIMIT 10` },
  { name: 'SQL插入', category: 'sql', code: `INSERT INTO table_name (field1, field2)\nVALUES ('value1', 'value2')` },
  { name: 'SQL更新', category: 'sql', code: `UPDATE table_name\nSET field1 = 'value1', field2 = 'value2'\nWHERE id = 1` },
  { name: 'Magic-API变量', category: 'magic', code: `var result = db.select("SELECT * FROM table WHERE id = #{id}")\nreturn result` },
  { name: 'Magic-API分页', category: 'magic', code: `var page = body.page ?: 1\nvar size = body.size ?: 10\nreturn db.page("SELECT * FROM table", page, size)` },
])

const snippetCategories = [
  { key: 'all', label: '全部' },
  { key: 'http', label: 'HTTP' },
  { key: 'control', label: '控制流' },
  { key: 'array', label: '数组' },
  { key: 'async', label: '异步' },
  { key: 'sql', label: 'SQL' },
  { key: 'magic', label: 'Magic-API' },
]

const activeCategory = ref('all')
const filteredSnippets = ref(snippets.value)

watch(activeCategory, (cat) => {
  filteredSnippets.value = cat === 'all'
    ? snippets.value
    : snippets.value.filter(s => s.category === cat)
})

function insertSnippet(code: string) {
  if (editor.value) {
    const selection = editor.value.getSelection()
    editor.value.executeEdits('snippet', [{
      range: selection,
      text: code,
      forceMoveMarkers: true
    }])
    editor.value.focus()
  }
  showSnippets.value = false
}

function formatCode() {
  if (editor.value) {
    editor.value.getAction('editor.action.formatDocument')?.run()
  }
}

function copyCode() {
  navigator.clipboard.writeText(props.modelValue)
}

async function loadMonaco() {
  // 动态加载 Monaco Editor
  const monaco = await import('monaco-editor')

  if (editorRef.value) {
    editor.value = monaco.editor.create(editorRef.value, {
      value: props.modelValue,
      language: props.language,
      theme: props.theme,
      readOnly: props.readOnly,
      minimap: { enabled: props.minimap },
      automaticLayout: true,
      fontSize: 13,
      lineNumbers: 'on',
      scrollBeyondLastLine: false,
      wordWrap: 'on',
      tabSize: 2,
      folding: true,
      renderLineHighlight: 'line',
      suggestOnTriggerCharacters: true,
      quickSuggestions: true,
    })

    // 监听内容变化
    editor.value.onDidChangeModelContent(() => {
      emit('update:modelValue', editor.value.getValue())
    })

    // 注册自定义补全
    registerCompletions(monaco)
  }
}

function registerCompletions(monaco: any) {
  monaco.languages.registerCompletionItemProvider(props.language, {
    provideCompletionItems: () => {
      const Fn = monaco.languages.CompletionItemKind.Function
      const Sn = monaco.languages.CompletionItemKind.Snippet
      const Vr = monaco.languages.CompletionItemKind.Variable
      const Kw = monaco.languages.CompletionItemKind.Keyword
      const rules = monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet

      const suggestions = [
        // Console
        { label: 'console.log', kind: Fn, insertText: 'console.log($1)', insertTextRules: rules },
        { label: 'console.error', kind: Fn, insertText: 'console.error($1)', insertTextRules: rules },
        { label: 'console.warn', kind: Fn, insertText: 'console.warn($1)', insertTextRules: rules },
        { label: 'console.info', kind: Fn, insertText: 'console.info($1)', insertTextRules: rules },

        // Fetch/HTTP
        { label: 'fetch', kind: Fn, insertText: "fetch('$1').then(res => res.json())", insertTextRules: rules },
        { label: 'fetch-post', kind: Sn, insertText: "fetch('$1', {\n\tmethod: 'POST',\n\theaders: { 'Content-Type': 'application/json' },\n\tbody: JSON.stringify($2)\n}).then(res => res.json())", insertTextRules: rules },
        { label: 'axios.get', kind: Fn, insertText: "axios.get('$1').then(res => res.data)", insertTextRules: rules },
        { label: 'axios.post', kind: Fn, insertText: "axios.post('$1', $2).then(res => res.data)", insertTextRules: rules },

        // Async
        { label: 'async/await', kind: Sn, insertText: 'async function $1() {\n\tconst result = await $2\n\treturn result\n}', insertTextRules: rules },
        { label: 'try-catch', kind: Sn, insertText: 'try {\n\t$1\n} catch (error) {\n\tconsole.error(error)\n}', insertTextRules: rules },
        { label: 'promise', kind: Sn, insertText: 'new Promise((resolve, reject) => {\n\t$1\n})', insertTextRules: rules },

        // DB操作 (Magic-API)
        { label: 'db.select', kind: Fn, insertText: 'db.select("SELECT * FROM $1 WHERE $2")', insertTextRules: rules },
        { label: 'db.selectOne', kind: Fn, insertText: 'db.selectOne("SELECT * FROM $1 WHERE id = #{id}")', insertTextRules: rules },
        { label: 'db.selectInt', kind: Fn, insertText: 'db.selectInt("SELECT COUNT(*) FROM $1 WHERE $2")', insertTextRules: rules },
        { label: 'db.insert', kind: Fn, insertText: 'db.insert("INSERT INTO $1 ($2) VALUES (#{$3})")', insertTextRules: rules },
        { label: 'db.update', kind: Fn, insertText: 'db.update("UPDATE $1 SET $2 = #{$3} WHERE id = #{id}")', insertTextRules: rules },
        { label: 'db.delete', kind: Fn, insertText: 'db.update("DELETE FROM $1 WHERE id = #{id}")', insertTextRules: rules },
        { label: 'db.page', kind: Fn, insertText: 'db.page("SELECT * FROM $1", page, size)', insertTextRules: rules },
        { label: 'db.transaction', kind: Fn, insertText: 'db.transaction(() => {\n\t$1\n})', insertTextRules: rules },

        // 数组操作
        { label: 'array.map', kind: Fn, insertText: '$1.map(item => $2)', insertTextRules: rules },
        { label: 'array.filter', kind: Fn, insertText: '$1.filter(item => $2)', insertTextRules: rules },
        { label: 'array.find', kind: Fn, insertText: '$1.find(item => item.$2 === $3)', insertTextRules: rules },
        { label: 'array.reduce', kind: Fn, insertText: '$1.reduce((acc, item) => acc + item.$2, 0)', insertTextRules: rules },
        { label: 'array.forEach', kind: Fn, insertText: '$1.forEach(item => {\n\t$2\n})', insertTextRules: rules },
        { label: 'array.some', kind: Fn, insertText: '$1.some(item => $2)', insertTextRules: rules },
        { label: 'array.every', kind: Fn, insertText: '$1.every(item => $2)', insertTextRules: rules },

        // 对象操作
        { label: 'Object.keys', kind: Fn, insertText: 'Object.keys($1)', insertTextRules: rules },
        { label: 'Object.values', kind: Fn, insertText: 'Object.values($1)', insertTextRules: rules },
        { label: 'Object.entries', kind: Fn, insertText: 'Object.entries($1)', insertTextRules: rules },
        { label: 'Object.assign', kind: Fn, insertText: 'Object.assign({}, $1, $2)', insertTextRules: rules },
        { label: 'spread', kind: Sn, insertText: '{ ...$1, $2 }', insertTextRules: rules },

        // 变量
        { label: 'formData', kind: Vr, insertText: 'formData', insertTextRules: rules },
        { label: 'params', kind: Vr, insertText: 'params', insertTextRules: rules },
        { label: 'body', kind: Vr, insertText: 'body', insertTextRules: rules },
        { label: 'result', kind: Vr, insertText: 'result', insertTextRules: rules },
        { label: 'data', kind: Vr, insertText: 'data', insertTextRules: rules },

        // 方法
        { label: 'message.success', kind: Fn, insertText: "message.success('$1')", insertTextRules: rules },
        { label: 'message.error', kind: Fn, insertText: "message.error('$1')", insertTextRules: rules },
        { label: 'message.warning', kind: Fn, insertText: "message.warning('$1')", insertTextRules: rules },
        { label: 'refreshList', kind: Fn, insertText: 'refreshList()', insertTextRules: rules },
        { label: 'closeModal', kind: Fn, insertText: 'closeModal()', insertTextRules: rules },

        // 日期
        { label: 'dayjs', kind: Fn, insertText: "dayjs($1).format('YYYY-MM-DD')", insertTextRules: rules },
        { label: 'dayjs-now', kind: Fn, insertText: "dayjs().format('YYYY-MM-DD HH:mm:ss')", insertTextRules: rules },
        { label: 'new Date', kind: Fn, insertText: 'new Date().toISOString()', insertTextRules: rules },

        // 条件
        { label: 'if', kind: Kw, insertText: 'if ($1) {\n\t$2\n}', insertTextRules: rules },
        { label: 'if-else', kind: Kw, insertText: 'if ($1) {\n\t$2\n} else {\n\t$3\n}', insertTextRules: rules },
        { label: 'ternary', kind: Sn, insertText: '$1 ? $2 : $3', insertTextRules: rules },

        // 循环
        { label: 'for', kind: Kw, insertText: 'for (let i = 0; i < $1.length; i++) {\n\t$2\n}', insertTextRules: rules },
        { label: 'for-of', kind: Kw, insertText: 'for (const item of $1) {\n\t$2\n}', insertTextRules: rules },
        { label: 'for-in', kind: Kw, insertText: 'for (const key in $1) {\n\t$2\n}', insertTextRules: rules },

        // 返回
        { label: 'return', kind: Kw, insertText: 'return $1', insertTextRules: rules },
        { label: 'return-obj', kind: Sn, insertText: 'return {\n\t$1\n}', insertTextRules: rules },
        { label: 'return-false', kind: Sn, insertText: 'return false', insertTextRules: rules },
      ]
      return { suggestions }
    }
  })
}

onMounted(() => {
  loadMonaco()
})

onUnmounted(() => {
  editor.value?.dispose()
})

watch(() => props.modelValue, (newVal) => {
  if (editor.value && newVal !== editor.value.getValue()) {
    editor.value.setValue(newVal)
  }
})

watch(() => props.theme, (newTheme) => {
  if (editor.value) {
    // Monaco Editor 需要使用全局方式切换主题
    import('monaco-editor').then(monaco => {
      monaco.editor.setTheme(newTheme)
    })
  }
})
</script>

<template>
  <div class="code-editor-wrapper">
    <!-- 工具栏 -->
    <div class="editor-toolbar">
      <a-space>
        <a-button size="small" @click="showSnippets = !showSnippets">
          <IconifyIcon icon="lucide:code-2" /> 代码片段
        </a-button>
        <a-button size="small" @click="formatCode">
          <IconifyIcon icon="lucide:align-left" /> 格式化
        </a-button>
        <a-button size="small" @click="copyCode">
          <IconifyIcon icon="lucide:copy" /> 复制
        </a-button>
      </a-space>
      <a-tag>{{ language }}</a-tag>
    </div>

    <!-- 代码片段面板 -->
    <div v-if="showSnippets" class="snippets-panel">
      <div class="snippets-header">
        <a-radio-group v-model:value="activeCategory" size="small" button-style="solid">
          <a-radio-button v-for="cat in snippetCategories" :key="cat.key" :value="cat.key">
            {{ cat.label }}
          </a-radio-button>
        </a-radio-group>
      </div>
      <div class="snippets-list">
        <div
          v-for="snippet in filteredSnippets"
          :key="snippet.name"
          class="snippet-item"
          @click="insertSnippet(snippet.code)"
        >
          <div class="snippet-name">{{ snippet.name }}</div>
          <pre class="snippet-preview">{{ snippet.code.slice(0, 80) }}{{ snippet.code.length > 80 ? '...' : '' }}</pre>
        </div>
      </div>
    </div>

    <!-- 编辑器 -->
    <div ref="editorRef" class="editor-container" :style="{ height }" />
  </div>
</template>

<style scoped>
.code-editor-wrapper {
  border: 1px solid #e8e8e8;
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

.snippets-panel {
  background: #fff;
  border-bottom: 1px solid #e8e8e8;
  max-height: 250px;
  overflow: hidden;
}

.snippets-header {
  padding: 8px 12px;
  border-bottom: 1px solid #f0f0f0;
}

.snippets-list {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding: 8px 12px;
  max-height: 200px;
  overflow-y: auto;
}

.snippet-item {
  padding: 8px;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.snippet-item:hover {
  border-color: #1890ff;
  background: #e6f7ff;
}

.snippet-name {
  font-weight: 500;
  font-size: 12px;
  margin-bottom: 4px;
}

.snippet-preview {
  margin: 0;
  font-size: 10px;
  color: #666;
  white-space: pre-wrap;
  overflow: hidden;
  max-height: 40px;
}

.editor-container {
  width: 100%;
}
</style>
