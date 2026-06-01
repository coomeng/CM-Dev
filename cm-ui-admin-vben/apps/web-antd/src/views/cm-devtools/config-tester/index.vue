<script lang="ts" setup>
/**
 * CooMeng Dev Tools - ConfigTester 测试
 * 配置测试工具（从 MG-A 迁移）
 */
import { ref, reactive } from 'vue'
import { Page } from '@vben/common-ui'
import { message } from 'ant-design-vue'

defineOptions({ name: 'CmDevtoolsConfigTester' })

// 测试配置
const testConfig = ref({
  lifecycle: {
    beforeLoad: `function beforeLoad(params) {
  if (!params.startDate) {
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    params.startDate = lastMonth;
  }
  console.log('加载参数:', params);
  return params;
}`,
    afterLoad: `function afterLoad(data) {
  if (data.details && data.details.length > 0) {
    data.summary = {
      totalAmount: data.details.reduce((sum, item) =>
        sum + (item.quantity * item.price), 0
      )
    };
  }
  return data;
}`,
    beforeSave: `function beforeSave(data) {
  if (!data.master.order_no) {
    throw new Error('订单编号不能为空');
  }
  return data;
}`,
    afterSave: `function afterSave(result, data) {
  console.log('保存成功，订单ID:', result.id);
}`
  }
})

// 测试数据
const testData = reactive({
  master: {
    order_no: 'OR-2024-001',
    order_date: '2024-01-15',
    amount: 1500.00
  },
  details: [
    { product_code: 'P001', quantity: 10, price: 100.00 },
    { product_code: 'P002', quantity: 5, price: 100.00 },
  ]
})

// 执行步骤
const steps = ref([
  { id: 1, name: '验证配置', status: 'pending', duration: 0 },
  { id: 2, name: '执行 beforeLoad', status: 'pending', duration: 0 },
  { id: 3, name: '执行 afterLoad', status: 'pending', duration: 0 },
  { id: 4, name: '执行 beforeSave', status: 'pending', duration: 0 },
  { id: 5, name: '执行 afterSave', status: 'pending', duration: 0 },
])

// 执行日志
const executionLogs = ref<string[]>([])

// 测试结果
const testResult = ref<any>(null)

// 当前步骤
const currentStep = ref(0)

// 执行中
const executing = ref(false)

// 添加日志
function addLog(msg: string) {
  const time = new Date().toLocaleTimeString()
  executionLogs.value.push(`[${time}] ${msg}`)
}

// 执行单步
async function executeStep(stepIndex: number) {
  const step = steps.value[stepIndex]
  if (!step) return

  step.status = 'running'
  const startTime = Date.now()

  try {
    addLog(`开始执行: ${step.name}`)

    // 模拟执行
    await new Promise(resolve => setTimeout(resolve, 500))

    if (stepIndex === 3) {
      // beforeSave 验证
      if (!testData.master.order_no) {
        throw new Error('订单编号不能为空')
      }
    }

    step.duration = Date.now() - startTime
    step.status = 'success'
    addLog(`✓ ${step.name} 完成 (${step.duration}ms)`)
  } catch (error: any) {
    step.duration = Date.now() - startTime
    step.status = 'error'
    addLog(`✗ ${step.name} 失败: ${error.message}`)
    analyzeError(error)
    throw error
  }
}

// 执行全部
async function executeAll() {
  executing.value = true
  executionLogs.value = []
  currentStep.value = 0

  // 重置步骤状态
  steps.value.forEach(s => {
    s.status = 'pending'
    s.duration = 0
  })

  const startTime = Date.now()
  let passed = 0
  let failed = 0

  for (let i = 0; i < steps.value.length; i++) {
    currentStep.value = i
    try {
      await executeStep(i)
      passed++
    } catch {
      failed++
      break
    }
  }

  const totalDuration = Date.now() - startTime

  testResult.value = {
    total: steps.value.length,
    passed,
    failed,
    passRate: `${((passed / steps.value.length) * 100).toFixed(1)}%`,
    totalDuration: `${totalDuration}ms`,
    avgDuration: `${(totalDuration / steps.value.length).toFixed(0)}ms`
  }

  executing.value = false

  if (failed === 0) {
    message.success('所有测试通过！')
  } else {
    message.error(`测试失败: ${failed} 个步骤出错`)
  }
}

// 重置
function reset() {
  steps.value.forEach(s => {
    s.status = 'pending'
    s.duration = 0
  })
  executionLogs.value = []
  testResult.value = null
  currentStep.value = 0
  errorAnalysis.value = null
}

// 加载演示配置
function loadDemoConfig() {
  testData.master = {
    order_no: 'OR-2024-001',
    order_date: '2024-01-15',
    amount: 1500.00
  }
  testData.details = [
    { product_code: 'P001', quantity: 10, price: 100.00 },
    { product_code: 'P002', quantity: 5, price: 100.00 },
  ]
  message.success('演示配置已加载')
}

// JSON 导出
function exportJSON() {
  const data = {
    config: testConfig.value,
    testData: { master: testData.master, details: testData.details },
    result: testResult.value,
    logs: executionLogs.value
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `config-test-${Date.now()}.json`
  a.click()
  URL.revokeObjectURL(url)
  message.success('JSON 已导出')
}

// JSON 导入
const fileInput = ref<HTMLInputElement | null>(null)
function importJSON() {
  fileInput.value?.click()
}
function handleFileChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (event) => {
    try {
      const data = JSON.parse(event.target?.result as string)
      if (data.config) testConfig.value = data.config
      if (data.testData) {
        testData.master = data.testData.master
        testData.details = data.testData.details
      }
      message.success('JSON 已导入')
    } catch {
      message.error('导入失败：无效的 JSON 格式')
    }
  }
  reader.readAsText(file)
}

// 单步执行
async function executeSingleStep(stepIndex: number) {
  if (executing.value) return
  executing.value = true
  currentStep.value = stepIndex

  // 重置此步骤状态
  steps.value[stepIndex]!.status = 'pending'
  steps.value[stepIndex]!.duration = 0

  try {
    await executeStep(stepIndex)
  } catch {
    // 错误已在 executeStep 中处理
  }
  executing.value = false
}

// 错误分析结果
const errorAnalysis = ref<{
  type: string
  location: string
  suggestion: string
  example: string
  faq: string[]
} | null>(null)

// 分析错误
function analyzeError(error: Error) {
  const msg = error.message
  let type = '运行时错误'
  let location = '未知位置'
  let suggestion = '请检查代码逻辑'
  let example = ''
  const faq: string[] = []

  if (msg.includes('不能为空')) {
    type = '数据验证错误'
    location = 'beforeSave 钩子'
    suggestion = '请确保必填字段已填写'
    example = 'testData.master.order_no = "OR-001"'
    faq.push('必填字段验证失败时，请检查表单数据')
  } else if (msg.includes('undefined') || msg.includes('null')) {
    type = '空引用错误'
    suggestion = '请检查变量是否已定义'
    example = 'if (data && data.master) { ... }'
    faq.push('访问对象属性前应先检查对象是否存在')
  } else if (msg.includes('SyntaxError')) {
    type = '语法错误'
    suggestion = '请检查代码语法（括号、分号等）'
    faq.push('常见语法错误：缺少括号、引号不匹配')
  }

  errorAnalysis.value = { type, location, suggestion, example, faq }
}

// Markdown 导出
function exportMarkdown() {
  const lines = [
    '# 配置测试报告',
    '',
    `生成时间: ${new Date().toLocaleString()}`,
    '',
    '## 测试结果',
    '',
    testResult.value ? [
      `- 总计测试: ${testResult.value.total}`,
      `- 通过: ${testResult.value.passed}`,
      `- 失败: ${testResult.value.failed}`,
      `- 通过率: ${testResult.value.passRate}`,
      `- 总耗时: ${testResult.value.totalDuration}`,
    ].join('\n') : '未执行测试',
    '',
    '## 执行步骤',
    '',
    ...steps.value.map(s => `- ${s.status === 'success' ? '✅' : s.status === 'error' ? '❌' : '⭕'} ${s.name} ${s.duration > 0 ? `(${s.duration}ms)` : ''}`),
    '',
    '## 执行日志',
    '',
    '```',
    ...executionLogs.value,
    '```',
    '',
    '## 测试数据',
    '',
    '```json',
    JSON.stringify({ master: testData.master, details: testData.details }, null, 2),
    '```'
  ]

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `config-test-report-${Date.now()}.md`
  a.click()
  URL.revokeObjectURL(url)
  message.success('Markdown 报告已导出')
}

</script>

<template>
  <Page title="ConfigTester 测试">
    <a-card :bordered="false">
      <template #title>
        <span>配置测试工具测试</span>
      </template>
      <template #extra>
        <div style="display: flex; gap: 12px;">
          <a-button type="primary" :loading="executing" @click="executeAll">
            一键测试
          </a-button>
          <a-button @click="loadDemoConfig">加载演示配置</a-button>
          <a-button @click="importJSON">导入 JSON</a-button>
          <a-button @click="exportJSON">导出 JSON</a-button>
          <a-button @click="exportMarkdown">导出报告</a-button>
          <a-button danger @click="reset">重置</a-button>
        </div>
        <input ref="fileInput" type="file" accept=".json" style="display: none" @change="handleFileChange" />
      </template>

      <a-row :gutter="16">
        <!-- 左侧：测试数据 -->
        <a-col :span="8">
          <a-card title="测试数据" size="small">
            <a-form layout="vertical">
              <a-form-item label="订单编号">
                <a-input v-model:value="testData.master.order_no" />
              </a-form-item>
              <a-form-item label="订单日期">
                <a-input v-model:value="testData.master.order_date" />
              </a-form-item>
              <a-form-item label="订单金额">
                <a-input-number v-model:value="testData.master.amount" :precision="2" style="width: 100%" />
              </a-form-item>
            </a-form>

            <a-divider>明细数据</a-divider>

            <a-table
              :columns="[
                { title: '产品编码', dataIndex: 'product_code', width: 100 },
                { title: '数量', dataIndex: 'quantity', width: 80 },
                { title: '单价', dataIndex: 'price', width: 80 },
              ]"
              :data-source="testData.details"
              :pagination="false"
              size="small"
            />
          </a-card>
        </a-col>

        <!-- 中间：执行步骤 -->
        <a-col :span="8">
          <a-card title="执行步骤" size="small">
            <div v-for="(step, index) in steps" :key="step.id" style="display: flex; align-items: center; padding: 8px 0; border-bottom: 1px solid #f0f0f0;">
              <span
                style="width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 12px; font-size: 12px; cursor: pointer;"
                :style="{
                  background: step.status === 'success' ? '#52c41a' : step.status === 'error' ? '#ff4d4f' : step.status === 'running' ? '#1890ff' : '#d9d9d9',
                  color: step.status === 'pending' ? '#666' : '#fff'
                }"
                @click="executeSingleStep(index)"
                title="点击单步执行"
              >
                <span v-if="step.status === 'success'">✓</span>
                <span v-else-if="step.status === 'error'">✗</span>
                <span v-else-if="step.status === 'running'">●</span>
                <span v-else>{{ step.id }}</span>
              </span>
              <div style="flex: 1;">
                <div style="font-weight: 500;">{{ step.name }}</div>
                <div v-if="step.duration > 0" style="font-size: 12px; color: #999;">耗时: {{ step.duration }}ms</div>
              </div>
              <a-button size="small" :disabled="executing" @click="executeSingleStep(index)">执行</a-button>
            </div>
          </a-card>
        </a-col>

        <!-- 右侧：执行日志 -->
        <a-col :span="8">
          <a-card title="执行日志" size="small">
            <div style="height: 300px; overflow: auto; background: #1e1e1e; padding: 12px; border-radius: 4px">
              <div
                v-for="(log, index) in executionLogs"
                :key="index"
                style="font-family: monospace; font-size: 12px; color: #d4d4d4; margin-bottom: 4px"
              >
                {{ log }}
              </div>
              <div v-if="executionLogs.length === 0" style="color: #666; text-align: center; padding: 40px 0">
                等待执行...
              </div>
            </div>
          </a-card>
        </a-col>
      </a-row>
    </a-card>

    <!-- 测试结果 -->
    <a-card v-if="testResult" title="测试结果" :bordered="false" style="margin-top: 16px">
      <div style="display: flex; gap: 32px;">
        <div style="text-align: center;">
          <div style="font-size: 24px; font-weight: 600;">{{ testResult.total }}</div>
          <div style="color: #999; font-size: 14px;">总计测试</div>
        </div>
        <div style="text-align: center;">
          <div style="font-size: 24px; font-weight: 600; color: #52c41a;">{{ testResult.passed }}</div>
          <div style="color: #999; font-size: 14px;">通过</div>
        </div>
        <div style="text-align: center;">
          <div style="font-size: 24px; font-weight: 600; color: #ff4d4f;">{{ testResult.failed }}</div>
          <div style="color: #999; font-size: 14px;">失败</div>
        </div>
        <div style="text-align: center;">
          <div style="font-size: 24px; font-weight: 600;">{{ testResult.passRate }}</div>
          <div style="color: #999; font-size: 14px;">通过率</div>
        </div>
        <div style="text-align: center;">
          <div style="font-size: 24px; font-weight: 600;">{{ testResult.totalDuration }}</div>
          <div style="color: #999; font-size: 14px;">总耗时</div>
        </div>
        <div style="text-align: center;">
          <div style="font-size: 24px; font-weight: 600;">{{ testResult.avgDuration }}</div>
          <div style="color: #999; font-size: 14px;">平均耗时</div>
        </div>
      </div>
    </a-card>

    <!-- 错误分析 -->
    <a-card v-if="errorAnalysis" title="错误分析" :bordered="false" style="margin-top: 16px">
      <a-row :gutter="16">
        <a-col :span="6">
          <div style="margin-bottom: 16px;">
            <div style="color: #999; font-size: 12px; margin-bottom: 4px;">错误类型</div>
            <a-tag color="error">{{ errorAnalysis.type }}</a-tag>
          </div>
          <div>
            <div style="color: #999; font-size: 12px; margin-bottom: 4px;">错误位置</div>
            <span>{{ errorAnalysis.location }}</span>
          </div>
        </a-col>
        <a-col :span="6">
          <div style="color: #999; font-size: 12px; margin-bottom: 4px;">修复建议</div>
          <div style="background: #f6ffed; border: 1px solid #b7eb8f; padding: 8px; border-radius: 4px;">
            {{ errorAnalysis.suggestion }}
          </div>
        </a-col>
        <a-col :span="6">
          <div style="color: #999; font-size: 12px; margin-bottom: 4px;">修复示例</div>
          <pre v-if="errorAnalysis.example" style="background: #f5f5f5; padding: 8px; border-radius: 4px; margin: 0; font-size: 12px;">{{ errorAnalysis.example }}</pre>
          <span v-else style="color: #999;">无</span>
        </a-col>
        <a-col :span="6">
          <div style="color: #999; font-size: 12px; margin-bottom: 4px;">常见问题参考</div>
          <ul style="margin: 0; padding-left: 16px;">
            <li v-for="(faq, i) in errorAnalysis.faq" :key="i" style="font-size: 12px;">{{ faq }}</li>
          </ul>
          <span v-if="errorAnalysis.faq.length === 0" style="color: #999;">无</span>
        </a-col>
      </a-row>
    </a-card>

  </Page>
</template>
