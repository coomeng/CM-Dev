<script lang="ts" setup>
/**
 * 动态工作台页生成器
 * 根据页面配置自动渲染工作台页（列表+表单组合）
 * 从 MG-A 系统迁移，适配 Ant Design Vue
 */
import { ref, computed, onMounted, watch, reactive } from 'vue'
import { useRoute } from 'vue-router'
import { Spin, Result, Button, Card, Table, Form, FormItem, Input, Select, DatePicker, Space, Row, Col, Modal, Drawer, message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import type { WorkbenchConfig, FieldConfig } from '../enhanced-config'

defineOptions({ name: 'DynamicWorkbenchPage' })

const props = defineProps({
  configCode: {
    type: String,
    default: ''
  },
  config: {
    type: Object as () => WorkbenchConfig | null,
    default: null
  },
  mockMode: {
    type: Boolean,
    default: false
  }
})

const route = useRoute()

const pageConfigCode = computed(() => {
  return props.configCode || (route.meta?.pageConfig as string) || ''
})

const pageConfig = ref<WorkbenchConfig | null>(null)
const configLoaded = ref(false)
const error = ref<string | null>(null)

// 列表相关
const loading = ref(false)
const dataSource = ref<any[]>([])
const selectedRowKeys = ref<(string | number)[]>([])
const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
  showSizeChanger: true,
  showTotal: (total: number) => `共 ${total} 条`
})

// 查询表单
const queryForm = reactive<Record<string, any>>({})

// 编辑表单
const formVisible = ref(false)
const formTitle = ref('新增')
const formData = reactive<Record<string, any>>({})
const formRef = ref()
const saving = ref(false)

// 表格列
const tableColumns = computed(() => {
  if (!pageConfig.value?.table?.columns) return []
  return [
    ...pageConfig.value.table.columns.map(col => ({
      title: col.title,
      dataIndex: col.field,
      key: col.field,
      width: col.width,
      align: col.align || 'left'
    })),
    { title: '操作', key: 'action', width: 150, fixed: 'right' as const }
  ]
})

// 加载配置
async function loadPageConfig() {
  if (props.config) {
    pageConfig.value = props.config
    configLoaded.value = true
    initQueryForm()
    if (props.mockMode) generateMockData()
    return
  }

  if (!pageConfigCode.value) {
    console.warn('未指定页面配置编码')
    configLoaded.value = true
    return
  }

  try {
    console.log('加载页面配置:', pageConfigCode.value)
    configLoaded.value = true
  } catch (err: any) {
    console.error('加载页面配置失败:', err)
    error.value = err.message || '加载失败'
    configLoaded.value = true
  }
}

// 初始化查询表单
function initQueryForm() {
  if (!pageConfig.value?.query?.fields) return
  pageConfig.value.query.fields.forEach(field => {
    queryForm[field.field] = field.defaultValue || undefined
  })
}

// 生成模拟数据
function generateMockData() {
  if (!pageConfig.value?.table?.columns) return
  const mockData: any[] = []
  for (let i = 1; i <= 15; i++) {
    const row: any = { id: `${i}`, key: `${i}` }
    pageConfig.value.table.columns.forEach(col => {
      row[col.field] = `${col.title}-${i}`
    })
    mockData.push(row)
  }
  dataSource.value = mockData
  pagination.total = mockData.length
}

// 查询
function handleSearch() {
  pagination.current = 1
  loadData()
}

// 重置
function handleReset() {
  Object.keys(queryForm).forEach(key => { queryForm[key] = undefined })
  handleSearch()
}

// 加载数据
async function loadData() {
  if (props.mockMode) {
    generateMockData()
    return
  }
  loading.value = true
  try {
    // TODO: 从后端API加载数据
  } catch (err: any) {
    message.error('加载数据失败')
  } finally {
    loading.value = false
  }
}

// 表格变化
function handleTableChange(pag: any) {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  loadData()
}

// 新增
function handleAdd() {
  formTitle.value = '新增'
  Object.keys(formData).forEach(key => { formData[key] = undefined })
  if (pageConfig.value?.form?.fields) {
    pageConfig.value.form.fields.forEach(f => {
      formData[f.field] = f.defaultValue ?? undefined
    })
  }
  formVisible.value = true
}

// 编辑
function handleEdit(record: any) {
  formTitle.value = '编辑'
  Object.assign(formData, record)
  formVisible.value = true
}

// 删除
function handleDelete(record: any) {
  Modal.confirm({
    title: '确认删除',
    content: '确定要删除这条记录吗？',
    onOk: () => {
      message.success('删除成功')
      loadData()
    }
  })
}

// 保存
async function handleSave() {
  try {
    await formRef.value?.validate()
  } catch (e) {
    message.warning('请检查表单填写')
    return
  }

  saving.value = true
  try {
    // TODO: 调用后端API保存
    message.success('保存成功')
    formVisible.value = false
    loadData()
  } catch (err: any) {
    message.error('保存失败')
  } finally {
    saving.value = false
  }
}

function reload() {
  configLoaded.value = false
  error.value = null
  loadPageConfig()
}

onMounted(() => {
  loadPageConfig()
})

watch(pageConfigCode, () => {
  configLoaded.value = false
  loadPageConfig()
})

watch(() => props.config, (newConfig) => {
  if (newConfig) {
    pageConfig.value = newConfig
    configLoaded.value = true
    initQueryForm()
    if (props.mockMode) generateMockData()
  }
}, { deep: true })
</script>

<template>
  <div class="dynamic-workbench-page">
    <div v-if="!configLoaded" class="loading-container">
      <Spin size="large" />
      <p>加载配置中...</p>
    </div>

    <div v-else-if="pageConfig" class="page-content">
      <!-- 查询区域 -->
      <Card v-if="pageConfig.query?.fields?.length" size="small" style="margin-bottom: 16px">
        <Form layout="inline">
          <Row :gutter="16" style="width: 100%">
            <Col v-for="field in pageConfig.query.fields" :key="field.field" :span="6">
              <FormItem :label="field.label">
                <Input
                  v-if="field.component === 'a-input' || !field.component"
                  v-model:value="queryForm[field.field]"
                  :placeholder="`请输入${field.label}`"
                  allow-clear
                />
                <Select
                  v-else-if="field.component === 'a-select'"
                  v-model:value="queryForm[field.field]"
                  :placeholder="`请选择${field.label}`"
                  :options="field.options"
                  allow-clear
                  style="width: 100%"
                />
              </FormItem>
            </Col>
            <Col :span="6">
              <Space :size="8">
                <Button type="primary" @click="handleSearch">
                  <template #icon><IconifyIcon icon="ant-design:search-outlined" /></template>
                  查询
                </Button>
                <Button @click="handleReset">
                  <template #icon><IconifyIcon icon="ant-design:reload-outlined" /></template>
                  重置
                </Button>
              </Space>
            </Col>
          </Row>
        </Form>
      </Card>

      <!-- 数据表格 -->
      <Card size="small">
        <template #title>
          <Space :size="8">
            <Button type="primary" @click="handleAdd">
              <template #icon><IconifyIcon icon="ant-design:plus-outlined" /></template>
              新增
            </Button>
          </Space>
        </template>

        <Table
          :columns="tableColumns"
          :data-source="dataSource"
          :loading="loading"
          :pagination="pagination"
          :row-selection="{ selectedRowKeys, onChange: (keys: any) => selectedRowKeys = keys }"
          row-key="id"
          size="small"
          @change="handleTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'action'">
              <Space :size="4">
                <Button type="link" size="small" @click="handleEdit(record)">
                  <template #icon><IconifyIcon icon="ant-design:edit-outlined" /></template>
                  编辑
                </Button>
                <Button type="link" size="small" danger @click="handleDelete(record)">
                  <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
                  删除
                </Button>
              </Space>
            </template>
          </template>
        </Table>
      </Card>

      <!-- 编辑抽屉 -->
      <Drawer
        v-model:open="formVisible"
        :title="formTitle"
        width="500"
        :footer-style="{ textAlign: 'right' }"
      >
        <Form
          ref="formRef"
          :model="formData"
          :label-col="{ span: 6 }"
          :wrapper-col="{ span: 18 }"
        >
          <FormItem
            v-for="field in pageConfig.form?.fields || []"
            :key="field.field"
            :label="field.label"
            :name="field.field"
            :rules="field.required ? [{ required: true, message: `请输入${field.label}` }] : undefined"
          >
            <Input
              v-if="field.component === 'a-input' || !field.component"
              v-model:value="formData[field.field]"
              :placeholder="`请输入${field.label}`"
            />
            <Select
              v-else-if="field.component === 'a-select'"
              v-model:value="formData[field.field]"
              :placeholder="`请选择${field.label}`"
              :options="field.options"
              style="width: 100%"
            />
            <DatePicker
              v-else-if="field.component === 'a-date-picker'"
              v-model:value="formData[field.field]"
              style="width: 100%"
            />
          </FormItem>
        </Form>
        <template #footer>
          <Space :size="8">
            <Button @click="formVisible = false">取消</Button>
            <Button type="primary" :loading="saving" @click="handleSave">保存</Button>
          </Space>
        </template>
      </Drawer>
    </div>

    <div v-else class="error-container">
      <Result
        status="warning"
        title="配置加载失败"
        :sub-title="error || '请检查页面配置是否存在'"
      >
        <template #extra>
          <Button type="primary" @click="reload">重新加载</Button>
        </template>
      </Result>
    </div>
  </div>
</template>

<style scoped>
.dynamic-workbench-page {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 300px;
  color: #666;
}

.loading-container p {
  margin-top: 16px;
}

.error-container {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 300px;
}

.page-content {
  flex: 1;
  padding: 16px;
  overflow: auto;
}
</style>
