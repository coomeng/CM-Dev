/**
 * CooMeng Low-Code Platform - 示例模板
 * 开箱即用的配置模板
 */

import type { FormSchema } from '../shared/types/form'
import type { ListSchema } from '../shared/types/list'
import type { MasterDetailSchema } from '../shared/types/master-detail'

// ========== 表单模板 ==========

/** 用户信息表单模板 */
export const userFormTemplate: FormSchema = {
  code: 'tpl_user_form',
  name: '用户信息表单',
  type: 'form',
  layout: {
    type: 'horizontal',
    labelWidth: 100,
    columns: 2,
  },
  fields: [
    { field: 'username', label: '用户名', type: 'input', required: true, span: 12, placeholder: '请输入用户名' },
    { field: 'nickname', label: '昵称', type: 'input', span: 12 },
    { field: 'email', label: '邮箱', type: 'input', span: 12, rules: [{ type: 'email', message: '请输入有效邮箱' }] },
    { field: 'mobile', label: '手机号', type: 'input', span: 12 },
    { field: 'gender', label: '性别', type: 'radio', span: 12, options: [
      { label: '男', value: 1 },
      { label: '女', value: 2 },
    ]},
    { field: 'status', label: '状态', type: 'switch', span: 12 },
    { field: 'deptId', label: '部门', type: 'treeSelect', span: 12, dataSource: { type: 'api', apiUrl: '/system/dept/list-all-simple' } },
    { field: 'postIds', label: '岗位', type: 'select', span: 12, props: { mode: 'multiple' } },
    { field: 'remark', label: '备注', type: 'textarea', span: 24 },
  ],
}

/** 请假申请表单模板 */
export const leaveFormTemplate: FormSchema = {
  code: 'tpl_leave_form',
  name: '请假申请表单',
  type: 'form',
  layout: {
    type: 'horizontal',
    labelWidth: 100,
    columns: 2,
  },
  fields: [
    { field: 'leaveType', label: '请假类型', type: 'select', required: true, span: 12, options: [
      { label: '年假', value: 'annual' },
      { label: '事假', value: 'personal' },
      { label: '病假', value: 'sick' },
      { label: '婚假', value: 'marriage' },
      { label: '产假', value: 'maternity' },
    ]},
    { field: 'days', label: '请假天数', type: 'number', required: true, span: 12, props: { min: 0.5, step: 0.5 } },
    { field: 'startDate', label: '开始日期', type: 'date', required: true, span: 12 },
    { field: 'endDate', label: '结束日期', type: 'date', required: true, span: 12 },
    { field: 'reason', label: '请假原因', type: 'textarea', required: true, span: 24 },
    { field: 'attachment', label: '附件', type: 'upload', span: 24 },
  ],
  linkages: [
    {
      id: 'sick_attachment',
      trigger: 'leaveType',
      condition: "leaveType === 'sick'",
      actions: [
        { type: 'setRequired', target: 'attachment', value: true },
      ],
    },
  ],
}

// ========== 列表模板 ==========

/** 用户列表模板 */
export const userListTemplate: ListSchema = {
  code: 'tpl_user_list',
  name: '用户管理列表',
  type: 'list',
  query: {
    fields: [
      { field: 'username', label: '用户名', type: 'input', span: 6 },
      { field: 'mobile', label: '手机号', type: 'input', span: 6 },
      { field: 'status', label: '状态', type: 'select', span: 6, options: [
        { label: '正常', value: 0 },
        { label: '禁用', value: 1 },
      ]},
      { field: 'createTime', label: '创建时间', type: 'dateRange', span: 6 },
    ],
    layout: { columns: 4 },
  },
  table: {
    columns: [
      { field: 'username', title: '用户名', width: 120 },
      { field: 'nickname', title: '昵称', width: 120 },
      { field: 'deptName', title: '部门', width: 150 },
      { field: 'mobile', title: '手机号', width: 120 },
      { field: 'status', title: '状态', width: 80, type: 'switch' },
      { field: 'createTime', title: '创建时间', width: 160, type: 'datetime' },
    ],
    rowKey: 'id',
    selection: true,
    pagination: { pageSize: 10 },
  },
  toolbar: {
    buttons: [
      { key: 'create', label: '新增用户', type: 'create', icon: 'lucide:plus', position: 'toolbar' },
      { key: 'export', label: '导出', type: 'export', icon: 'lucide:download', position: 'toolbar' },
      { key: 'edit', label: '编辑', type: 'edit', icon: 'lucide:edit', position: 'row' },
      { key: 'delete', label: '删除', type: 'delete', icon: 'lucide:trash-2', position: 'row', confirm: '确定删除该用户?' },
    ],
  },
  api: {
    list: '/system/user/page',
    delete: '/system/user/delete',
    export: '/system/user/export',
  },
}

/** 订单列表模板 */
export const orderListTemplate: ListSchema = {
  code: 'tpl_order_list',
  name: '订单管理列表',
  type: 'list',
  query: {
    fields: [
      { field: 'orderNo', label: '订单号', type: 'input', span: 6 },
      { field: 'customerName', label: '客户名称', type: 'input', span: 6 },
      { field: 'status', label: '状态', type: 'select', span: 6, options: [
        { label: '待审核', value: 0 },
        { label: '已审核', value: 1 },
        { label: '已发货', value: 2 },
        { label: '已完成', value: 3 },
        { label: '已取消', value: -1 },
      ]},
      { field: 'orderDate', label: '订单日期', type: 'dateRange', span: 6 },
    ],
    layout: { columns: 4 },
  },
  table: {
    columns: [
      { field: 'orderNo', title: '订单号', width: 150, fixed: 'left' },
      { field: 'customerName', title: '客户名称', width: 150 },
      { field: 'totalAmount', title: '订单金额', width: 120, type: 'number', align: 'right' },
      { field: 'status', title: '状态', width: 100, type: 'tag' },
      { field: 'orderDate', title: '订单日期', width: 120, type: 'date' },
      { field: 'createTime', title: '创建时间', width: 160, type: 'datetime' },
    ],
    rowKey: 'id',
    selection: true,
    pagination: { pageSize: 10 },
  },
  toolbar: {
    buttons: [
      { key: 'create', label: '新建订单', type: 'create', icon: 'lucide:plus', position: 'toolbar' },
      { key: 'view', label: '查看', type: 'view', icon: 'lucide:eye', position: 'row' },
      { key: 'edit', label: '编辑', type: 'edit', icon: 'lucide:edit', position: 'row' },
    ],
  },
  api: {
    list: '/order/page',
  },
}

// ========== 主从表模板 ==========

/** 订单主从表模板 */
export const orderMasterDetailTemplate: MasterDetailSchema = {
  code: 'tpl_order_md',
  name: '订单主从表',
  type: 'master-detail',
  master: {
    title: '订单信息',
    fields: [
      { field: 'orderNo', label: '订单号', type: 'input', required: true, span: 12, props: { disabled: true } },
      { field: 'customerName', label: '客户名称', type: 'input', required: true, span: 12 },
      { field: 'orderDate', label: '订单日期', type: 'date', required: true, span: 12 },
      { field: 'deliveryDate', label: '交货日期', type: 'date', span: 12 },
      { field: 'totalAmount', label: '订单金额', type: 'number', span: 12, props: { disabled: true } },
      { field: 'status', label: '状态', type: 'select', span: 12, options: [
        { label: '草稿', value: 0 },
        { label: '已提交', value: 1 },
      ]},
      { field: 'remark', label: '备注', type: 'textarea', span: 24 },
    ],
    layout: { type: 'horizontal', labelWidth: 100, columns: 2 },
  },
  details: [
    {
      key: 'items',
      title: '订单明细',
      relationField: 'orderId',
      columns: [
        { field: 'productCode', title: '产品编码', type: 'input', width: 120 },
        { field: 'productName', title: '产品名称', type: 'input', width: 150 },
        { field: 'unit', title: '单位', type: 'select', width: 80 },
        { field: 'quantity', title: '数量', type: 'inputNumber', width: 100 },
        { field: 'price', title: '单价', type: 'inputNumber', width: 100 },
        { field: 'amount', title: '金额', type: 'number', width: 100 },
      ],
      editable: true,
    },
    {
      key: 'logistics',
      title: '物流信息',
      relationField: 'orderId',
      columns: [
        { field: 'expressNo', title: '快递单号', type: 'input', width: 150 },
        { field: 'expressCompany', title: '快递公司', type: 'select', width: 120 },
        { field: 'shipDate', title: '发货日期', type: 'date', width: 120 },
        { field: 'status', title: '状态', type: 'select', width: 100 },
      ],
      editable: true,
    },
  ],
  layout: {
    type: 'tab',
    masterPosition: 'top',
  },
  api: {
    get: '/order/get',
    save: '/order/save',
  },
}

// ========== 模板列表 ==========

export const formTemplates = [
  { code: 'tpl_user_form', name: '用户信息表单', template: userFormTemplate },
  { code: 'tpl_leave_form', name: '请假申请表单', template: leaveFormTemplate },
]

export const listTemplates = [
  { code: 'tpl_user_list', name: '用户管理列表', template: userListTemplate },
  { code: 'tpl_order_list', name: '订单管理列表', template: orderListTemplate },
]

export const masterDetailTemplates = [
  { code: 'tpl_order_md', name: '订单主从表', template: orderMasterDetailTemplate },
]

export const allTemplates = [
  ...formTemplates.map(t => ({ ...t, type: 'form' })),
  ...listTemplates.map(t => ({ ...t, type: 'list' })),
  ...masterDetailTemplates.map(t => ({ ...t, type: 'master-detail' })),
]

export default allTemplates
