<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 数据源管理
 * 管理低代码平台的数据源配置
 */
import { ref, reactive, onMounted } from 'vue'
import { Page } from '@vben/common-ui'
import { message, Modal } from 'ant-design-vue'

defineOptions({ name: 'CmLowcodeDatasource' })

// 数据源列表
const datasourceList = ref<any[]>([])
const loading = ref(false)

// 表单
const formVisible = ref(false)
const formLoading = ref(false)
const formData = reactive({
  id: '',
  name: '',
  code: '',
  type: 'mysql',
  host: '',
  port: 3306,
  database: '',
  username: '',
  password: '',
  status: 1,
  remark: '',
})

// 数据源类型
const datasourceTypes = [
  { value: 'mysql', label: 'MySQL', icon: '🐬' },
  { value: 'postgresql', label: 'PostgreSQL', icon: '🐘' },
  { value: 'oracle', label: 'Oracle', icon: '🔶' },
  { value: 'sqlserver', label: 'SQL Server', icon: '🔷' },
  { value: 'dm', label: '达梦', icon: '📊' },
  { value: 'kingbase', label: '人大金仓', icon: '👑' },
]

// 表格列
const columns = [
  { title: '数据源名称', dataIndex: 'name', width: 150 },
  { title: '编码', dataIndex: 'code', width: 120 },
  { title: '类型', dataIndex: 'type', width: 100 },
  { title: '主机', dataIndex: 'host', width: 150 },
  { title: '端口', dataIndex: 'port', width: 80 },
  { title: '数据库', dataIndex: 'database', width: 120 },
  { title: '状态', dataIndex: 'status', width: 80 },
  { title: '创建时间', dataIndex: 'createTime', width: 160 },
  { title: '操作', key: 'action', width: 180, fixed: 'right' },
]

onMounted(() => {
  loadData()
})

// 加载数据
async function loadData() {
  loading.value = true
  try {
    // 模拟数据
    datasourceList.value = [
      {
        id: '1',
        name: '主数据源',
        code: 'master',
        type: 'mysql',
        host: 'localhost',
        port: 3306,
        database: 'coomeng_db',
        username: 'root',
        status: 1,
        createTime: '2024-01-15 10:00:00',
      },
      {
        id: '2',
        name: '从数据源',
        code: 'slave',
        type: 'mysql',
        host: '192.168.1.100',
        port: 3306,
        database: 'coomeng_db_slave',
        username: 'readonly',
        status: 1,
        createTime: '2024-01-16 14:30:00',
      },
    ]
  } finally {
    loading.value = false
  }
}

// 新建
function handleCreate() {
  Object.assign(formData, {
    id: '',
    name: '',
    code: '',
    type: 'mysql',
    host: '',
    port: 3306,
    database: '',
    username: '',
    password: '',
    status: 1,
    remark: '',
  })
  formVisible.value = true
}

// 编辑
function handleEdit(record: any) {
  Object.assign(formData, record)
  formVisible.value = true
}

// 删除
function handleDelete(record: any) {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除数据源 "${record.name}" 吗？`,
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      message.success('删除成功')
      loadData()
    },
  })
}

// 测试连接
async function handleTestConnection(record?: any) {
  const target = record || formData
  message.loading('测试连接中...')
  setTimeout(() => {
    message.destroy()
    message.success(`数据源 "${target.name || '新数据源'}" 连接成功`)
  }, 1000)
}

// 保存
async function handleSave() {
  if (!formData.name || !formData.code) {
    message.warning('请填写数据源名称和编码')
    return
  }
  formLoading.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 500))
    message.success(formData.id ? '更新成功' : '创建成功')
    formVisible.value = false
    loadData()
  } finally {
    formLoading.value = false
  }
}

// 获取类型标签
function getTypeLabel(type: string) {
  return datasourceTypes.find(t => t.value === type)?.label || type
}

function getTypeIcon(type: string) {
  return datasourceTypes.find(t => t.value === type)?.icon || '📁'
}
</script>

<template>
  <Page
    title="数据源管理"
    description="管理低代码平台的数据库连接配置"
  >
    <!-- 工具栏 -->
    <div class="toolbar mb-4">
      <a-space :size="8">
        <a-button type="primary" @click="handleCreate">
          <template #icon><span>➕</span></template>
          新建数据源
        </a-button>
        <a-button @click="loadData">
          <template #icon><span>🔄</span></template>
          刷新
        </a-button>
      </a-space>
    </div>

    <!-- 数据源列表 -->
    <a-card :bordered="false">
      <a-table
        :columns="columns"
        :data-source="datasourceList"
        :loading="loading"
        row-key="id"
        :pagination="false"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'type'">
            <span>{{ getTypeIcon(record.type) }} {{ getTypeLabel(record.type) }}</span>
          </template>
          <template v-else-if="column.dataIndex === 'status'">
            <a-tag :color="record.status === 1 ? 'success' : 'error'">
              {{ record.status === 1 ? '启用' : '禁用' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="4">
              <a-button type="link" size="small" @click="handleTestConnection(record)">
                测试
              </a-button>
              <a-button type="link" size="small" @click="handleEdit(record)">
                编辑
              </a-button>
              <a-button type="link" size="small" danger @click="handleDelete(record)">
                删除
              </a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 表单弹窗 -->
    <a-modal
      v-model:open="formVisible"
      :title="formData.id ? '编辑数据源' : '新建数据源'"
      width="600px"
      :confirm-loading="formLoading"
      @ok="handleSave"
    >
      <a-form :model="formData" layout="vertical">
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="数据源名称" required>
              <a-input v-model:value="formData.name" placeholder="请输入名称" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="编码" required>
              <a-input v-model:value="formData.code" placeholder="唯一标识" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="数据库类型">
          <a-select v-model:value="formData.type">
            <a-select-option v-for="item in datasourceTypes" :key="item.value" :value="item.value">
              {{ item.icon }} {{ item.label }}
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-row :gutter="16">
          <a-col :span="16">
            <a-form-item label="主机地址">
              <a-input v-model:value="formData.host" placeholder="localhost 或 IP" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="端口">
              <a-input-number v-model:value="formData.port" :min="1" :max="65535" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="数据库名">
          <a-input v-model:value="formData.database" placeholder="数据库名称" />
        </a-form-item>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="用户名">
              <a-input v-model:value="formData.username" placeholder="用户名" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="密码">
              <a-input-password v-model:value="formData.password" placeholder="密码" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="状态">
          <a-switch v-model:checked="formData.status" :checked-value="1" :un-checked-value="0" checked-children="启用" un-checked-children="禁用" />
        </a-form-item>
        <a-form-item label="备注">
          <a-textarea v-model:value="formData.remark" :rows="2" placeholder="备注信息" />
        </a-form-item>
        <a-form-item>
          <a-button @click="handleTestConnection()">测试连接</a-button>
        </a-form-item>
      </a-form>
    </a-modal>
  </Page>
</template>

<style scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.mb-4 {
  margin-bottom: 16px;
}
</style>
