<script lang="ts" setup>
/**
 * CooMeng Dev Tools - CodeEditor 测试
 * 代码编辑器功能测试（从 MG-A 迁移）
 */
import { ref, reactive } from 'vue'
import { Page } from '@vben/common-ui'
import { message } from 'ant-design-vue'
import { CodeEditor } from '@vben/plugins/code-editor'

defineOptions({ name: 'CmDevtoolsCodeEditor' })

const activeTab = ref('beforeLoad')

// 钩子函数代码
const hooks = reactive({
  beforeLoad: `function beforeLoad(params) {
  // 设置默认日期
  if (!params.startDate) {
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    params.startDate = lastMonth;
  }

  return params;
}`,

  afterLoad: `function afterLoad(data) {
  // 计算汇总
  if (data.details && data.details.length > 0) {
    data.summary = {
      totalAmount: data.details.reduce((sum, item) =>
        sum + (item.amount || 0), 0
      )
    };
  }

  return data;
}`,

  beforeSave: `function beforeSave(data) {
  // 验证明细
  if (!data.details || data.details.length === 0) {
    throw new Error('明细不能为空');
  }

  return data;
}`,

  afterSave: `function afterSave(result, data) {
  console.log('保存成功，ID:', result.id);
}`
})

// 测试结果
const testResults = reactive<Record<string, any>>({
  beforeLoad: null,
  afterLoad: null,
  beforeSave: null,
  afterSave: null
})

// 默认代码
const defaultCode: Record<string, string> = { ...hooks }

// 运行代码
async function runCode(hookType: string) {
  try {
    const code = hooks[hookType as keyof typeof hooks]

    // 创建测试数据
    let testData: any
    if (hookType === 'beforeLoad') {
      testData = { id: 1, filters: {} }
    } else if (hookType === 'afterLoad') {
      testData = {
        master: { id: 1, orderNo: 'OR-001' },
        details: [
          { id: 1, amount: 100, quantity: 10, price: 10 },
          { id: 2, amount: 200, quantity: 20, price: 10 }
        ]
      }
    } else if (hookType === 'beforeSave') {
      testData = {
        master: { id: null, orderNo: 'OR-001' },
        details: [
          { id: 1, productCode: 'P001', quantity: 10, price: 100, amount: 1000 }
        ]
      }
    } else if (hookType === 'afterSave') {
      testData = { id: 1, orderNo: 'OR-001', status: 'success' }
    }

    // 执行代码
    const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor
    const func = new AsyncFunction('params', 'data', 'result', `
      ${code}
      if (typeof ${hookType} === 'function') {
        return await ${hookType}(params || data || result);
      }
    `)
    const result = await func(testData, testData, testData)

    testResults[hookType] = { success: true, data: result }
    message.success(`${hookType} 执行成功`)
  } catch (error: any) {
    testResults[hookType] = { success: false, data: { error: error.message } }
    message.error(`${hookType} 执行失败: ${error.message}`)
  }
}

// 重置代码
function resetCode(hookType: string) {
  hooks[hookType as keyof typeof hooks] = defaultCode[hookType]
  testResults[hookType] = null
  message.info('代码已重置')
}

// 格式化代码（简单缩进）
function formatCode(hookType: string) {
  try {
    const code = hooks[hookType as keyof typeof hooks]
    // 简单格式化：去除多余空行
    const formatted = code.replace(/\n{3,}/g, '\n\n').trim()
    hooks[hookType as keyof typeof hooks] = formatted
    message.success('代码已格式化')
  } catch {
    message.error('格式化失败')
  }
}

// 复制代码
function copyCode(hookType: string) {
  navigator.clipboard.writeText(hooks[hookType as keyof typeof hooks])
  message.success('代码已复制')
}

</script>

<template>
  <Page title="CodeEditor 测试">
    <a-card :bordered="false">
      <template #title>
        <span>CodeEditor 组件测试</span>
      </template>
      <a-tabs v-model:activeKey="activeTab">
        <!-- beforeLoad 钩子测试 -->
        <a-tab-pane key="beforeLoad" tab="beforeLoad 钩子">
          <a-alert message="beforeLoad 钩子在加载数据前执行，可以修改查询参数" type="info" show-icon style="margin-bottom: 16px" />

          <div style="margin-bottom: 16px; display: flex; gap: 16px;">
            <a-button @click="formatCode('beforeLoad')">格式化</a-button>
            <a-button @click="copyCode('beforeLoad')">复制</a-button>
            <a-button type="primary" @click="runCode('beforeLoad')">测试运行</a-button>
            <a-button danger @click="resetCode('beforeLoad')">重置</a-button>
          </div>

          <div class="h-[350px]">
            <CodeEditor
              :value="hooks.beforeLoad"
              mode="javascript"
              :readonly="false"
              :bordered="true"
              :auto-format="false"
              @change="(val: string) => hooks.beforeLoad = val"
            />
          </div>

          <a-card v-if="testResults.beforeLoad" size="small" style="margin-top: 16px">
            <template #title>
              <div style="display: flex; align-items: center; gap: 12px;">
                <span>执行结果</span>
                <a-tag :color="testResults.beforeLoad.success ? 'success' : 'error'">
                  {{ testResults.beforeLoad.success ? '✓ 成功' : '✗ 失败' }}
                </a-tag>
              </div>
            </template>
            <pre v-if="testResults.beforeLoad.data !== undefined" style="margin: 0; overflow: auto; max-height: 200px">{{ JSON.stringify(testResults.beforeLoad.data, null, 2) }}</pre>
            <span v-else style="color: #999;">无返回值</span>
          </a-card>
        </a-tab-pane>

        <!-- afterLoad 钩子测试 -->
        <a-tab-pane key="afterLoad" tab="afterLoad 钩子">
          <a-alert message="afterLoad 钩子在加载数据后执行，可以处理返回的数据" type="info" show-icon style="margin-bottom: 16px" />

          <div style="margin-bottom: 16px; display: flex; gap: 16px;">
            <a-button @click="formatCode('afterLoad')">格式化</a-button>
            <a-button @click="copyCode('afterLoad')">复制</a-button>
            <a-button type="primary" @click="runCode('afterLoad')">测试运行</a-button>
            <a-button danger @click="resetCode('afterLoad')">重置</a-button>
          </div>

          <div class="h-[350px]">
            <CodeEditor
              :value="hooks.afterLoad"
              mode="javascript"
              :readonly="false"
              :bordered="true"
              :auto-format="false"
              @change="(val: string) => hooks.afterLoad = val"
            />
          </div>

          <a-card v-if="testResults.afterLoad" size="small" style="margin-top: 16px">
            <template #title>
              <div style="display: flex; align-items: center; gap: 12px;">
                <span>执行结果</span>
                <a-tag :color="testResults.afterLoad.success ? 'success' : 'error'">
                  {{ testResults.afterLoad.success ? '✓ 成功' : '✗ 失败' }}
                </a-tag>
              </div>
            </template>
            <pre v-if="testResults.afterLoad.data !== undefined" style="margin: 0; overflow: auto; max-height: 200px">{{ JSON.stringify(testResults.afterLoad.data, null, 2) }}</pre>
            <span v-else style="color: #999;">无返回值</span>
          </a-card>
        </a-tab-pane>

        <!-- beforeSave 钩子测试 -->
        <a-tab-pane key="beforeSave" tab="beforeSave 钩子">
          <a-alert message="beforeSave 钩子在保存数据前执行，可以验证和修改数据" type="info" show-icon style="margin-bottom: 16px" />

          <div style="margin-bottom: 16px; display: flex; gap: 16px;">
            <a-button @click="formatCode('beforeSave')">格式化</a-button>
            <a-button @click="copyCode('beforeSave')">复制</a-button>
            <a-button type="primary" @click="runCode('beforeSave')">测试运行</a-button>
            <a-button danger @click="resetCode('beforeSave')">重置</a-button>
          </div>

          <div class="h-[350px]">
            <CodeEditor
              :value="hooks.beforeSave"
              mode="javascript"
              :readonly="false"
              :bordered="true"
              :auto-format="false"
              @change="(val: string) => hooks.beforeSave = val"
            />
          </div>

          <a-card v-if="testResults.beforeSave" size="small" style="margin-top: 16px">
            <template #title>
              <div style="display: flex; align-items: center; gap: 12px;">
                <span>执行结果</span>
                <a-tag :color="testResults.beforeSave.success ? 'success' : 'error'">
                  {{ testResults.beforeSave.success ? '✓ 成功' : '✗ 失败' }}
                </a-tag>
              </div>
            </template>
            <pre v-if="testResults.beforeSave.data !== undefined" style="margin: 0; overflow: auto; max-height: 200px">{{ JSON.stringify(testResults.beforeSave.data, null, 2) }}</pre>
            <span v-else style="color: #999;">无返回值</span>
          </a-card>
        </a-tab-pane>

        <!-- afterSave 钩子测试 -->
        <a-tab-pane key="afterSave" tab="afterSave 钩子">
          <a-alert message="afterSave 钩子在保存数据后执行，可以触发后续操作" type="info" show-icon style="margin-bottom: 16px" />

          <div style="margin-bottom: 16px; display: flex; gap: 16px;">
            <a-button @click="formatCode('afterSave')">格式化</a-button>
            <a-button @click="copyCode('afterSave')">复制</a-button>
            <a-button type="primary" @click="runCode('afterSave')">测试运行</a-button>
            <a-button danger @click="resetCode('afterSave')">重置</a-button>
          </div>

          <div class="h-[350px]">
            <CodeEditor
              :value="hooks.afterSave"
              mode="javascript"
              :readonly="false"
              :bordered="true"
              :auto-format="false"
              @change="(val: string) => hooks.afterSave = val"
            />
          </div>

          <a-card v-if="testResults.afterSave" size="small" style="margin-top: 16px">
            <template #title>
              <div style="display: flex; align-items: center; gap: 12px;">
                <span>执行结果</span>
                <a-tag :color="testResults.afterSave.success ? 'success' : 'error'">
                  {{ testResults.afterSave.success ? '✓ 成功' : '✗ 失败' }}
                </a-tag>
              </div>
            </template>
            <pre v-if="testResults.afterSave.data !== undefined" style="margin: 0; overflow: auto; max-height: 200px">{{ JSON.stringify(testResults.afterSave.data, null, 2) }}</pre>
            <span v-else style="color: #999;">无返回值</span>
          </a-card>
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </Page>
</template>
