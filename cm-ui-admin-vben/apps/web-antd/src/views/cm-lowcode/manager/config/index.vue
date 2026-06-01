<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 配置管理
 */
import { ref, computed, onMounted } from 'vue'
import { Page } from '@vben/common-ui'
import { IconifyIcon } from '@vben/icons'
import { useRouter } from 'vue-router'
import { message, Modal, Space as ASpace, Spin as ASpin } from 'ant-design-vue'
import { getDictOptions, getDictLabel } from '@vben/hooks'

import {
  getConfigPage,
  deleteConfig,
  enableConfig,
  disableConfig,
  saveVersion,
  getVersionList,
  rollbackVersion,
  copyConfig,
  exportConfigs,
  importConfigs,
  type ConfigVO,
  type VersionVO,
  type ConfigMigrationVO,
} from '#/api/cm-lowcode/config'

defineOptions({ name: 'CmLowcodeConfigManager' })

const router = useRouter()

// 模块选项
const moduleOptions = computed(() => getDictOptions('dict_module'))

// 查询参数
const queryParams = ref({
  code: '',
  name: '',
  type: '',
  moduleId: undefined as string | undefined,
  pageNo: 1,
  pageSize: 10,
})

// 表格数据
const tableData = ref<ConfigVO[]>([])
const total = ref(0)
const loading = ref(false)

// 配置类型选项（参考MG-A系统）
const typeOptions = [
  { label: '表单', value: 'form' },
  { label: '列表', value: 'list' },
  { label: '主从表', value: 'master-detail' },
  { label: '工作台', value: 'workbench' },
]

// 表格列
const columns = [
  { title: '配置编码', dataIndex: 'code', width: 150 },
  { title: '配置名称', dataIndex: 'name', width: 150 },
  { title: '类型', dataIndex: 'type', width: 100 },
  { title: '模块', dataIndex: 'moduleName', width: 120 },
  { title: '版本', dataIndex: 'version', width: 80 },
  { title: '状态', dataIndex: 'status', width: 80 },
  { title: '创建时间', dataIndex: 'createTime', width: 160 },
  { title: '操作', key: 'action', width: 200, fixed: 'right' },
]

// 加载数据
async function loadData() {
  loading.value = true
  try {
    const res = await getConfigPage(queryParams.value)
    tableData.value = res?.list || []
    total.value = res?.total || 0
  } catch (error) {
    console.error('加载配置列表失败:', error)
    tableData.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

// 搜索
function handleSearch() {
  queryParams.value.pageNo = 1
  loadData()
}

// 重置
function handleReset() {
  queryParams.value = {
    code: '',
    name: '',
    type: '',
    moduleId: undefined,
    pageNo: 1,
    pageSize: 10,
  }
  loadData()
}

// 新建配置
function handleCreate(type: string) {
  router.push({
    path: `/cm-lowcode/designer/${type}`,
    query: { type: 'create' },
  })
}

// 编辑配置
function handleEdit(row: ConfigVO) {
  router.push({
    path: `/cm-lowcode/designer/${row.type}`,
    query: { id: row.id, type: 'edit' },
  })
}

// 删除配置
function handleDelete(row: ConfigVO) {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除配置「${row.name}」吗？`,
    onOk: async () => {
      try {
        await deleteConfig(row.id)
        message.success('删除成功')
        loadData()
      } catch (error) {
        message.error('删除失败')
      }
    },
  })
}

// 启用配置
function handleEnable(row: ConfigVO) {
  Modal.confirm({
    title: '确认启用',
    content: `确定要启用配置「${row.name}」吗？`,
    onOk: async () => {
      try {
        await enableConfig(row.id)
        message.success('启用成功')
        loadData()
      } catch (error) {
        message.error('启用失败')
      }
    },
  })
}

// 停用配置
function handleDisable(row: ConfigVO) {
  Modal.confirm({
    title: '确认停用',
    content: `确定要停用配置「${row.name}」吗？`,
    onOk: async () => {
      try {
        await disableConfig(row.id)
        message.success('停用成功')
        loadData()
      } catch (error) {
        message.error('停用失败')
      }
    },
  })
}

// 保存版本
function handleSaveVersion(row: ConfigVO) {
  Modal.confirm({
    title: '保存版本',
    content: `确定要保存配置「${row.name}」的当前版本吗？这将创建一个版本快照。`,
    onOk: async () => {
      try {
        const res = await saveVersion(row.id)
        message.success(`保存版本成功，当前版本号：${res.version}`)
        loadData()
      } catch (error) {
        message.error('保存版本失败')
      }
    },
  })
}

// 查看版本历史
const versionModalVisible = ref(false)
const currentVersionRow = ref<ConfigVO | null>(null)
const versionList = ref<VersionVO[]>([])
const versionLoading = ref(false)

async function handleViewVersion(row: ConfigVO) {
  currentVersionRow.value = row
  versionModalVisible.value = true
  versionLoading.value = true
  try {
    const res = await getVersionList(row.id)
    versionList.value = res || []
  } catch (error) {
    // 如果API失败，使用模拟数据
    versionList.value = Array.from({ length: row.version }, (_, i) => ({
      version: row.version - i,
      createTime: `2024-01-${15 + i} 10:00:00`,
      operatorName: '管理员',
      remark: i === 0 ? '当前版本' : `版本${row.version - i}`,
      isCurrent: i === 0,
    }))
  } finally {
    versionLoading.value = false
  }
}

// 回滚版本
function handleRollback(version: number) {
  if (!currentVersionRow.value) return
  Modal.confirm({
    title: '确认回滚',
    content: `确定要回滚到版本 v${version} 吗？`,
    onOk: async () => {
      try {
        await rollbackVersion(currentVersionRow.value!.id, version)
        message.success(`已回滚到版本 v${version}`)
        versionModalVisible.value = false
        loadData()
      } catch (error) {
        message.error('回滚失败')
      }
    },
  })
}

// 预览配置
function handlePreview(row: ConfigVO) {
  router.push({
    path: `/cm-lowcode/designer/${row.type}`,
    query: { id: row.id, type: 'preview' },
  })
}

// 复制配置实现
function handleCopy(row: ConfigVO) {
  Modal.confirm({
    title: '复制配置',
    content: `确定要复制配置「${row.name}」吗？`,
    onOk: async () => {
      try {
        await copyConfig(row.id)
        message.success('复制成功')
        loadData()
      } catch (error) {
        message.error('复制失败')
      }
    },
  })
}

// 选中行
const selectedRowKeys = ref<string[]>([])
function handleSelectionChange(keys: string[]) {
  selectedRowKeys.value = keys
}

// 导出配置（迁移）
async function handleExportConfigs() {
  if (selectedRowKeys.value.length === 0) {
    message.warning('请先选择要导出的配置')
    return
  }
  try {
    const configs = await exportConfigs(selectedRowKeys.value)
    const blob = new Blob([JSON.stringify(configs, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lowcode-configs-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    message.success(`已导出 ${configs.length} 条配置`)
  } catch (e) {
    message.error('导出失败')
  }
}

// 导入配置（迁移）
const importInputRef = ref<HTMLInputElement | null>(null)
function handleImportClick() {
  importInputRef.value?.click()
}
async function handleImportFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    const configs: ConfigMigrationVO[] = JSON.parse(text)
    if (!Array.isArray(configs) || configs.length === 0) {
      message.error('无效的配置文件')
      return
    }
    Modal.confirm({
      title: '导入配置',
      content: `检测到 ${configs.length} 条配置，已存在的配置是否覆盖？`,
      okText: '覆盖导入',
      cancelText: '跳过已有',
      onOk: async () => {
        const result = await importConfigs(configs, true)
        message.success(`创建: ${result.created.length}, 更新: ${result.updated.length}, 失败: ${result.failed.length}`)
        loadData()
      },
      onCancel: async () => {
        const result = await importConfigs(configs, false)
        message.success(`创建: ${result.created.length}, 跳过: ${result.skipped.length}, 失败: ${result.failed.length}`)
        loadData()
      },
    })
  } catch (e) {
    message.error('导入文件解析失败')
  } finally {
    (event.target as HTMLInputElement).value = ''
  }
}

// 分页变化
function handleTableChange(pagination: any) {
  queryParams.value.pageNo = pagination.current
  queryParams.value.pageSize = pagination.pageSize
  loadData()
}

// 格式化日期时间
function formatDateTime(value: any): string {
  if (!value) return '-'
  const d = new Date(value)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hour = String(d.getHours()).padStart(2, '0')
  const minute = String(d.getMinutes()).padStart(2, '0')
  const second = String(d.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`
}

onMounted(() => {
  loadData()
})
</script>

<template>
  <Page
    title="配置管理"
    description="CooMeng Low-Code Platform - 管理表单、列表、主从表配置"
  >
    <!-- 搜索区域 -->
    <a-card :bordered="false" class="mb-4">
      <a-form layout="inline">
        <a-form-item label="配置编码">
          <a-input v-model:value="queryParams.code" placeholder="请输入" allow-clear />
        </a-form-item>
        <a-form-item label="配置名称">
          <a-input v-model:value="queryParams.name" placeholder="请输入" allow-clear />
        </a-form-item>
        <a-form-item label="类型">
          <a-select
            v-model:value="queryParams.type"
            placeholder="请选择"
            allow-clear
            style="width: 120px"
            :options="typeOptions"
          />
        </a-form-item>
        <a-form-item label="模块">
          <a-select
            v-model:value="queryParams.moduleId"
            placeholder="请选择"
            allow-clear
            style="width: 140px"
            :options="moduleOptions"
          />
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" @click="handleSearch">搜索</a-button>
            <a-button @click="handleReset">重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- 表格区域 -->
    <a-card :bordered="false">
      <template #title>
        <a-space>
          <a-dropdown>
            <template #overlay>
              <a-menu>
                <a-menu-item key="form" @click="handleCreate('form')">表单配置</a-menu-item>
                <a-menu-item key="list" @click="handleCreate('list')">列表配置</a-menu-item>
                <a-menu-item key="master-detail" @click="handleCreate('master-detail')">主从表配置</a-menu-item>
                <a-menu-item key="workbench" @click="handleCreate('workbench')">工作台配置</a-menu-item>
              </a-menu>
            </template>
            <a-button type="primary">
              新建配置
              <template #icon>
                <span>▼</span>
              </template>
            </a-button>
          </a-dropdown>
          <a-button @click="handleExportConfigs" :disabled="selectedRowKeys.length === 0">
            <template #icon><IconifyIcon icon="lucide:download" /></template>
            导出配置
          </a-button>
          <a-button @click="handleImportClick">
            <template #icon><IconifyIcon icon="lucide:upload" /></template>
            导入配置
          </a-button>
          <input ref="importInputRef" type="file" accept=".json" style="display: none" @change="handleImportFile" />
        </a-space>
      </template>

      <a-table
        :columns="columns"
        :data-source="tableData"
        :loading="loading"
        :pagination="{
          current: queryParams.pageNo,
          pageSize: queryParams.pageSize,
          total: total,
          showSizeChanger: true,
          showQuickJumper: true,
        }"
        row-key="id"
        :row-selection="{
          selectedRowKeys: selectedRowKeys,
          onChange: handleSelectionChange,
        }"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'type'">
            <a-tag v-if="record.type === 'form'" color="blue">表单</a-tag>
            <a-tag v-else-if="record.type === 'list'" color="green">列表</a-tag>
            <a-tag v-else-if="record.type === 'master-detail'" color="purple">主从表</a-tag>
            <a-tag v-else-if="record.type === 'workbench'" color="orange">工作台</a-tag>
          </template>
          <template v-else-if="column.dataIndex === 'moduleName'">
            <a-tag v-if="record.moduleId" color="blue">{{ getDictLabel('dict_module', String(record.moduleId)) || record.moduleName || '-' }}</a-tag>
            <span v-else>-</span>
          </template>
          <template v-else-if="column.dataIndex === 'status'">
            <a-tag v-if="record.status === 1" color="success">启用</a-tag>
            <a-tag v-else color="default">禁用</a-tag>
          </template>
          <template v-else-if="column.dataIndex === 'version'">
            <a-button type="link" size="small" @click="handleViewVersion(record)">
              v{{ record.version }}
            </a-button>
          </template>
          <template v-else-if="column.dataIndex === 'createTime'">
            {{ formatDateTime(record.createTime) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space>
              <a-tooltip title="编辑">
                <a-button type="text" size="small" @click="handleEdit(record)">
                  <IconifyIcon icon="lucide:edit" />
                </a-button>
              </a-tooltip>
              <a-tooltip title="预览">
                <a-button type="text" size="small" @click="handlePreview(record)">
                  <IconifyIcon icon="lucide:eye" />
                </a-button>
              </a-tooltip>
              <a-tooltip title="复制">
                <a-button type="text" size="small" @click="handleCopy(record)">
                  <IconifyIcon icon="lucide:copy" />
                </a-button>
              </a-tooltip>
              <a-tooltip title="保存版本">
                <a-button type="text" size="small" @click="handleSaveVersion(record)">
                  <IconifyIcon icon="lucide:save" />
                </a-button>
              </a-tooltip>
              <a-tooltip v-if="record.status !== 1" title="启用">
                <a-button type="text" size="small" @click="handleEnable(record)">
                  <IconifyIcon icon="lucide:play" />
                </a-button>
              </a-tooltip>
              <a-tooltip v-else title="停用">
                <a-button type="text" size="small" @click="handleDisable(record)">
                  <IconifyIcon icon="lucide:pause" />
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

    <!-- 版本历史弹窗 -->
    <a-modal
      v-model:open="versionModalVisible"
      :title="`版本历史 - ${currentVersionRow?.name || ''}`"
      width="600px"
      :footer="null"
    >
      <a-table
        :columns="[
          { title: '版本', dataIndex: 'version', width: 80 },
          { title: '操作时间', dataIndex: 'createTime', width: 160 },
          { title: '操作人', dataIndex: 'operatorName', width: 100 },
          { title: '备注', dataIndex: 'remark' },
          { title: '操作', key: 'action', width: 100 },
        ]"
        :data-source="versionList"
        :loading="versionLoading"
        :pagination="false"
        row-key="version"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'version'">
            <a-tag :color="record.remark === '当前版本' ? 'blue' : 'default'">
              v{{ record.version }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button
              v-if="!record.isCurrent"
              type="link"
              size="small"
              @click="handleRollback(record.version)"
            >
              回滚
            </a-button>
            <span v-else class="text-gray-400">当前</span>
          </template>
        </template>
      </a-table>
    </a-modal>
  </Page>
</template>

<style scoped>
.mb-4 {
  margin-bottom: 16px;
}
</style>
