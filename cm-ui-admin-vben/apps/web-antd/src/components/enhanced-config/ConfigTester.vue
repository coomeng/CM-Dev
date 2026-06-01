<script lang="ts" setup>
/**
 * ConfigTester 配置测试工具
 * 从 MG-A 系统迁移，适配 Ant Design Vue
 *
 * 功能：
 * - 配置验证
 * - 测试数据生成
 * - 钩子函数执行
 * - 测试报告生成
 */
import { ref, computed, watch } from 'vue'
import { Card, Button, Space, Alert, Tabs, TabPane, Descriptions, DescriptionsItem, Tag, Progress, Row, Col, Modal, message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import { validateConfig, generateTestReport, exportReportMarkdown, executeTestStep, generateFormTestData } from './utils/test-utils'
import type { TestResult, ValidationResult, TestReport } from './utils/test-utils'
import CodeEditor from './CodeEditor.vue'

defineOptions({ name: 'ConfigTester' })

interface FieldConfig {
  field: string
  label?: string
  component: string
  componentProps?: Record<string, any>
}

const props = defineProps({
  config: {
    type: Object,
    required: true
  },
  masterFields: {
    type: Array as () => FieldConfig[],
    default: () => []
  },
  detailFields: {
    type: Array as () => FieldConfig[],
    default: () => []
  }
})

const emit = defineEmits(['test-complete'])

// 测试状态
const testing = ref(false)
const testResults = ref<Record<string, TestResult>>({})
const validation = ref<ValidationResult | null>(null)
const activeTab = ref('code')

// 本地可编辑的代码
const localCode = ref({
  beforeLoad: '',
  afterLoad: '',
  beforeSave: '',
  afterSave: ''
})

// 测试数据
const testData = ref({
  master: {} as Record<string, any>,
  details: [] as Record<string, any>[]
})

// 测试报告
const testReport = ref<TestReport | null>(null)
const reportModalVisible = ref(false)

// Markdown 报告
const markdownReport = computed(() => {
  return testReport.value ? exportReportMarkdown(testReport.value) : ''
})

// 监听 config 变化，同步到本地代码
watch(() => props.config?.lifecycle, (lifecycle) => {
  if (lifecycle) {
    localCode.value = {
      beforeLoad: lifecycle.beforeLoad || '',
      afterLoad: lifecycle.afterLoad || '',
      beforeSave: lifecycle.beforeSave || '',
      afterSave: lifecycle.afterSave || ''
    }
  }
}, { immediate: true, deep: true })

// 生成测试数据
function generateTestData() {
  testData.value.master = generateFormTestData(props.masterFields)
  if (props.detailFields.length > 0) {
    testData.value.details = [
      generateFormTestData(props.detailFields),
      generateFormTestData(props.detailFields),
      generateFormTestData(props.detailFields)
    ]
  }
  message.success('测试数据已生成')
}

// 验证配置
function validateConfiguration() {
  const configToValidate = {
    ...props.config,
    lifecycle: { ...localCode.value }
  }
  validation.value = validateConfig(configToValidate)

  if (validation.value.valid) {
    message.success('配置验证通过')
  } else {
    message.error('配置验证失败')
  }
}

// 执行单个步骤
function executeStep(stepType: string) {
  const code = localCode.value[stepType as keyof typeof localCode.value]
  if (!code) {
    message.warning(`${stepType} 没有代码`)
    return
  }

  const context = {
    params: {},
    data: testData.value,
    result: {}
  }

  const result = executeTestStep(stepType, code, context)
  result.stepType = stepType
  testResults.value[stepType] = result

  if (result.success) {
    message.success(`${stepType} 执行成功`)
  } else {
    message.error(`${stepType} 执行失败: ${result.error?.message}`)
  }
}

// 运行全部测试
async function runAllTests() {
  validateConfiguration()

  if (validation.value && !validation.value.valid) {
    Modal.confirm({
      title: '配置验证失败',
      content: '配置存在错误，是否仍要继续测试？',
      onOk: () => startTesting()
    })
  } else {
    startTesting()
  }
}

// 开始测试
function startTesting() {
  testing.value = true
  testResults.value = {}

  const steps = ['beforeLoad', 'afterLoad', 'beforeSave', 'afterSave']
  const results: TestResult[] = []

  steps.forEach(stepType => {
    const code = localCode.value[stepType as keyof typeof localCode.value]
    const context = {
      params: {},
      data: testData.value,
      result: {}
    }

    const result = executeTestStep(stepType, code || '// 无代码', context)
    result.stepType = stepType
    testResults.value[stepType] = result
    results.push(result)
  })

  // 生成测试报告
  testReport.value = generateTestReport(results)
  testing.value = false

  emit('test-complete', {
    results: testResults.value,
    report: testReport.value
  })

  message.success('测试完成')
}

// 导出报告
function exportReport() {
  if (!testReport.value) {
    message.warning('请先运行测试')
    return
  }
  reportModalVisible.value = true
}

// 复制 Markdown
function copyMarkdown() {
  navigator.clipboard.writeText(markdownReport.value)
  message.success('Markdown 已复制到剪贴板')
}

// 下载报告
function downloadMarkdown() {
  const blob = new Blob([markdownReport.value], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `test-report-${Date.now()}.md`
  link.click()
  URL.revokeObjectURL(url)
  message.success('报告已下载')
}

// 格式化日期
function formatDate(dateString: string) {
  return new Date(dateString).toLocaleString('zh-CN')
}
</script>

<template>
  <div class="config-tester">
    <Card title="配置测试工具" size="small">
      <template #extra>
        <Space :size="8">
          <Button size="small" type="primary" :loading="testing" @click="runAllTests">
            <template #icon><IconifyIcon icon="ant-design:thunderbolt-outlined" /></template>
            运行全部测试
          </Button>
          <Button size="small" @click="exportReport">
            <template #icon><IconifyIcon icon="ant-design:file-text-outlined" /></template>
            导出报告
          </Button>
        </Space>
      </template>

      <Row :gutter="16">
        <!-- 左侧：配置验证和测试数据 -->
        <Col :span="8">
          <Space direction="vertical" style="width: 100%">
            <!-- 测试数据 -->
            <Card size="small" title="测试数据">
              <Space direction="vertical" style="width: 100%">
                <Button size="small" block @click="generateTestData">
                  生成测试数据
                </Button>
                <div v-if="Object.keys(testData.master).length > 0" style="font-size: 12px; color: #666">
                  <div>主表字段: {{ Object.keys(testData.master).length }} 个</div>
                  <div>明细行数: {{ testData.details.length }} 行</div>
                </div>
              </Space>
            </Card>

            <!-- 配置验证 -->
            <Card size="small" title="配置验证">
              <Space direction="vertical" style="width: 100%">
                <Button size="small" block @click="validateConfiguration">
                  <template #icon><IconifyIcon icon="ant-design:check-circle-outlined" /></template>
                  验证配置
                </Button>

                <Alert
                  v-if="validation"
                  :type="!validation.valid ? 'error' : (validation.warnings.length > 0 ? 'warning' : 'success')"
                  show-icon
                >
                  <template #icon>
                    <IconifyIcon v-if="!validation.valid" icon="ant-design:close-circle-outlined" />
                    <IconifyIcon v-else-if="validation.warnings.length > 0" icon="ant-design:exclamation-circle-outlined" />
                    <IconifyIcon v-else icon="ant-design:check-circle-outlined" />
                  </template>
                  <template #message>
                    <div>
                      <strong>{{ !validation.valid ? '✗ 配置无效' : (validation.warnings.length > 0 ? '⚠ 有警告' : '✓ 配置有效') }}</strong>
                      <div v-if="!validation.valid && validation.errors.length > 0" style="margin-top: 8px; font-size: 12px">
                        <div v-for="(error, index) in validation.errors" :key="index">• {{ error }}</div>
                      </div>
                      <div v-if="validation.warnings.length > 0" style="margin-top: 8px; font-size: 12px; color: #d48806">
                        <div v-for="(warning, index) in validation.warnings" :key="index">⚠ {{ warning }}</div>
                      </div>
                    </div>
                  </template>
                </Alert>
              </Space>
            </Card>

            <!-- 测试结果 -->
            <Card size="small" title="测试结果">
              <div v-if="Object.keys(testResults).length > 0">
                <div v-for="(result, key) in testResults" :key="key" style="margin-bottom: 8px">
                  <Tag :color="result.success ? 'success' : 'error'">
                    {{ result.success ? '✓' : '✗' }} {{ key }}
                  </Tag>
                  <span style="font-size: 12px; color: #999; margin-left: 8px">{{ result.duration }}ms</span>
                </div>
              </div>
              <div v-else style="color: #999; font-size: 12px">
                暂无测试结果
              </div>
            </Card>
          </Space>
        </Col>

        <!-- 右侧：代码编辑 -->
        <Col :span="16">
          <Card size="small" title="钩子函数代码">
            <Tabs v-model:activeKey="activeTab">
              <TabPane key="beforeLoad" tab="beforeLoad">
                <Space direction="vertical" style="width: 100%">
                  <CodeEditor
                    v-model="localCode.beforeLoad"
                    language="javascript"
                    :height="200"
                    :show-toolbar="false"
                  />
                  <Button size="small" @click="executeStep('beforeLoad')">
                    <template #icon><IconifyIcon icon="ant-design:thunderbolt-outlined" /></template>
                    执行 beforeLoad
                  </Button>
                </Space>
              </TabPane>
              <TabPane key="afterLoad" tab="afterLoad">
                <Space direction="vertical" style="width: 100%">
                  <CodeEditor
                    v-model="localCode.afterLoad"
                    language="javascript"
                    :height="200"
                    :show-toolbar="false"
                  />
                  <Button size="small" @click="executeStep('afterLoad')">
                    <template #icon><IconifyIcon icon="ant-design:thunderbolt-outlined" /></template>
                    执行 afterLoad
                  </Button>
                </Space>
              </TabPane>
              <TabPane key="beforeSave" tab="beforeSave">
                <Space direction="vertical" style="width: 100%">
                  <CodeEditor
                    v-model="localCode.beforeSave"
                    language="javascript"
                    :height="200"
                    :show-toolbar="false"
                  />
                  <Button size="small" @click="executeStep('beforeSave')">
                    <template #icon><IconifyIcon icon="ant-design:thunderbolt-outlined" /></template>
                    执行 beforeSave
                  </Button>
                </Space>
              </TabPane>
              <TabPane key="afterSave" tab="afterSave">
                <Space direction="vertical" style="width: 100%">
                  <CodeEditor
                    v-model="localCode.afterSave"
                    language="javascript"
                    :height="200"
                    :show-toolbar="false"
                  />
                  <Button size="small" @click="executeStep('afterSave')">
                    <template #icon><IconifyIcon icon="ant-design:thunderbolt-outlined" /></template>
                    执行 afterSave
                  </Button>
                </Space>
              </TabPane>
            </Tabs>
          </Card>
        </Col>
      </Row>
    </Card>

    <!-- 测试报告模态框 -->
    <Modal
      v-model:open="reportModalVisible"
      title="测试报告"
      width="800px"
      :footer="null"
    >
      <Tabs v-if="testReport">
        <TabPane key="summary" tab="测试概要">
          <Descriptions :column="2" size="small">
            <DescriptionsItem label="测试时间">{{ formatDate(testReport.timestamp) }}</DescriptionsItem>
            <DescriptionsItem label="总计测试">{{ testReport.total }} 个</DescriptionsItem>
            <DescriptionsItem label="通过"><Tag color="success">{{ testReport.passed }} 个</Tag></DescriptionsItem>
            <DescriptionsItem label="失败"><Tag color="error">{{ testReport.failed }} 个</Tag></DescriptionsItem>
            <DescriptionsItem label="通过率">
              <Progress
                :percent="parseFloat(testReport.passRate)"
                :status="testReport.failed === 0 ? 'success' : 'exception'"
                size="small"
              />
            </DescriptionsItem>
            <DescriptionsItem label="总耗时">{{ testReport.totalDuration }}</DescriptionsItem>
          </Descriptions>
        </TabPane>
        <TabPane key="markdown" tab="Markdown 报告">
          <pre style="background: #f5f5f5; padding: 12px; border-radius: 4px; max-height: 400px; overflow: auto; font-size: 12px">{{ markdownReport }}</pre>
          <Space :size="8" style="margin-top: 12px">
            <Button size="small" @click="copyMarkdown">复制 Markdown</Button>
            <Button size="small" @click="downloadMarkdown">下载报告</Button>
          </Space>
        </TabPane>
      </Tabs>
    </Modal>
  </div>
</template>

<style scoped>
.config-tester {
  width: 100%;
}
</style>
