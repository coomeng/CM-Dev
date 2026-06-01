<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 演示页面
 * 渲染器功能测试
 */
import { ref, reactive } from 'vue'
import { Page } from '@vben/common-ui'
import { message, Space as ASpace, Spin as ASpin } from 'ant-design-vue'
import { FormRenderer, ListRenderer, MasterDetailRenderer } from '../renderer'
import type { FormSchema } from '../shared/types/form'
import type { ListSchema } from '../shared/types/list'
import type { MasterDetailSchema } from '../shared/types/master-detail'
import type { WorkbenchSchema } from '../shared/types/workbench'

defineOptions({ name: 'CmLowcodeDemo' })

const activeTab = ref('form')

// ========== 表单渲染器演示 ==========
const formSchema: FormSchema = {
  code: 'demo_form',
  name: '演示表单',
  type: 'form',
  layout: {
    type: 'horizontal',
    labelWidth: 120,
    columns: 2,
  },
  fields: [
    { field: 'name', label: '姓名', type: 'input', required: true, span: 12 },
    { field: 'age', label: '年龄', type: 'number', span: 12 },
    { field: 'gender', label: '性别', type: 'radio', span: 12, options: [
      { label: '男', value: 'male' },
      { label: '女', value: 'female' },
    ]},
    { field: 'status', label: '状态', type: 'select', span: 12, options: [
      { label: '启用', value: 1 },
      { label: '禁用', value: 0 },
    ]},
    { field: 'birthday', label: '生日', type: 'date', span: 12 },
    { field: 'email', label: '邮箱', type: 'input', span: 12, placeholder: '请输入邮箱' },
    { field: 'hobby', label: '爱好', type: 'checkbox', span: 24, options: [
      { label: '阅读', value: 'reading' },
      { label: '运动', value: 'sports' },
      { label: '音乐', value: 'music' },
    ]},
    { field: 'remark', label: '备注', type: 'textarea', span: 24 },
  ],
  linkages: [
    {
      id: 'age_check',
      trigger: 'age',
      condition: {
        operator: '>=',
        value: 18,
      },
      actions: [
        { type: 'show', target: 'email' },
      ],
    },
  ],
}

const formData = reactive({
  name: '',
  age: null,
  gender: 'male',
  status: 1,
})

function handleFormSubmit(data: any) {
  console.log('表单提交:', data)
  message.success('表单提交成功')
}

// ========== 列表渲染器演示 ==========
const listSchema: ListSchema = {
  code: 'demo_list',
  name: '演示列表',
  type: 'list',
  query: {
    fields: [
      { field: 'name', label: '姓名', type: 'input', span: 6 },
      { field: 'status', label: '状态', type: 'select', span: 6 },
      { field: 'createTime', label: '创建时间', type: 'dateRange', span: 8 },
    ],
    layout: { columns: 4 },
  },
  table: {
    columns: [
      { field: 'name', title: '姓名', width: 120 },
      { field: 'age', title: '年龄', width: 80, type: 'number' },
      { field: 'status', title: '状态', width: 100, type: 'dict' },
      { field: 'createTime', title: '创建时间', width: 160, type: 'datetime' },
    ],
    rowKey: 'id',
    pagination: { pageSize: 10 },
  },
  toolbar: {
    buttons: [
      { key: 'create', label: '新建', type: 'create', icon: 'lucide:plus', position: 'toolbar' },
      { key: 'edit', label: '编辑', type: 'edit', icon: 'lucide:edit', position: 'row' },
      { key: 'delete', label: '删除', type: 'delete', icon: 'lucide:trash-2', position: 'row', confirm: '确定删除?' },
    ],
  },
  api: {
    list: '/demo/list',
  },
}

// 模拟API
const listApiHandler = {
  list: async (params: any) => {
    console.log('列表查询:', params)
    return {
      list: [
        { id: '1', name: '张三', age: 25, status: 1, createTime: '2024-01-15 10:00:00' },
        { id: '2', name: '李四', age: 30, status: 0, createTime: '2024-01-16 14:30:00' },
        { id: '3', name: '王五', age: 28, status: 1, createTime: '2024-01-17 09:15:00' },
      ],
      total: 3,
    }
  },
  delete: async (id: string) => {
    console.log('删除:', id)
    message.success('删除成功')
  },
}

function handleListAction(action: any, row?: any) {
  console.log('列表操作:', action, row)
  message.info(`执行操作: ${action.label}`)
}

// ========== 主从表渲染器演示 ==========
const masterDetailSchema: MasterDetailSchema = {
  code: 'demo_master_detail',
  name: '演示主从表',
  type: 'master-detail',
  master: {
    title: '订单信息',
    fields: [
      { field: 'orderNo', label: '订单号', type: 'input', required: true, span: 12 },
      { field: 'customerName', label: '客户名称', type: 'input', span: 12 },
      { field: 'orderDate', label: '订单日期', type: 'date', span: 12 },
      { field: 'totalAmount', label: '总金额', type: 'number', span: 12 },
    ],
    layout: { type: 'horizontal', labelWidth: 100, columns: 2 },
  },
  details: [
    {
      key: 'items',
      title: '订单明细',
      relationField: 'orderId',
      columns: [
        { field: 'productName', title: '产品名称', type: 'input', width: 150 },
        { field: 'quantity', title: '数量', type: 'inputNumber', width: 100 },
        { field: 'price', title: '单价', type: 'inputNumber', width: 100 },
        { field: 'amount', title: '金额', type: 'number', width: 100 },
      ],
      editable: true,
    },
  ],
  layout: {
    type: 'tab',
    masterPosition: 'top',
  },
  api: {
    get: '/demo/order/get',
    save: '/demo/order/save',
  },
}

const masterDetailApiHandler = {
  get: async (id: string) => {
    return {
      master: {
        id: '1',
        orderNo: 'ORD-2024-001',
        customerName: '测试客户',
        orderDate: '2024-01-15',
        totalAmount: 1000,
      },
      items: [
        { id: '1', productName: '产品A', quantity: 2, price: 100, amount: 200 },
        { id: '2', productName: '产品B', quantity: 3, price: 200, amount: 600 },
      ],
    }
  },
  save: async (data: any) => {
    console.log('保存主从表:', data)
    return { id: '1' }
  },
}

function handleMasterDetailSave(data: any) {
  console.log('主从表保存:', data)
  message.success('保存成功')
}

// ========== 工作台渲染器演示 ==========
const workbenchSchema: WorkbenchSchema = {
  code: 'demo_workbench',
  name: '演示工作台',
  type: 'workbench',
  basic: {
    title: '用户管理',
    description: '系统用户管理工作台',
    tips: '这是一个工作台演示页面，支持查询、列表、操作等功能',
    layout: 'card',
    showBreadcrumb: true,
    showRefresh: true,
  },
  dataSource: {
    type: 'api',
    apiUrl: '/demo/user/page',
    pageSize: 10,
  },
  query: {
    fields: [
      { key: 'q1', field: 'username', label: '用户名', type: 'input', span: 6, placeholder: '请输入用户名' },
      { key: 'q2', field: 'status', label: '状态', type: 'select', span: 6, options: [
        { label: '全部', value: '' },
        { label: '启用', value: 1 },
        { label: '禁用', value: 0 },
      ]},
      { key: 'q3', field: 'createTime', label: '创建时间', type: 'dateRange', span: 8 },
    ],
    layout: { columns: 4 },
    expandable: true,
    defaultExpand: true,
  },
  table: {
    columns: [
      { key: 'c1', field: 'username', title: '用户名', type: 'text', width: 120 },
      { key: 'c2', field: 'nickname', title: '昵称', type: 'text', width: 120 },
      { key: 'c3', field: 'email', title: '邮箱', type: 'text', width: 180, copyable: true },
      { key: 'c4', field: 'mobile', title: '手机号', type: 'text', width: 120 },
      { key: 'c5', field: 'status', title: '状态', type: 'status', width: 80 },
      { key: 'c6', field: 'createTime', title: '创建时间', type: 'datetime', width: 160 },
    ],
    rowKey: 'id',
    showIndex: true,
    showSelection: true,
    stripe: true,
  },
  actions: {
    toolbar: [
      { key: 'tb1', type: 'create', label: '新建用户', icon: 'lucide:plus', position: 'toolbar' },
      { key: 'tb2', type: 'export', label: '导出', icon: 'lucide:download', position: 'toolbar' },
    ],
    row: [
      { key: 'r1', type: 'edit', label: '编辑', icon: 'lucide:edit', position: 'row' },
      { key: 'r2', type: 'delete', label: '删除', icon: 'lucide:trash-2', position: 'row', confirm: '确定删除该用户?' },
    ],
  },
}

const workbenchApiHandler = {
  list: async (params: any) => {
    console.log('工作台查询:', params)
    return {
      list: [
        { id: '1', username: 'admin', nickname: '管理员', email: 'admin@example.com', mobile: '13800138000', status: 1, createTime: '2024-01-15 10:00:00' },
        { id: '2', username: 'user1', nickname: '用户1', email: 'user1@example.com', mobile: '13800138001', status: 1, createTime: '2024-01-16 14:30:00' },
        { id: '3', username: 'user2', nickname: '用户2', email: 'user2@example.com', mobile: '13800138002', status: 0, createTime: '2024-01-17 09:15:00' },
      ],
      total: 3,
    }
  },
  delete: async (id: string) => {
    console.log('删除用户:', id)
    message.success('删除成功')
  },
}

function handleWorkbenchAction(action: any, row?: any) {
  console.log('工作台操作:', action, row)
  message.info(`执行操作: ${action.label}`)
}
</script>

<template>
  <Page
    title="渲染器演示"
    description="CooMeng Low-Code Platform - 渲染器功能测试"
  >
    <a-tabs v-model:activeKey="activeTab">
      <!-- 表单渲染器 -->
      <a-tab-pane key="form" tab="表单渲染器">
        <a-card title="FormRenderer 演示" :bordered="false">
          <FormRenderer
            :schema="formSchema"
            v-model="formData"
            @submit="handleFormSubmit"
          />
        </a-card>
        <a-card title="表单数据" :bordered="false" class="mt-4">
          <pre>{{ JSON.stringify(formData, null, 2) }}</pre>
        </a-card>
      </a-tab-pane>

      <!-- 列表渲染器 -->
      <a-tab-pane key="list" tab="列表渲染器">
        <a-card title="ListRenderer 演示" :bordered="false">
          <ListRenderer
            :schema="listSchema"
            :api-handler="listApiHandler"
            @action="handleListAction"
          />
        </a-card>
      </a-tab-pane>

      <!-- 主从表渲染器 -->
      <a-tab-pane key="master-detail" tab="主从表渲染器">
        <a-card title="MasterDetailRenderer 演示" :bordered="false">
          <MasterDetailRenderer
            :schema="masterDetailSchema"
            id="1"
            :api-handler="masterDetailApiHandler"
            @save="handleMasterDetailSave"
          />
        </a-card>
      </a-tab-pane>

      <!-- 工作台渲染器 -->
      <a-tab-pane key="workbench" tab="工作台渲染器">
        <a-card title="WorkbenchRenderer 演示" :bordered="false">
          <!-- 工作台预览 -->
          <div class="workbench-preview">
            <h3>{{ workbenchSchema.basic.title }}</h3>
            <p>{{ workbenchSchema.basic.description }}</p>
            <a-alert :message="workbenchSchema.basic.tips" type="info" show-icon style="margin-bottom: 16px" />

            <!-- 查询区域 -->
            <a-card size="small" style="margin-bottom: 16px; background: #fafafa">
              <a-form layout="inline">
                <a-form-item label="用户名">
                  <a-input placeholder="请输入用户名" allow-clear style="width: 150px" />
                </a-form-item>
                <a-form-item label="状态">
                  <a-select placeholder="请选择" allow-clear style="width: 120px">
                    <a-select-option value="">全部</a-select-option>
                    <a-select-option :value="1">启用</a-select-option>
                    <a-select-option :value="0">禁用</a-select-option>
                  </a-select>
                </a-form-item>
                <a-form-item>
                  <a-space :size="8">
                    <a-button type="primary">查询</a-button>
                    <a-button>重置</a-button>
                  </a-space>
                </a-form-item>
              </a-form>
            </a-card>

            <!-- 工具栏 -->
            <div style="margin-bottom: 16px">
              <a-space :size="8">
                <a-button type="primary">新建用户</a-button>
                <a-button>导出</a-button>
              </a-space>
            </div>

            <!-- 表格 -->
            <a-table
              :columns="[
                { title: '序号', key: 'index', width: 60 },
                { title: '用户名', dataIndex: 'username', width: 120 },
                { title: '昵称', dataIndex: 'nickname', width: 120 },
                { title: '邮箱', dataIndex: 'email', width: 180 },
                { title: '状态', dataIndex: 'status', width: 80 },
                { title: '操作', key: 'action', width: 150 },
              ]"
              :data-source="[
                { id: '1', username: 'admin', nickname: '管理员', email: 'admin@example.com', status: 1 },
                { id: '2', username: 'user1', nickname: '用户1', email: 'user1@example.com', status: 1 },
                { id: '3', username: 'user2', nickname: '用户2', email: 'user2@example.com', status: 0 },
              ]"
              row-key="id"
              size="middle"
              :pagination="{ pageSize: 10, showTotal: (t: number) => `共 ${t} 条` }"
            >
              <template #bodyCell="{ column, record, index }">
                <template v-if="column.key === 'index'">{{ index + 1 }}</template>
                <template v-else-if="column.dataIndex === 'status'">
                  <a-tag :color="record.status === 1 ? 'success' : 'error'">
                    {{ record.status === 1 ? '启用' : '禁用' }}
                  </a-tag>
                </template>
                <template v-else-if="column.key === 'action'">
                  <a-space :size="4">
                    <a-button type="link" size="small">编辑</a-button>
                    <a-button type="link" size="small" danger>删除</a-button>
                  </a-space>
                </template>
              </template>
            </a-table>
          </div>
        </a-card>
      </a-tab-pane>
    </a-tabs>
  </Page>
</template>

<style scoped>
.mt-4 {
  margin-top: 16px;
}
</style>
