<script lang="ts" setup>
/**
 * CooMeng Dev Tools - VersionManager 测试
 * 版本管理测试（从 MG-A 迁移）
 */
import { ref, computed } from 'vue'
import { Page } from '@vben/common-ui'
import { message, Modal } from 'ant-design-vue'

defineOptions({ name: 'CmDevtoolsVersionManager' })

// 当前配置
const currentConfig = ref({
  lifecycle: {
    beforeLoad: `function beforeLoad(params) {
  console.log('加载参数:', params);
  return params;
}`,
    afterLoad: `function afterLoad(data) {
  console.log('加载的数据:', data);
  return data;
}`
  },
  fields: [
    { field: 'order_no', label: '订单编号', component: 'input' },
    { field: 'order_date', label: '订单日期', component: 'date-picker' },
  ],
  sql: {
    table: 't_order',
    alias: 'o'
  }
})

// 版本历史
const versions = ref([
  {
    id: 1,
    version: 'v1.0.0',
    description: '初始版本',
    createBy: 'admin',
    createTime: '2024-01-10 10:00:00',
    config: { fields: [{ field: 'order_no', label: '订单编号' }] }
  },
  {
    id: 2,
    version: 'v1.1.0',
    description: '新增订单日期字段',
    createBy: 'admin',
    createTime: '2024-01-12 14:30:00',
    config: { fields: [{ field: 'order_no', label: '订单编号' }, { field: 'order_date', label: '订单日期' }] }
  },
  {
    id: 3,
    version: 'v1.2.0',
    description: '添加 beforeLoad 钩子',
    createBy: 'admin',
    createTime: '2024-01-15 09:15:00',
    config: currentConfig.value
  },
])

// 版本对比
const diffVersions = ref({
  left: null as any,
  right: null as any
})

// 新版本表单
const newVersionForm = ref({
  version: '',
  description: ''
})

// 创建版本弹窗
const createModalVisible = ref(false)

// 对比弹窗
const diffModalVisible = ref(false)

// 计算下一个版本号
const nextVersion = computed(() => {
  if (versions.value.length === 0) return 'v1.0.0'
  const lastVersion = versions.value[versions.value.length - 1].version
  const parts = lastVersion.replace('v', '').split('.')
  parts[2] = String(parseInt(parts[2]) + 1)
  return 'v' + parts.join('.')
})

// 打开创建版本弹窗
function openCreateModal() {
  newVersionForm.value = {
    version: nextVersion.value,
    description: ''
  }
  createModalVisible.value = true
}

// 创建版本
function createVersion() {
  if (!newVersionForm.value.version) {
    message.warning('请输入版本号')
    return
  }

  const newVersion = {
    id: Date.now(),
    version: newVersionForm.value.version,
    description: newVersionForm.value.description || '无描述',
    createBy: 'admin',
    createTime: new Date().toLocaleString(),
    config: JSON.parse(JSON.stringify(currentConfig.value))
  }

  versions.value.push(newVersion)
  createModalVisible.value = false
  message.success(`版本 ${newVersion.version} 已创建`)
}

// 查看版本
function viewVersion(version: any) {
  Modal.info({
    title: `版本 ${version.version} 配置`,
    width: 600,
    content: JSON.stringify(version.config, null, 2),
  })
}

// 回滚版本
function rollbackVersion(version: any) {
  Modal.confirm({
    title: '确认回滚',
    content: `确定要回滚到版本 ${version.version} 吗？`,
    onOk: () => {
      currentConfig.value = JSON.parse(JSON.stringify(version.config))
      message.success(`已回滚到版本 ${version.version}`)
    }
  })
}

// 删除版本
function deleteVersion(version: any) {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除版本 ${version.version} 吗？`,
    onOk: () => {
      const index = versions.value.findIndex(v => v.id === version.id)
      if (index > -1) {
        versions.value.splice(index, 1)
        message.success(`版本 ${version.version} 已删除`)
      }
    }
  })
}

// 打开对比弹窗
function openDiffModal(version: any) {
  diffVersions.value.left = version
  diffVersions.value.right = versions.value[versions.value.length - 1]
  diffModalVisible.value = true
}

// 模拟添加字段
function addField() {
  currentConfig.value.fields.push({
    field: `new_field_${Date.now()}`,
    label: `新字段${currentConfig.value.fields.length + 1}`,
    component: 'input'
  })
  message.success('已添加字段，请创建新版本')
}

// 模拟修改字段
function modifyField() {
  if (currentConfig.value.fields.length > 0) {
    currentConfig.value.fields[0].label += '(已修改)'
    message.success('已修改字段，请创建新版本')
  }
}

// 模拟删除字段
function removeField() {
  if (currentConfig.value.fields.length > 0) {
    currentConfig.value.fields.pop()
    message.success('已删除字段，请创建新版本')
  }
}

// 加载演示配置
function loadDemoConfig() {
  currentConfig.value = {
    lifecycle: {
      beforeLoad: `function beforeLoad(params) {
  if (!params.startDate) {
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    params.startDate = lastMonth;
  }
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
}`
    },
    fields: [
      { field: 'order_no', label: '订单编号', component: 'input' },
      { field: 'order_date', label: '订单日期', component: 'date-picker' },
      { field: 'amount', label: '订单金额', component: 'input-number' }
    ],
    sql: {
      table: 't_order',
      alias: 'o',
      where: [],
      orderBy: []
    }
  }
  message.success('演示配置已加载')
}

// 搜索关键字
const searchKeyword = ref('')

// 过滤后的版本列表
const filteredVersions = computed(() => {
  if (!searchKeyword.value) return versions.value
  const keyword = searchKeyword.value.toLowerCase()
  return versions.value.filter(v =>
    v.version.toLowerCase().includes(keyword) ||
    v.description.toLowerCase().includes(keyword) ||
    v.createBy.toLowerCase().includes(keyword)
  )
})

// 版本导出
function exportVersions() {
  const data = {
    exportTime: new Date().toLocaleString(),
    currentConfig: currentConfig.value,
    versions: versions.value
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `versions-${Date.now()}.json`
  a.click()
  URL.revokeObjectURL(url)
  message.success('版本数据已导出')
}

// 版本导入
const importInput = ref<HTMLInputElement | null>(null)
function importVersions() {
  importInput.value?.click()
}
function handleImportChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (event) => {
    try {
      const data = JSON.parse(event.target?.result as string)
      if (data.currentConfig) currentConfig.value = data.currentConfig
      if (data.versions) versions.value = data.versions
      message.success('版本数据已导入')
    } catch {
      message.error('导入失败：无效的 JSON 格式')
    }
  }
  reader.readAsText(file)
}

// 清理旧版本
function cleanOldVersions() {
  if (versions.value.length <= 3) {
    message.warning('版本数量不足，无需清理')
    return
  }
  Modal.confirm({
    title: '清理旧版本',
    content: `将保留最新的 3 个版本，删除 ${versions.value.length - 3} 个旧版本，确定继续？`,
    onOk: () => {
      versions.value = versions.value.slice(-3)
      message.success('旧版本已清理')
    }
  })
}

// 版本对比选择
const compareLeft = ref<number | null>(null)
const compareRight = ref<number | null>(null)

function selectCompare() {
  const left = versions.value.find(v => v.id === compareLeft.value)
  const right = versions.value.find(v => v.id === compareRight.value)
  if (!left || !right) {
    message.warning('请选择两个版本进行对比')
    return
  }
  diffVersions.value.left = left
  diffVersions.value.right = right
  diffModalVisible.value = true
}

// 交换对比版本
function swapVersions() {
  const temp = diffVersions.value.left
  diffVersions.value.left = diffVersions.value.right
  diffVersions.value.right = temp
}

// 计算差异统计
const diffStats = computed(() => {
  if (!diffVersions.value.left || !diffVersions.value.right) return null
  const left = diffVersions.value.left.config
  const right = diffVersions.value.right.config

  let added = 0, modified = 0, removed = 0

  // 简单比较字段数量
  const leftFields = left?.fields?.length || 0
  const rightFields = right?.fields?.length || 0

  if (rightFields > leftFields) added = rightFields - leftFields
  else if (rightFields < leftFields) removed = leftFields - rightFields

  // 检查修改
  const minLen = Math.min(leftFields, rightFields)
  for (let i = 0; i < minLen; i++) {
    if (JSON.stringify(left?.fields?.[i]) !== JSON.stringify(right?.fields?.[i])) {
      modified++
    }
  }

  return { added, modified, removed, total: added + modified + removed }
})

// 导出 Markdown 差异报告
function exportDiffMarkdown() {
  if (!diffVersions.value.left || !diffVersions.value.right) return

  const lines = [
    '# 版本对比报告',
    '',
    `生成时间: ${new Date().toLocaleString()}`,
    '',
    '## 对比版本',
    '',
    `| 项目 | 左侧版本 | 右侧版本 |`,
    `|------|----------|----------|`,
    `| 版本号 | ${diffVersions.value.left.version} | ${diffVersions.value.right.version} |`,
    `| 创建人 | ${diffVersions.value.left.createBy} | ${diffVersions.value.right.createBy} |`,
    `| 创建时间 | ${diffVersions.value.left.createTime} | ${diffVersions.value.right.createTime} |`,
    '',
    '## 变更统计',
    '',
    diffStats.value ? [
      `- 新增: ${diffStats.value.added}`,
      `- 修改: ${diffStats.value.modified}`,
      `- 删除: ${diffStats.value.removed}`,
      `- 总计: ${diffStats.value.total}`,
    ].join('\n') : '无变更',
    '',
    '## 左侧版本配置',
    '',
    '```json',
    JSON.stringify(diffVersions.value.left.config, null, 2),
    '```',
    '',
    '## 右侧版本配置',
    '',
    '```json',
    JSON.stringify(diffVersions.value.right.config, null, 2),
    '```'
  ]

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `version-diff-${Date.now()}.md`
  a.click()
  URL.revokeObjectURL(url)
  message.success('差异报告已导出')
}

// 版本表格列
const versionColumns = [
  { title: '版本', dataIndex: 'version', width: 100 },
  { title: '描述', dataIndex: 'description' },
  { title: '创建人', dataIndex: 'createBy', width: 100 },
  { title: '创建时间', dataIndex: 'createTime', width: 180 },
  { title: '操作', key: 'action', width: 220 },
]
</script>

<template>
  <Page title="VersionManager 测试">
    <a-card :bordered="false">
      <template #title>
        <span>版本管理测试</span>
      </template>
      <template #extra>
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="color: #999">模拟修改：</span>
          <a-button size="small" @click="addField">添加字段</a-button>
          <a-button size="small" @click="modifyField">修改字段</a-button>
          <a-button size="small" @click="removeField">删除字段</a-button>
          <a-divider type="vertical" />
          <a-button type="primary" @click="openCreateModal">创建版本</a-button>
          <a-button @click="importVersions">导入</a-button>
          <a-button @click="exportVersions">导出</a-button>
          <a-button @click="cleanOldVersions">清理旧版本</a-button>
          <a-button @click="loadDemoConfig">加载演示</a-button>
        </div>
        <input ref="importInput" type="file" accept=".json" style="display: none" @change="handleImportChange" />
      </template>

      <a-tabs>
        <!-- 当前配置 -->
        <a-tab-pane key="current" tab="当前配置">
          <a-row :gutter="16">
            <a-col :span="12">
              <a-card title="字段配置" size="small">
                <a-table
                  :columns="[
                    { title: '字段', dataIndex: 'field' },
                    { title: '标签', dataIndex: 'label' },
                    { title: '组件', dataIndex: 'component' },
                  ]"
                  :data-source="currentConfig.fields"
                  :pagination="false"
                  size="small"
                />
              </a-card>
            </a-col>
            <a-col :span="12">
              <a-card title="生命周期钩子" size="small">
                <a-collapse>
                  <a-collapse-panel key="beforeLoad" header="beforeLoad">
                    <pre style="margin: 0; font-size: 12px">{{ currentConfig.lifecycle.beforeLoad }}</pre>
                  </a-collapse-panel>
                  <a-collapse-panel key="afterLoad" header="afterLoad">
                    <pre style="margin: 0; font-size: 12px">{{ currentConfig.lifecycle.afterLoad }}</pre>
                  </a-collapse-panel>
                </a-collapse>
              </a-card>
            </a-col>
          </a-row>
        </a-tab-pane>

        <!-- 版本历史 -->
        <a-tab-pane key="history" tab="版本历史">
          <!-- 搜索和版本对比选择 -->
          <div style="display: flex; gap: 16px; margin-bottom: 16px; align-items: center;">
            <a-input-search
              v-model:value="searchKeyword"
              placeholder="搜索版本号、描述、创建人..."
              style="width: 300px"
              allow-clear
            />
            <a-divider type="vertical" />
            <span style="color: #999;">版本对比：</span>
            <a-select v-model:value="compareLeft" placeholder="选择左侧版本" style="width: 150px" allow-clear>
              <a-select-option v-for="v in versions" :key="v.id" :value="v.id">{{ v.version }}</a-select-option>
            </a-select>
            <span>vs</span>
            <a-select v-model:value="compareRight" placeholder="选择右侧版本" style="width: 150px" allow-clear>
              <a-select-option v-for="v in versions" :key="v.id" :value="v.id">{{ v.version }}</a-select-option>
            </a-select>
            <a-button type="primary" @click="selectCompare">对比</a-button>
          </div>

          <a-table
            :columns="versionColumns"
            :data-source="filteredVersions"
            row-key="id"
            :pagination="false"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'action'">
                <a-space :size="4">
                  <a-button type="link" size="small" @click="viewVersion(record)">查看</a-button>
                  <a-button type="link" size="small" @click="openDiffModal(record)">对比</a-button>
                  <a-button type="link" size="small" @click="rollbackVersion(record)">回滚</a-button>
                  <a-button type="link" size="small" danger @click="deleteVersion(record)">删除</a-button>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>


    <!-- 创建版本弹窗 -->
    <a-modal
      v-model:open="createModalVisible"
      title="创建新版本"
      @ok="createVersion"
    >
      <a-form layout="vertical">
        <a-form-item label="版本号" required>
          <a-input v-model:value="newVersionForm.version" placeholder="如 v1.0.0" />
        </a-form-item>
        <a-form-item label="版本描述">
          <a-textarea v-model:value="newVersionForm.description" :rows="3" placeholder="描述本次变更内容" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 版本对比弹窗 -->
    <a-modal
      v-model:open="diffModalVisible"
      title="版本对比"
      width="900px"
      :footer="null"
    >
      <!-- 差异统计 -->
      <div v-if="diffStats" style="margin-bottom: 16px; display: flex; gap: 24px; align-items: center;">
        <div style="display: flex; gap: 16px;">
          <a-tag color="success">新增: {{ diffStats.added }}</a-tag>
          <a-tag color="warning">修改: {{ diffStats.modified }}</a-tag>
          <a-tag color="error">删除: {{ diffStats.removed }}</a-tag>
          <a-tag>总计变更: {{ diffStats.total }}</a-tag>
        </div>
        <div style="flex: 1;"></div>
        <a-button size="small" @click="swapVersions">交换版本</a-button>
        <a-button size="small" type="primary" @click="exportDiffMarkdown">导出报告</a-button>
      </div>

      <a-row :gutter="16">
        <a-col :span="12">
          <a-card size="small">
            <template #title>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span>{{ diffVersions.left?.version }}</span>
                <span style="color: #999; font-size: 12px;">{{ diffVersions.left?.createTime }}</span>
              </div>
            </template>
            <pre style="margin: 0; max-height: 400px; overflow: auto; font-size: 12px; background: #f5f5f5; padding: 8px; border-radius: 4px;">{{ JSON.stringify(diffVersions.left?.config, null, 2) }}</pre>
          </a-card>
        </a-col>
        <a-col :span="12">
          <a-card size="small">
            <template #title>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span>{{ diffVersions.right?.version }}</span>
                <span style="color: #999; font-size: 12px;">{{ diffVersions.right?.createTime }}</span>
              </div>
            </template>
            <pre style="margin: 0; max-height: 400px; overflow: auto; font-size: 12px; background: #f5f5f5; padding: 8px; border-radius: 4px;">{{ JSON.stringify(diffVersions.right?.config, null, 2) }}</pre>
          </a-card>
        </a-col>
      </a-row>
    </a-modal>
  </Page>
</template>
