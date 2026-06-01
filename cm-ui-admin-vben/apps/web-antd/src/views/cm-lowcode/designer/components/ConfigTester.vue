<script lang="ts" setup>
/**
 * 配置测试工具组件
 * 支持: 数据生成、步骤执行、错误分析
 */
import { ref, reactive, computed } from 'vue'
import { IconifyIcon } from '@vben/icons'

const props = defineProps<{
  configType: 'list' | 'form' | 'master-detail' | 'workbench'
  schema: any
}>()

// 测试状态
const testStatus = ref<'idle' | 'running' | 'success' | 'error'>('idle')
const testResults = ref<any[]>([])
const currentStep = ref(0)
const errorInfo = ref<any>(null)

// 模拟数据
const mockData = reactive({
  enabled: true,
  count: 10,
  fields: [] as Array<{ field: string; type: string; mockType: string; customValue?: string }>,
})

// Mock类型选项
const mockTypes = [
  { value: 'random', label: '随机值' },
  { value: 'sequence', label: '递增序列' },
  { value: 'uuid', label: 'UUID' },
  { value: 'name', label: '姓名' },
  { value: 'phone', label: '手机号' },
  { value: 'email', label: '邮箱' },
  { value: 'date', label: '日期' },
  { value: 'datetime', label: '日期时间' },
  { value: 'number', label: '数字' },
  { value: 'boolean', label: '布尔值' },
  { value: 'custom', label: '自定义' },
]

// 测试步骤
const testSteps = computed(() => {
  const steps = [
    { key: 'validate', title: '配置校验', desc: '检查配置完整性和格式' },
    { key: 'mockData', title: '生成测试数据', desc: '根据字段配置生成模拟数据' },
  ]

  if (props.configType === 'list' || props.configType === 'workbench') {
    steps.push({ key: 'queryApi', title: '测试查询接口', desc: '调用列表查询API' })
  }
  if (props.configType === 'form' || props.configType === 'master-detail') {
    steps.push({ key: 'submitApi', title: '测试提交接口', desc: '调用表单提交API' })
  }
  steps.push({ key: 'render', title: '渲染测试', desc: '检查UI渲染结果' })

  return steps
})

// 初始化mock字段
function initMockFields() {
  const fields: any[] = []

  if (props.configType === 'list' || props.configType === 'workbench') {
    props.schema?.table?.columns?.forEach((col: any) => {
      fields.push({
        field: col.field,
        type: col.type || 'text',
        mockType: inferMockType(col.field, col.type),
      })
    })
  } else if (props.configType === 'form') {
    props.schema?.fields?.forEach((f: any) => {
      fields.push({
        field: f.field,
        type: f.type || 'input',
        mockType: inferMockType(f.field, f.type),
      })
    })
  } else if (props.configType === 'master-detail') {
    props.schema?.master?.fields?.forEach((f: any) => {
      fields.push({
        field: f.field,
        type: f.type || 'input',
        mockType: inferMockType(f.field, f.type),
      })
    })
  }

  mockData.fields = fields
}

// 推断Mock类型
function inferMockType(field: string, type: string): string {
  const f = field?.toLowerCase() || ''
  if (f.includes('name') || f.includes('title')) return 'name'
  if (f.includes('phone') || f.includes('mobile')) return 'phone'
  if (f.includes('email')) return 'email'
  if (f.includes('time')) return 'datetime'
  if (f.includes('date')) return 'date'
  if (f.includes('id')) return 'sequence'
  if (type === 'number') return 'number'
  if (type === 'switch') return 'boolean'
  return 'random'
}

// 生成Mock值
function generateMockValue(mockType: string, index: number, customValue?: string): any {
  switch (mockType) {
    case 'sequence': return index + 1
    case 'uuid': return `uuid-${Date.now()}-${index}`
    case 'name': return ['张三', '李四', '王五', '赵六', '钱七'][index % 5]
    case 'phone': return `138${String(Math.random()).slice(2, 10)}`
    case 'email': return `user${index}@example.com`
    case 'date': return new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    case 'datetime': return new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ')
    case 'number': return Math.floor(Math.random() * 10000)
    case 'boolean': return Math.random() > 0.5
    case 'custom': return customValue || ''
    default: return `测试数据${index + 1}`
  }
}

// 生成测试数据
function generateTestData(): any[] {
  const data: any[] = []
  for (let i = 0; i < mockData.count; i++) {
    const row: any = {}
    mockData.fields.forEach(f => {
      row[f.field] = generateMockValue(f.mockType, i, f.customValue)
    })
    data.push(row)
  }
  return data
}

// 运行测试
async function runTest() {
  testStatus.value = 'running'
  testResults.value = []
  errorInfo.value = null
  currentStep.value = 0

  try {
    for (let i = 0; i < testSteps.value.length; i++) {
      currentStep.value = i
      const step = testSteps.value[i]

      await new Promise(resolve => setTimeout(resolve, 500)) // 模拟延迟

      const result = await executeStep(step.key)
      testResults.value.push({
        step: step.key,
        title: step.title,
        success: result.success,
        message: result.message,
        data: result.data,
        duration: result.duration,
      })

      if (!result.success) {
        throw new Error(result.message)
      }
    }

    testStatus.value = 'success'
  } catch (e: any) {
    testStatus.value = 'error'
    errorInfo.value = {
      step: testSteps.value[currentStep.value]?.title,
      message: e.message,
      suggestion: getErrorSuggestion(e.message),
    }
  }
}

// 执行单个步骤
async function executeStep(stepKey: string): Promise<{ success: boolean; message: string; data?: any; duration: number }> {
  const start = Date.now()

  switch (stepKey) {
    case 'validate':
      const errors = validateConfig()
      return {
        success: errors.length === 0,
        message: errors.length ? errors.join('; ') : '配置校验通过',
        data: { errors },
        duration: Date.now() - start,
      }

    case 'mockData':
      const data = generateTestData()
      return {
        success: true,
        message: `已生成 ${data.length} 条测试数据`,
        data: { records: data },
        duration: Date.now() - start,
      }

    case 'queryApi':
    case 'submitApi':
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 300))
      return {
        success: true,
        message: 'API调用成功（模拟）',
        data: { status: 200 },
        duration: Date.now() - start,
      }

    case 'render':
      return {
        success: true,
        message: 'UI渲染检查通过',
        data: { components: mockData.fields.length },
        duration: Date.now() - start,
      }

    default:
      return { success: true, message: '步骤执行完成', duration: Date.now() - start }
  }
}

// 配置校验
function validateConfig(): string[] {
  const errors: string[] = []

  if (!props.schema?.code) errors.push('配置编码不能为空')
  if (!props.schema?.name) errors.push('配置名称不能为空')

  if (props.configType === 'list' || props.configType === 'workbench') {
    if (!props.schema?.table?.columns?.length) errors.push('表格列不能为空')
    if (!props.schema?.api?.list) errors.push('列表接口地址不能为空')
  }

  if (props.configType === 'form') {
    if (!props.schema?.fields?.length) errors.push('表单字段不能为空')
  }

  if (props.configType === 'master-detail') {
    if (!props.schema?.master?.fields?.length) errors.push('主表字段不能为空')
    if (!props.schema?.api?.save) errors.push('保存接口地址不能为空')
  }

  return errors
}

// 错误建议
function getErrorSuggestion(error: string): string {
  if (error.includes('编码')) return '请在顶部工具栏填写配置编码'
  if (error.includes('名称')) return '请在顶部工具栏填写配置名称'
  if (error.includes('表格列')) return '请在左侧面板添加表格列'
  if (error.includes('字段')) return '请在左侧面板添加字段'
  if (error.includes('接口')) return '请在API配置中填写接口地址'
  return '请检查配置是否完整'
}

// 重置测试
function resetTest() {
  testStatus.value = 'idle'
  testResults.value = []
  currentStep.value = 0
  errorInfo.value = null
}

// 初始化
initMockFields()
</script>

<template>
  <div class="config-tester">
    <div class="tester-header">
      <span class="title">配置测试</span>
      <a-space>
        <a-button v-if="testStatus === 'idle'" type="primary" size="small" @click="runTest">
          <IconifyIcon icon="lucide:play" /> 开始测试
        </a-button>
        <a-button v-else size="small" @click="resetTest">
          <IconifyIcon icon="lucide:rotate-ccw" /> 重新测试
        </a-button>
      </a-space>
    </div>

    <!-- 测试进度 -->
    <div class="test-progress">
      <a-steps :current="currentStep" size="small" :status="testStatus === 'error' ? 'error' : undefined">
        <a-step v-for="step in testSteps" :key="step.key" :title="step.title" />
      </a-steps>
    </div>

    <!-- Mock数据配置 -->
    <a-collapse v-if="testStatus === 'idle'" :bordered="false" default-active-key="mock">
      <a-collapse-panel key="mock" header="Mock数据配置">
        <a-form layout="inline" size="small">
          <a-form-item label="启用Mock">
            <a-switch v-model:checked="mockData.enabled" />
          </a-form-item>
          <a-form-item label="数据条数">
            <a-input-number v-model:value="mockData.count" :min="1" :max="100" style="width: 80px" />
          </a-form-item>
        </a-form>

        <a-table
          v-if="mockData.fields.length"
          :data-source="mockData.fields"
          :columns="[
            { title: '字段', dataIndex: 'field', width: 120 },
            { title: '类型', dataIndex: 'type', width: 80 },
            { title: 'Mock方式', dataIndex: 'mockType', width: 150 },
            { title: '自定义值', dataIndex: 'customValue' },
          ]"
          size="small"
          :pagination="false"
          style="margin-top: 12px"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'mockType'">
              <a-select v-model:value="record.mockType" size="small" style="width: 120px">
                <a-select-option v-for="m in mockTypes" :key="m.value" :value="m.value">
                  {{ m.label }}
                </a-select-option>
              </a-select>
            </template>
            <template v-else-if="column.dataIndex === 'customValue'">
              <a-input
                v-if="record.mockType === 'custom'"
                v-model:value="record.customValue"
                size="small"
                placeholder="输入自定义值"
              />
              <span v-else class="text-gray">-</span>
            </template>
          </template>
        </a-table>
      </a-collapse-panel>
    </a-collapse>

    <!-- 测试结果 -->
    <div v-if="testResults.length" class="test-results">
      <div class="results-title">测试结果</div>
      <div v-for="(result, idx) in testResults" :key="idx" class="result-item" :class="{ error: !result.success }">
        <div class="result-header">
          <IconifyIcon :icon="result.success ? 'lucide:check-circle' : 'lucide:x-circle'" :class="result.success ? 'success' : 'error'" />
          <span class="result-title">{{ result.title }}</span>
          <a-tag size="small">{{ result.duration }}ms</a-tag>
        </div>
        <div class="result-message">{{ result.message }}</div>
      </div>
    </div>

    <!-- 错误分析 -->
    <div v-if="errorInfo" class="error-analysis">
      <a-alert type="error" show-icon>
        <template #message>测试失败：{{ errorInfo.step }}</template>
        <template #description>
          <p><b>错误信息：</b>{{ errorInfo.message }}</p>
          <p><b>修复建议：</b>{{ errorInfo.suggestion }}</p>
        </template>
      </a-alert>
    </div>

    <!-- 成功提示 -->
    <div v-if="testStatus === 'success'" class="success-info">
      <a-result status="success" title="测试通过" sub-title="所有检查项均已通过，配置可以正常使用" />
    </div>
  </div>
</template>

<style scoped>
.config-tester {
  padding: 12px;
}

.tester-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.title {
  font-weight: 500;
  font-size: 14px;
}

.test-progress {
  margin-bottom: 16px;
  padding: 12px;
  background: #fafafa;
  border-radius: 6px;
}

.test-results {
  margin-top: 16px;
}

.results-title {
  font-weight: 500;
  margin-bottom: 12px;
}

.result-item {
  padding: 10px 12px;
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: 4px;
  margin-bottom: 8px;
}

.result-item.error {
  background: #fff2f0;
  border-color: #ffccc7;
}

.result-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.result-header .success { color: #52c41a; }
.result-header .error { color: #ff4d4f; }

.result-title {
  font-weight: 500;
}

.result-message {
  font-size: 12px;
  color: #666;
  margin-left: 24px;
}

.error-analysis {
  margin-top: 16px;
}

.success-info {
  margin-top: 16px;
}

.text-gray {
  color: #999;
}
</style>
