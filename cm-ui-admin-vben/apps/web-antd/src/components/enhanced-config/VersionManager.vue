<script lang="ts" setup>
/**
 * VersionManager 版本管理组件
 * 从 MG-A 系统迁移，适配 Ant Design Vue
 *
 * 功能：
 * - 版本创建
 * - 版本历史查看
 * - 版本对比
 * - 版本回滚
 * - 导入/导出
 */
import { ref, computed, watch, onMounted, h } from 'vue'
import { Card, Button, Space, Select, Tabs, TabPane, Modal, Input, Form, FormItem, Table, Tag, Descriptions, DescriptionsItem, message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import {
  createVersion as createLocalVersion,
  rollbackToVersion,
  exportVersionHistory,
  importVersionHistory,
  cleanOldVersions,
  compareVersions
} from './utils/version-utils'
import type { Version, VersionDiff } from './utils/version-utils'

defineOptions({ name: 'VersionManager' })

const props = defineProps({
  config: {
    type: Object,
    required: true
  },
  configId: {
    type: String,
    default: ''
  },
  useApi: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['save', 'rollback', 'update'])

// 版本列表
const versions = ref<Version[]>([])
const activeTab = ref('history')

// 创建版本
const createModalVisible = ref(false)
const newVersion = ref({
  comment: '',
  author: '管理员'
})

// 导入版本
const importModalVisible = ref(false)
const importText = ref('')

// 对比版本
const compareOldId = ref<string | null>(null)
const compareNewId = ref<string | null>(null)
const diffResult = ref<VersionDiff | null>(null)

// 版本选项
const versionOptions = computed(() => {
  return versions.value.map(v => ({
    label: `${v.version} - ${v.comment || '无说明'} (${formatDate(v.timestamp)})`,
    value: v.id
  }))
})

// 对比的版本对象
const compareOldVersion = computed(() => {
  return versions.value.find(v => v.id === compareOldId.value) || null
})

const compareNewVersion = computed(() => {
  return versions.value.find(v => v.id === compareNewId.value) || null
})

// 版本历史表格列
const historyColumns = [
  { title: '版本', dataIndex: 'version', key: 'version', width: 100 },
  { title: '说明', dataIndex: 'comment', key: 'comment', ellipsis: true },
  { title: '作者', dataIndex: 'author', key: 'author', width: 100 },
  { title: '时间', dataIndex: 'timestamp', key: 'timestamp', width: 180,
    customRender: ({ text }: { text: number }) => formatDate(text)
  },
  { title: '操作', key: 'action', width: 200 }
]

// 格式化日期
function formatDate(timestamp: number | string) {
  return new Date(timestamp).toLocaleString('zh-CN')
}

// 创建新版本
function createNewVersion() {
  newVersion.value = { comment: '', author: '管理员' }
  createModalVisible.value = true
}

// 处理创建
function handleCreate() {
  const version = createLocalVersion(
    props.config,
    newVersion.value.comment,
    newVersion.value.author,
    versions.value
  )

  versions.value.unshift(version)
  createModalVisible.value = false

  emit('save', version)
  message.success(`版本 ${version.version} 创建成功`)
}

// 查看版本
function handleView(version: Version) {
  Modal.info({
    title: `版本 ${version.version} 详情`,
    width: 600,
    content: () => h('pre', {
      style: 'max-height: 400px; overflow: auto; background: #f5f5f5; padding: 12px; border-radius: 4px; font-size: 12px'
    }, JSON.stringify(version.config, null, 2))
  })
}

// 对比版本
function handleCompare(version: Version) {
  compareOldId.value = version.id
  compareNewId.value = versions.value[0]?.id || null
  activeTab.value = 'diff'
  message.info('已设置为对比版本')
}

// 执行对比
function performCompare() {
  if (!compareOldVersion.value || !compareNewVersion.value) {
    message.warning('请选择两个版本')
    return
  }

  if (compareOldId.value === compareNewId.value) {
    message.warning('不能对比相同的版本')
    return
  }

  diffResult.value = compareVersions(compareOldVersion.value, compareNewVersion.value)
  message.success('对比完成')
}

// 交换对比版本
function switchCompareVersions() {
  const temp = compareOldId.value
  compareOldId.value = compareNewId.value
  compareNewId.value = temp
}

// 回滚到版本
function handleRollback(version: Version) {
  Modal.confirm({
    title: '确认回滚',
    content: `确定要回滚到版本 ${version.version} 吗？`,
    onOk: () => {
      const config = rollbackToVersion(version)

      // 创建新版本记录
      const newVer = createLocalVersion(
        config,
        `回滚到 ${version.version}`,
        '管理员',
        versions.value
      )

      versions.value.unshift(newVer)

      emit('rollback', config)
      emit('update', config)

      message.success(`已回滚到版本 ${version.version}`)
    }
  })
}

// 删除版本
function handleDelete(version: Version) {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除版本 ${version.version} 吗？`,
    onOk: () => {
      const index = versions.value.findIndex(v => v.id === version.id)
      if (index !== -1) {
        versions.value.splice(index, 1)
        message.success('版本已删除')
      }
    }
  })
}

// 导入版本
function importVersions() {
  importText.value = ''
  importModalVisible.value = true
}

// 处理导入
function handleImport() {
  try {
    const imported = importVersionHistory(importText.value, versions.value)
    versions.value = imported
    importModalVisible.value = false
    message.success('版本历史导入成功')
  } catch (e: any) {
    message.error('导入失败: ' + e.message)
  }
}

// 导出版本
function exportVersions() {
  const json = exportVersionHistory(versions.value)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `version-history-${Date.now()}.json`
  link.click()
  URL.revokeObjectURL(url)
  message.success('版本历史已导出')
}

// 清理旧版本
function cleanOld() {
  Modal.confirm({
    title: '清理旧版本',
    content: '确定要清理30天前的旧版本吗？',
    onOk: () => {
      versions.value = cleanOldVersions(versions.value, 30)
      message.success('旧版本已清理')
    }
  })
}

// 初始化：如果没有版本，创建初始版本
onMounted(() => {
  if (versions.value.length === 0) {
    const initialVersion = createLocalVersion(
      props.config,
      '初始版本',
      '系统',
      []
    )
    versions.value.push(initialVersion)
  }
})
</script>

<template>
  <div class="version-manager">
    <Card title="版本管理" size="small">
      <template #extra>
        <Space :size="8">
          <Button size="small" @click="createNewVersion">
            <template #icon><IconifyIcon icon="ant-design:plus-circle-outlined" /></template>
            创建版本
          </Button>
          <Button size="small" @click="importVersions">
            <template #icon><IconifyIcon icon="ant-design:import-outlined" /></template>
            导入
          </Button>
          <Button size="small" @click="exportVersions">
            <template #icon><IconifyIcon icon="ant-design:export-outlined" /></template>
            导出
          </Button>
          <Button size="small" danger @click="cleanOld">
            <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
            清理旧版本
          </Button>
        </Space>
      </template>

      <Tabs v-model:activeKey="activeTab">
        <!-- 版本历史 -->
        <TabPane key="history" tab="版本历史">
          <Table
            :columns="historyColumns"
            :data-source="versions"
            :pagination="{ pageSize: 10 }"
            size="small"
            row-key="id"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'action'">
                <Space :size="4">
                  <Button size="small" type="link" @click="handleView(record)">
                    <template #icon><IconifyIcon icon="ant-design:eye-outlined" /></template>
                    查看
                  </Button>
                  <Button size="small" type="link" @click="handleCompare(record)">
                    对比
                  </Button>
                  <Button size="small" type="link" @click="handleRollback(record)">
                    <template #icon><IconifyIcon icon="ant-design:rollback-outlined" /></template>
                    回滚
                  </Button>
                  <Button size="small" type="link" danger @click="handleDelete(record)">
                    <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
                  </Button>
                </Space>
              </template>
            </template>
          </Table>
        </TabPane>

        <!-- 版本对比 -->
        <TabPane key="diff" tab="版本对比">
          <Space style="margin-bottom: 16px">
            <Select
              v-model:value="compareOldId"
              :options="versionOptions"
              placeholder="选择旧版本"
              style="width: 250px"
            />
            <Button @click="switchCompareVersions">
              <template #icon><IconifyIcon icon="ant-design:swap-outlined" /></template>
            </Button>
            <Select
              v-model:value="compareNewId"
              :options="versionOptions"
              placeholder="选择新版本"
              style="width: 250px"
            />
            <Button type="primary" @click="performCompare">
              开始对比
            </Button>
          </Space>

          <div v-if="diffResult">
            <Descriptions :column="2" size="small" bordered style="margin-bottom: 16px">
              <DescriptionsItem label="旧版本">{{ compareOldVersion?.version }}</DescriptionsItem>
              <DescriptionsItem label="新版本">{{ compareNewVersion?.version }}</DescriptionsItem>
              <DescriptionsItem label="新增">
                <Tag color="success">{{ diffResult.summary.added }} 项</Tag>
              </DescriptionsItem>
              <DescriptionsItem label="删除">
                <Tag color="error">{{ diffResult.summary.removed }} 项</Tag>
              </DescriptionsItem>
              <DescriptionsItem label="修改">
                <Tag color="warning">{{ diffResult.summary.modified }} 项</Tag>
              </DescriptionsItem>
              <DescriptionsItem label="未变">
                <Tag>{{ diffResult.summary.unchanged }} 项</Tag>
              </DescriptionsItem>
            </Descriptions>

            <div v-if="diffResult.changes.length > 0" style="max-height: 400px; overflow: auto">
              <div v-for="(category, idx) in diffResult.changes" :key="idx" style="margin-bottom: 16px">
                <div style="font-weight: bold; margin-bottom: 8px">{{ category.category }}</div>
                <div v-for="(change, cidx) in category.items" :key="cidx" style="padding: 8px; background: #fafafa; border-radius: 4px; margin-bottom: 4px">
                  <Tag :color="change.type === 'added' ? 'success' : change.type === 'removed' ? 'error' : 'warning'">
                    {{ change.type === 'added' ? '新增' : change.type === 'removed' ? '删除' : '修改' }}
                  </Tag>
                  <span style="margin-left: 8px">{{ change.path }}</span>
                </div>
              </div>
            </div>
            <div v-else style="color: #999; text-align: center; padding: 40px">
              两个版本没有差异
            </div>
          </div>
          <div v-else style="color: #999; text-align: center; padding: 40px">
            请选择两个版本进行对比
          </div>
        </TabPane>
      </Tabs>
    </Card>

    <!-- 创建版本模态框 -->
    <Modal
      v-model:open="createModalVisible"
      title="创建新版本"
      @ok="handleCreate"
    >
      <Form :label-col="{ span: 6 }">
        <FormItem label="版本说明">
          <Input.TextArea
            v-model:value="newVersion.comment"
            :rows="3"
            placeholder="请输入版本说明（可选）"
          />
        </FormItem>
        <FormItem label="作者">
          <Input v-model:value="newVersion.author" placeholder="请输入作者名称" />
        </FormItem>
      </Form>
    </Modal>

    <!-- 导入版本模态框 -->
    <Modal
      v-model:open="importModalVisible"
      title="导入版本历史"
      @ok="handleImport"
    >
      <Input.TextArea
        v-model:value="importText"
        :rows="15"
        placeholder="请粘贴 JSON 格式的版本历史"
      />
    </Modal>
  </div>
</template>

<style scoped>
.version-manager {
  width: 100%;
}
</style>
