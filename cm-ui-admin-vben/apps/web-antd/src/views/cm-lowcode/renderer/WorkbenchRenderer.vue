<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 工作台渲染器
 * 根据 WorkbenchSchema 动态渲染工作台页面
 */
import { ref, reactive, computed, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import type { WorkbenchSchema } from '../shared/types/workbench'

defineOptions({ name: 'WorkbenchRenderer' })

const props = withDefaults(defineProps<{
  schema: WorkbenchSchema
  apiHandler?: {
    list?: (params: any) => Promise<{ list: any[]; total: number }>
    delete?: (id: string) => Promise<void>
    batchDelete?: (ids: string[]) => Promise<void>
  }
}>(), {
  apiHandler: () => ({}),
})

const emit = defineEmits<{
  (e: 'action', action: any, row?: any): void
  (e: 'refresh'): void
}>()

// 查询表单数据
const queryForm = reactive<Record<string, any>>({})

// 表格数据
const tableData = ref<any[]>([])
const loading = ref(false)
const pagination = reactive({
  current: 1,
  pageSize: props.schema.dataSource?.pageSize || 20,
  total: 0,
})

// 选中行
const selectedRowKeys = ref<string[]>([])

// 查询区域展开状态（暂未使用）
// const queryExpanded = ref(props.schema.query?.defaultExpand ?? false)

// 初始化查询表单默认值
onMounted(() => {
  initQueryForm()
  loadData()
})

function initQueryForm() {
  props.schema.query?.fields?.forEach(field => {
    if (field.defaultValue !== undefined) {
      if (field.defaultValueType === 'dynamic') {
        queryForm[field.field] = resolveDynamicValue(field.defaultValue)
      } else {
        queryForm[field.field] = field.defaultValue
      }
    } else {
      queryForm[field.field] = undefined
    }
  })
}

function resolveDynamicValue(value: string): any {
  const now = new Date()
  switch (value) {
    case '$currentUserId':
      return '1' // 实际应从用户上下文获取
    case '$currentUserName':
      return 'admin'
    case '$currentDeptId':
      return '100'
    case '{today}':
      return now.toISOString().split('T')[0]
    case '{now}':
      return now.toISOString()
    default:
      return value
  }
}

// 加载数据
async function loadData() {
  if (!props.apiHandler?.list) {
    console.warn('未配置 list API')
    return
  }

  loading.value = true
  try {
    const params = {
      ...queryForm,
      pageNo: pagination.current,
      pageSize: pagination.pageSize,
    }
    const result = await props.apiHandler.list(params)
    tableData.value = result.list || []
    pagination.total = result.total || 0
  } catch (error) {
    console.error('加载数据失败:', error)
    message.error('加载数据失败')
  } finally {
    loading.value = false
  }
}

// 查询
function handleQuery() {
  pagination.current = 1
  loadData()
}

// 重置
function handleReset() {
  Object.keys(queryForm).forEach(key => {
    queryForm[key] = undefined
  })
  initQueryForm()
  handleQuery()
}

// 分页变化
function handlePageChange(page: number, pageSize: number) {
  pagination.current = page
  pagination.pageSize = pageSize
  loadData()
}

// 选择变化
function handleSelectionChange(keys: string[]) {
  selectedRowKeys.value = keys
}

// 按钮点击
function handleButtonClick(button: any, row?: any) {
  if (button.confirm) {
    // 确认操作
    emit('action', button, row)
  } else {
    emit('action', button, row)
  }
}

// 刷新
function handleRefresh() {
  loadData()
  emit('refresh')
}

// 表格列配置
const tableColumns = computed(() => {
  const columns: any[] = []

  // 序号列
  if (props.schema.table?.showIndex) {
    columns.push({
      title: '序号',
      key: '_index',
      width: 60,
      align: 'center',
      customRender: ({ index }: any) => index + 1 + (pagination.current - 1) * pagination.pageSize,
    })
  }

  // 数据列
  props.schema.table?.columns?.forEach(col => {
    columns.push({
      title: col.title,
      dataIndex: col.field,
      key: col.key || col.field,
      width: col.width,
      fixed: col.fixed,
      align: col.align,
      ellipsis: col.ellipsis,
      sorter: col.sortable,
    })
  })

  // 操作列
  if (props.schema.actions?.row?.length) {
    columns.push({
      title: '操作',
      key: '_action',
      width: 150,
      fixed: 'right',
      align: 'center',
    })
  }

  return columns
})

// 可见查询字段
const visibleQueryFields = computed(() => {
  return props.schema.query?.fields?.filter(f => !f.hidden) || []
})
</script>

<template>
  <div class="workbench-renderer">
    <!-- 调试信息 -->
    <div v-if="!schema" class="debug-info" style="color: red; padding: 20px;">
      ⚠️ WorkbenchRenderer: schema prop is missing or undefined
    </div>

    <!-- 页面标题 -->
    <div v-if="schema?.basic?.title" class="workbench-header">
      <h3 class="workbench-title">{{ schema.basic.title }}</h3>
      <p v-if="schema.basic.description" class="workbench-desc">{{ schema.basic.description }}</p>
    </div>

    <!-- 提示信息 -->
    <a-alert v-if="schema.basic?.tips" :message="schema.basic.tips" type="info" show-icon class="mb-4" />

    <!-- 查询区域 -->
    <a-card v-if="visibleQueryFields.length" :bordered="false" class="query-card mb-4">
      <a-form layout="inline" :model="queryForm">
        <a-row :gutter="16" style="width: 100%">
          <a-col
            v-for="field in visibleQueryFields"
            :key="field.key"
            :span="field.span || 6"
          >
            <a-form-item :label="field.label">
              <!-- 输入框 -->
              <a-input
                v-if="field.type === 'input'"
                v-model:value="queryForm[field.field]"
                :placeholder="field.placeholder || `请输入${field.label}`"
                :disabled="field.disabled"
                allow-clear
              />
              <!-- 下拉选择 -->
              <a-select
                v-else-if="field.type === 'select'"
                v-model:value="queryForm[field.field]"
                :placeholder="field.placeholder || `请选择${field.label}`"
                :options="field.options"
                :disabled="field.disabled"
                allow-clear
                style="width: 100%"
              />
              <!-- 日期范围 -->
              <a-range-picker
                v-else-if="field.type === 'dateRange'"
                v-model:value="queryForm[field.field]"
                :disabled="field.disabled"
                style="width: 100%"
              />
              <!-- 日期 -->
              <a-date-picker
                v-else-if="field.type === 'date'"
                v-model:value="queryForm[field.field]"
                :disabled="field.disabled"
                style="width: 100%"
              />
              <!-- 数字 -->
              <a-input-number
                v-else-if="field.type === 'number'"
                v-model:value="queryForm[field.field]"
                :placeholder="field.placeholder"
                :disabled="field.disabled"
                style="width: 100%"
              />
              <!-- 默认输入框 -->
              <a-input
                v-else
                v-model:value="queryForm[field.field]"
                :placeholder="field.placeholder"
                :disabled="field.disabled"
                allow-clear
              />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item>
              <a-space :size="8">
                <a-button type="primary" @click="handleQuery">查询</a-button>
                <a-button @click="handleReset">重置</a-button>
              </a-space>
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-card>

    <!-- 工具栏 -->
    <div class="toolbar mb-4">
      <a-space :size="8">
        <a-button
          v-for="btn in schema.actions?.toolbar"
          :key="btn.key"
          :type="btn.type === 'create' ? 'primary' : 'default'"
          :danger="btn.type === 'delete'"
          @click="handleButtonClick(btn)"
        >
          {{ btn.label }}
        </a-button>
      </a-space>
      <a-space v-if="schema.basic?.showRefresh" :size="8">
        <a-button @click="handleRefresh">刷新</a-button>
      </a-space>
    </div>

    <!-- 表格 -->
    <a-card :bordered="false">
      <a-table
        :columns="tableColumns"
        :data-source="tableData"
        :loading="loading"
        :row-key="schema.table?.rowKey || 'id'"
        :row-selection="schema.table?.showSelection ? {
          selectedRowKeys,
          onChange: handleSelectionChange
        } : undefined"
        :pagination="{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total: number) => `共 ${total} 条`,
          onChange: handlePageChange,
        }"
        :stripe="schema.table?.stripe"
        :bordered="schema.table?.border"
        size="middle"
      >
        <!-- 操作列 -->
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === '_action'">
            <a-space :size="4">
              <a-button
                v-for="btn in schema.actions?.row"
                :key="btn.key"
                type="link"
                size="small"
                :danger="btn.type === 'delete'"
                @click="handleButtonClick(btn, record)"
              >
                {{ btn.label }}
              </a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<style scoped>
.workbench-renderer {
  padding: 0;
}

.workbench-header {
  margin-bottom: 16px;
}

.workbench-title {
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 8px 0;
}

.workbench-desc {
  color: #666;
  margin: 0;
}

.query-card {
  background: #fafafa;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.mb-4 {
  margin-bottom: 16px;
}
</style>
