<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 业务数据源管理
 * 管理低代码平台的业务数据源配置（按模块分组）
 */
import { ref, reactive, onMounted, computed } from 'vue'
import { Page } from '@vben/common-ui'
import { IconifyIcon } from '@vben/icons'
import { getDictOptions, getDictLabel } from '@vben/hooks'
import { message, Modal } from 'ant-design-vue'

import {
  getBusinessDatasourceList,
  createBusinessDatasource,
  updateBusinessDatasource,
  deleteBusinessDatasource,
  type BusinessDatasourceVO,
  type BusinessDatasourceSaveParams,
} from '#/api/cm-lowcode/businessDatasource'

defineOptions({ name: 'CmLowcodeBusinessDatasource' })

// 模块选项（从 dict_module 字典加载）
const moduleOptions = computed(() => getDictOptions('dict_module'))

// 表格数据
const tableData = ref<BusinessDatasourceVO[]>([])
const loading = ref(false)

// 搜索
const searchModule = ref<string | undefined>(undefined)

// 过滤后的表格数据
const filteredData = computed(() => {
  if (!searchModule.value) return tableData.value
  return tableData.value.filter(item => item.module === searchModule.value)
})

// 表格列
const columns = [
  { title: '所属模块', dataIndex: 'module', width: 120 },
  { title: '唯一标识', dataIndex: 'key', width: 130 },
  { title: '显示名称', dataIndex: 'name', width: 120 },
  { title: '分组', dataIndex: 'groupName', width: 120 },
  { title: 'API路径', dataIndex: 'apiUrl', width: 250 },
  { title: '标签字段', dataIndex: 'labelField', width: 100 },
  { title: '值字段', dataIndex: 'valueField', width: 100 },
  { title: '状态', dataIndex: 'status', width: 80 },
  { title: '排序', dataIndex: 'sort', width: 70 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' as const },
]

// 弹窗
const formVisible = ref(false)
const formTitle = ref('新建业务数据源')
const formLoading = ref(false)
const formData = reactive<BusinessDatasourceSaveParams>({
  id: undefined,
  module: '',
  key: '',
  name: '',
  groupName: '',
  apiUrl: '',
  labelField: 'name',
  valueField: 'id',
  status: 1,
  sort: 0,
  remark: '',
})

onMounted(() => {
  loadData()
})

async function loadData() {
  loading.value = true
  try {
    tableData.value = await getBusinessDatasourceList()
  } catch (e: any) {
    console.error('加载业务数据源失败:', e)
  } finally {
    loading.value = false
  }
}

function handleCreate() {
  formTitle.value = '新建业务数据源'
  resetForm()
  formVisible.value = true
}

function handleEdit(record: BusinessDatasourceVO) {
  formTitle.value = '编辑业务数据源'
  Object.assign(formData, {
    id: record.id,
    module: record.module,
    key: record.key,
    name: record.name,
    groupName: record.groupName || '',
    apiUrl: record.apiUrl,
    labelField: record.labelField,
    valueField: record.valueField,
    status: record.status,
    sort: record.sort,
    remark: record.remark || '',
  })
  formVisible.value = true
}

function handleDelete(record: BusinessDatasourceVO) {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除业务数据源「${record.name}」吗？`,
    onOk: async () => {
      await deleteBusinessDatasource(record.id)
      message.success('删除成功')
      await loadData()
    },
  })
}

async function handleSubmit() {
  // 基础校验
  if (!formData.module) return message.warning('请选择所属模块')
  if (!formData.key) return message.warning('请输入唯一标识')
  if (!formData.name) return message.warning('请输入显示名称')
  if (!formData.apiUrl) return message.warning('请输入API路径')
  if (!formData.labelField) return message.warning('请输入标签字段')
  if (!formData.valueField) return message.warning('请输入值字段')

  formLoading.value = true
  try {
    if (formData.id) {
      await updateBusinessDatasource(formData)
      message.success('更新成功')
    } else {
      await createBusinessDatasource(formData)
      message.success('创建成功')
    }
    formVisible.value = false
    await loadData()
  } catch (e: any) {
    message.error(e?.message || '操作失败')
  } finally {
    formLoading.value = false
  }
}

function resetForm() {
  Object.assign(formData, {
    id: undefined,
    module: '',
    key: '',
    name: '',
    groupName: '',
    apiUrl: '',
    labelField: 'name',
    valueField: 'id',
    status: 1,
    sort: 0,
    remark: '',
  })
}

function getModuleLabel(moduleValue: string) {
  return getDictLabel('dict_module', moduleValue) || moduleValue
}
</script>

<template>
  <Page
    title="业务数据源管理"
    description="管理低代码平台可用的业务数据源，按模块分组配置"
  >
    <!-- 搜索区域 -->
    <a-card :bordered="false" class="mb-4">
      <a-form layout="inline">
        <a-form-item label="所属模块">
          <a-select
            v-model:value="searchModule"
            placeholder="全部模块"
            allow-clear
            style="width: 160px"
            :options="moduleOptions"
          />
        </a-form-item>
        <a-form-item>
          <a-button type="primary" @click="loadData">刷新</a-button>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- 表格区域 -->
    <a-card :bordered="false">
      <template #title>
        <a-space :size="8">
          <a-button type="primary" @click="handleCreate">
            <template #icon><IconifyIcon icon="lucide:plus" /></template>
            新建数据源
          </a-button>
        </a-space>
      </template>

      <a-table
        :columns="columns"
        :data-source="filteredData"
        :loading="loading"
        :pagination="{ pageSize: 20, showSizeChanger: true }"
        row-key="id"
        size="middle"
        :scroll="{ x: 1200 }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'module'">
            <a-tag color="blue">{{ getModuleLabel(record.module) }}</a-tag>
          </template>
          <template v-else-if="column.dataIndex === 'status'">
            <a-tag v-if="record.status === 1" color="success">启用</a-tag>
            <a-tag v-else color="default">禁用</a-tag>
          </template>
          <template v-else-if="column.dataIndex === 'apiUrl'">
            <a-typography-text code>{{ record.apiUrl }}</a-typography-text>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="4">
              <a-tooltip title="编辑">
                <a-button type="text" size="small" @click="handleEdit(record)">
                  <IconifyIcon icon="lucide:edit" />
                </a-button>
              </a-tooltip>
              <a-tooltip title="删除">
                <a-button type="text" size="small" danger @click="handleDelete(record)">
                  <IconifyIcon icon="lucide:trash-2" />
                </a-button>
              </a-tooltip>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 新建/编辑弹窗 -->
    <a-modal
      v-model:open="formVisible"
      :title="formTitle"
      width="600px"
      :confirm-loading="formLoading"
      @ok="handleSubmit"
    >
      <a-form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }" class="mt-4">
        <a-form-item label="所属模块" required>
          <a-select
            v-model:value="formData.module"
            placeholder="请选择所属模块"
            :options="moduleOptions"
          />
        </a-form-item>
        <a-form-item label="唯一标识" required>
          <a-input
            v-model:value="formData.key"
            placeholder="如 warehouse、customer"
            :disabled="!!formData.id"
          />
        </a-form-item>
        <a-form-item label="显示名称" required>
          <a-input v-model:value="formData.name" placeholder="如 仓库、客户" />
        </a-form-item>
        <a-form-item label="分组名称">
          <a-input v-model:value="formData.groupName" placeholder="如 库存管理、关联方管理" />
        </a-form-item>
        <a-form-item label="API路径" required>
          <a-input v-model:value="formData.apiUrl" placeholder="如 /cmge/warehouse/simple-list" />
        </a-form-item>
        <a-form-item label="标签字段" required>
          <a-input v-model:value="formData.labelField" placeholder="响应中用于显示标签的字段名" />
        </a-form-item>
        <a-form-item label="值字段" required>
          <a-input v-model:value="formData.valueField" placeholder="响应中用于取值的字段名" />
        </a-form-item>
        <a-form-item label="排序">
          <a-input-number v-model:value="formData.sort" :min="0" style="width: 100%" />
        </a-form-item>
        <a-form-item label="状态">
          <a-radio-group v-model:value="formData.status">
            <a-radio :value="1">启用</a-radio>
            <a-radio :value="0">禁用</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="备注">
          <a-textarea v-model:value="formData.remark" :rows="2" placeholder="备注信息" />
        </a-form-item>
      </a-form>
    </a-modal>
  </Page>
</template>

<style scoped>
.mb-4 {
  margin-bottom: 16px;
}
.mt-4 {
  margin-top: 16px;
}
</style>
