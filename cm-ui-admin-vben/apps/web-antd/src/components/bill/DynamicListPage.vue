<script lang="ts" setup>
/**
 * 动态列表页生成器
 * 根据页面配置自动渲染列表页
 * 从 MG-A 系统迁移，适配 Ant Design Vue
 */
import { ref, computed, onMounted, watch, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Spin, Result, Button, Card, Table, Form, FormItem, Input, Select, DatePicker, Space, Row, Col, Modal, message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import type { ListConfig, FieldConfig } from '../enhanced-config'

defineOptions({ name: 'DynamicListPage' })

const props = defineProps({
  configCode: {
    type: String,
    default: ''
  },
  config: {
    type: Object as () => ListConfig | null,
    default: null
  },
  mockMode: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['add', 'edit', 'delete', 'export'])
const route = useRoute()
const router = useRouter()

const pageConfigCode = computed(() => {
  return props.configCode || (route.meta?.pageConfig as string) || ''
})

const pageConfig = ref<ListConfig | null>(null)
const configLoaded = ref(false)
const error = ref<string | null>(null)

// 列表数据
const loading = ref(false)
const dataSource = ref<any[]>([])
const selectedRowKeys = ref<string[]>([])
const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (total: number) => `共 ${total} 条`
})

// 查询表单
const queryForm = reactive<Record<string, any>>({})

// 表格列配置
const tableColumns = computed(() => {
  if (!pageConfig.value?.columns) return []
  return [
    ...pageConfig.value.columns.map(col => ({
      title: col.title,
      dataIndex: col.field,
      key: col.field,
      width: col.width,
      fixed: col.fixed,
      sorter: col.sortable,
      align: col.align || 'left'
    })),
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right'
    }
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
    // TODO: 从后端API加载配置
    // const res = await request.get('/api/config/list/' + pageConfigCode.value)
    // pageConfig.value = res.data
    configLoaded.value = true
  } catch (err: any) {
    console.error('加载页面配置失败:', err)
    error.value = err.message || '加载失败'
    configLoaded.value = true
  }
}

// 初始化查询表单
function initQueryForm() {
  if (!pageConfig.value?.queryFields) return
  pageConfig.value.queryFields.forEach(field => {
    queryForm[field.field] = field.defaultValue || undefined
  })
}

// 生成模拟数据
function generateMockData() {
  if (!pageConfig.value?.columns) return
  const mockData: any[] = []
  for (let i = 1; i <= 20; i++) {
    const row: any = { id: `${i}`, key: `${i}` }
    pageConfig.value.columns.forEach(col => {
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
  Object.keys(queryForm).forEach(key => {
    queryForm[key] = undefined
  })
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
    // const res = await request.post('/api/data/list', {
    //   ...queryForm,
    //   page: pagination.current,
    //   pageSize: pagination.pageSize
    // })
    // dataSource.value = res.data.list
    // pagination.total = res.data.total
  } catch (err: any) {
    message.error('加载数据失败: ' + err.message)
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

// 选择变化
function handleSelectChange(keys: string[]) {
  selectedRowKeys.value = keys
}

// 新增
function handleAdd() {
  emit('add')
}

// 编辑
function handleEdit(record: any) {
  emit('edit', record)
}

// 删除
function handleDelete(record: any) {
  Modal.confirm({
    title: '确认删除',
    content: '确定要删除这条记录吗？',
    onOk: () => {
      emit('delete', record)
      message.success('删除成功')
    }
  })
}

// 批量删除
function handleBatchDelete() {
  if (selectedRowKeys.value.length === 0) {
    message.warning('请选择要删除的记录')
    return
  }
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除选中的 ${selectedRowKeys.value.length} 条记录吗？`,
    onOk: () => {
      emit('delete', selectedRowKeys.value)
      selectedRowKeys.value = []
      message.success('删除成功')
    }
  })
}

// 导出
function handleExport() {
  emit('export', queryForm)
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
  <div class="dynamic-list-page">
    <div v-if="!configLoaded" class="loading-container">
      <Spin size="large" />
      <p>加载配置中...</p>
    </div>

    <div v-else-if="pageConfig" class="page-content">
      <!-- 查询区域 -->
      <Card v-if="pageConfig.queryFields && pageConfig.queryFields.length > 0" size="small" style="margin-bottom: 16px">
        <Form layout="inline">
          <Row :gutter="16" style="width: 100%">
            <Col v-for="field in pageConfig.queryFields" :key="field.field" :span="6">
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
                <DatePicker
                  v-else-if="field.component === 'a-date-picker'"
                  v-model:value="queryForm[field.field]"
                  :placeholder="`请选择${field.label}`"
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

      <!-- 工具栏 -->
      <Card size="small">
        <template #title>
          <Space :size="8">
            <Button v-if="pageConfig.toolbar?.showAdd !== false" type="primary" @click="handleAdd">
              <template #icon><IconifyIcon icon="ant-design:plus-outlined" /></template>
              新增
            </Button>
            <Button v-if="pageConfig.toolbar?.showDelete !== false" danger :disabled="selectedRowKeys.length === 0" @click="handleBatchDelete">
              <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
              批量删除
            </Button>
            <Button v-if="pageConfig.toolbar?.showExport" @click="handleExport">
              <template #icon><IconifyIcon icon="ant-design:export-outlined" /></template>
              导出
            </Button>
          </Space>
        </template>

        <!-- 数据表格 -->
        <Table
          :columns="tableColumns"
          :data-source="dataSource"
          :loading="loading"
          :pagination="pagination"
          :row-selection="{ selectedRowKeys, onChange: handleSelectChange }"
          row-key="id"
          size="small"
          @change="handleTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'action'">
              <Space :size="4">
                <Button v-if="pageConfig.toolbar?.showEdit !== false" type="link" size="small" @click="handleEdit(record)">
                  <template #icon><IconifyIcon icon="ant-design:edit-outlined" /></template>
                  编辑
                </Button>
                <Button v-if="pageConfig.toolbar?.showDelete !== false" type="link" size="small" danger @click="handleDelete(record)">
                  <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
                  删除
                </Button>
              </Space>
            </template>
          </template>
        </Table>
      </Card>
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
.dynamic-list-page {
  height: 100%;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 300px;
  color: #999;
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
  height: 100%;
  padding: 16px;
}
</style>
