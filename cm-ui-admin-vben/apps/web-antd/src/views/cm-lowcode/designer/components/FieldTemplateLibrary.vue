<script lang="ts" setup>
/**
 * 字段模板库组件
 * 预设常用字段配置模板，一键添加
 */
import { ref, computed } from 'vue'
import { IconifyIcon } from '@vben/icons'
import { pinyinMatch } from '#/utils/pinyinSearch'

const emit = defineEmits<{
  (e: 'select', template: any): void
  (e: 'selectBatch', templates: any[]): void
}>()

// 字段模板定义
const fieldTemplates = ref([
  // 基础信息类
  {
    id: 'id',
    name: 'ID主键',
    category: 'basic',
    field: 'id',
    label: 'ID',
    type: 'number',
    hidden: true,
    config: { isPrimaryKey: true }
  },
  {
    id: 'name',
    name: '名称',
    category: 'basic',
    field: 'name',
    label: '名称',
    type: 'input',
    required: true,
    config: { maxLength: 100 }
  },
  {
    id: 'code',
    name: '编码',
    category: 'basic',
    field: 'code',
    label: '编码',
    type: 'input',
    required: true,
    config: { maxLength: 50, pattern: '^[a-zA-Z0-9_]+$' }
  },
  {
    id: 'title',
    name: '标题',
    category: 'basic',
    field: 'title',
    label: '标题',
    type: 'input',
    required: true,
    config: { maxLength: 200 }
  },
  {
    id: 'description',
    name: '描述',
    category: 'basic',
    field: 'description',
    label: '描述',
    type: 'textarea',
    config: { rows: 3, maxLength: 500 }
  },
  {
    id: 'remark',
    name: '备注',
    category: 'basic',
    field: 'remark',
    label: '备注',
    type: 'textarea',
    config: { rows: 2, maxLength: 500 }
  },
  {
    id: 'sort',
    name: '排序号',
    category: 'basic',
    field: 'sort',
    label: '排序',
    type: 'number',
    config: { min: 0, max: 9999, defaultValue: 0 }
  },

  // 状态类
  {
    id: 'status',
    name: '状态',
    category: 'status',
    field: 'status',
    label: '状态',
    type: 'select',
    config: {
      dictType: 'common_status',
      options: [
        { label: '启用', value: 1 },
        { label: '禁用', value: 0 }
      ]
    }
  },
  {
    id: 'enabled',
    name: '启用开关',
    category: 'status',
    field: 'enabled',
    label: '是否启用',
    type: 'switch',
    config: { defaultValue: true }
  },
  {
    id: 'deleted',
    name: '删除标记',
    category: 'status',
    field: 'deleted',
    label: '是否删除',
    type: 'switch',
    hidden: true,
    config: { defaultValue: false }
  },

  // 用户相关
  {
    id: 'userId',
    name: '用户ID',
    category: 'user',
    field: 'userId',
    label: '用户',
    type: 'userSelector',
    config: { multiple: false }
  },
  {
    id: 'userName',
    name: '用户名',
    category: 'user',
    field: 'userName',
    label: '用户名',
    type: 'input',
    config: { maxLength: 50 }
  },
  {
    id: 'phone',
    name: '手机号',
    category: 'user',
    field: 'phone',
    label: '手机号',
    type: 'input',
    config: { pattern: '^1[3-9]\\d{9}$', maxLength: 11 }
  },
  {
    id: 'email',
    name: '邮箱',
    category: 'user',
    field: 'email',
    label: '邮箱',
    type: 'input',
    config: { pattern: '^\\S+@\\S+\\.\\S+$' }
  },
  {
    id: 'avatar',
    name: '头像',
    category: 'user',
    field: 'avatar',
    label: '头像',
    type: 'uploadImage',
    config: { maxCount: 1, crop: true, cropRatio: 1 }
  },

  // 组织相关
  {
    id: 'deptId',
    name: '部门ID',
    category: 'org',
    field: 'deptId',
    label: '部门',
    type: 'deptSelector',
    config: { showTree: true }
  },
  {
    id: 'deptName',
    name: '部门名称',
    category: 'org',
    field: 'deptName',
    label: '部门',
    type: 'input',
    readonly: true
  },

  // 时间相关
  {
    id: 'createTime',
    name: '创建时间',
    category: 'time',
    field: 'createTime',
    label: '创建时间',
    type: 'datetime',
    readonly: true,
    config: { format: 'YYYY-MM-DD HH:mm:ss', defaultValue: 'dynamic:now' }
  },
  {
    id: 'updateTime',
    name: '更新时间',
    category: 'time',
    field: 'updateTime',
    label: '更新时间',
    type: 'datetime',
    readonly: true,
    config: { format: 'YYYY-MM-DD HH:mm:ss' }
  },
  {
    id: 'date',
    name: '日期',
    category: 'time',
    field: 'date',
    label: '日期',
    type: 'date',
    config: { format: 'YYYY-MM-DD' }
  },
  {
    id: 'dateRange',
    name: '日期范围',
    category: 'time',
    field: 'dateRange',
    label: '日期范围',
    type: 'dateRange',
    config: { format: 'YYYY-MM-DD' }
  },

  // 金额相关
  {
    id: 'amount',
    name: '金额',
    category: 'money',
    field: 'amount',
    label: '金额',
    type: 'number',
    config: { precision: 2, min: 0, prefix: '¥' }
  },
  {
    id: 'price',
    name: '单价',
    category: 'money',
    field: 'price',
    label: '单价',
    type: 'number',
    config: { precision: 2, min: 0 }
  },
  {
    id: 'quantity',
    name: '数量',
    category: 'money',
    field: 'quantity',
    label: '数量',
    type: 'number',
    config: { precision: 0, min: 0 }
  },
  {
    id: 'total',
    name: '合计金额',
    category: 'money',
    field: 'total',
    label: '合计',
    type: 'formulaField',
    readonly: true,
    config: { formula: '{price} * {quantity}', precision: 2 }
  },

  // 审批流程
  {
    id: 'creator',
    name: '创建人',
    category: 'audit',
    field: 'creator',
    label: '创建人',
    type: 'input',
    readonly: true,
    config: { defaultValue: 'dynamic:currentUserName' }
  },
  {
    id: 'approver',
    name: '审批人',
    category: 'audit',
    field: 'approver',
    label: '审批人',
    type: 'userSelector',
    config: { multiple: false }
  },
  {
    id: 'approveStatus',
    name: '审批状态',
    category: 'audit',
    field: 'approveStatus',
    label: '审批状态',
    type: 'select',
    config: {
      options: [
        { label: '待提交', value: 0 },
        { label: '审批中', value: 1 },
        { label: '已通过', value: 2 },
        { label: '已拒绝', value: 3 }
      ]
    }
  },
  {
    id: 'approveTime',
    name: '审批时间',
    category: 'audit',
    field: 'approveTime',
    label: '审批时间',
    type: 'datetime',
    readonly: true
  },
  {
    id: 'approveRemark',
    name: '审批意见',
    category: 'audit',
    field: 'approveRemark',
    label: '审批意见',
    type: 'textarea',
    config: { rows: 2 }
  },

  // 服装行业
  {
    id: 'styleNo',
    name: '款号',
    category: 'garment',
    field: 'styleNo',
    label: '款号',
    type: 'input',
    required: true,
    config: { maxLength: 50 }
  },
  {
    id: 'colorName',
    name: '颜色',
    category: 'garment',
    field: 'colorName',
    label: '颜色',
    type: 'select',
    config: { dictType: 'garment_color' }
  },
  {
    id: 'sizeName',
    name: '尺码',
    category: 'garment',
    field: 'sizeName',
    label: '尺码',
    type: 'select',
    config: { dictType: 'garment_size' }
  },
  {
    id: 'fabricName',
    name: '面料',
    category: 'garment',
    field: 'fabricName',
    label: '面料',
    type: 'input',
    config: { maxLength: 200 }
  },
  {
    id: 'fabricComposition',
    name: '成分',
    category: 'garment',
    field: 'fabricComposition',
    label: '面料成分',
    type: 'input',
    config: { maxLength: 200, placeholder: '如：100%棉' }
  },
  {
    id: 'fabricWidth',
    name: '幅宽',
    category: 'garment',
    field: 'fabricWidth',
    label: '幅宽(cm)',
    type: 'number',
    config: { precision: 1, min: 0 }
  },
  {
    id: 'fabricWeight',
    name: '克重',
    category: 'garment',
    field: 'fabricWeight',
    label: '克重(g/m²)',
    type: 'number',
    config: { precision: 1, min: 0 }
  },
  {
    id: 'unitOfMeasure',
    name: '计量单位',
    category: 'garment',
    field: 'unit',
    label: '单位',
    type: 'select',
    config: { dictType: 'erp_unit' }
  },
  {
    id: 'warehouseId',
    name: '仓库',
    category: 'garment',
    field: 'warehouseId',
    label: '仓库',
    type: 'select',
    config: { placeholder: '请选择仓库' }
  },
  {
    id: 'supplierId',
    name: '供应商',
    category: 'garment',
    field: 'supplierId',
    label: '供应商',
    type: 'select',
    config: { placeholder: '请选择供应商' }
  },
  {
    id: 'customerId',
    name: '客户',
    category: 'garment',
    field: 'customerId',
    label: '客户',
    type: 'select',
    config: { placeholder: '请选择客户' }
  },
  {
    id: 'deliveryDate',
    name: '交货日期',
    category: 'garment',
    field: 'deliveryDate',
    label: '交货日期',
    type: 'date',
    config: { format: 'YYYY-MM-DD' }
  },
])

// 预设模板组合
const templateGroups = ref([
  {
    id: 'basic_crud',
    name: '基础CRUD',
    description: 'ID + 名称 + 状态 + 排序 + 创建时间 + 更新时间',
    templates: ['id', 'name', 'status', 'sort', 'createTime', 'updateTime']
  },
  {
    id: 'user_info',
    name: '用户信息',
    description: '用户名 + 手机 + 邮箱 + 头像 + 部门',
    templates: ['userName', 'phone', 'email', 'avatar', 'deptId']
  },
  {
    id: 'order_basic',
    name: '订单基础',
    description: '单价 + 数量 + 合计 + 备注',
    templates: ['price', 'quantity', 'total', 'remark']
  },
  {
    id: 'approve_flow',
    name: '审批流程',
    description: '创建人 + 审批人 + 审批状态 + 审批时间 + 审批意见',
    templates: ['creator', 'approver', 'approveStatus', 'approveTime', 'approveRemark']
  },
  {
    id: 'garment_product',
    name: '服装商品',
    description: '款号 + 颜色 + 尺码 + 面料 + 单位',
    templates: ['styleNo', 'colorName', 'sizeName', 'fabricName', 'unitOfMeasure']
  },
  {
    id: 'garment_purchase',
    name: '采购入库',
    description: '供应商 + 仓库 + 数量 + 单价 + 合计 + 交货日期',
    templates: ['supplierId', 'warehouseId', 'quantity', 'price', 'total', 'deliveryDate']
  },
])

const categories = [
  { key: 'all', label: '全部' },
  { key: 'basic', label: '基础' },
  { key: 'status', label: '状态' },
  { key: 'user', label: '用户' },
  { key: 'org', label: '组织' },
  { key: 'time', label: '时间' },
  { key: 'money', label: '金额' },
  { key: 'audit', label: '审批' },
  { key: 'garment', label: '服装' },
]

const activeCategory = ref('all')
const searchKeyword = ref('')
const selectedTemplates = ref<string[]>([])

const filteredTemplates = computed(() => {
  let list = fieldTemplates.value

  if (activeCategory.value !== 'all') {
    list = list.filter(t => t.category === activeCategory.value)
  }

  if (searchKeyword.value) {
    const kw = searchKeyword.value
    list = list.filter(t =>
      pinyinMatch(t.name, kw) ||
      t.field.toLowerCase().includes(kw.toLowerCase())
    )
  }

  return list
})

function handleSelect(template: any) {
  emit('select', { ...template })
}

function toggleSelect(id: string) {
  const idx = selectedTemplates.value.indexOf(id)
  if (idx >= 0) {
    selectedTemplates.value.splice(idx, 1)
  } else {
    selectedTemplates.value.push(id)
  }
}

function handleBatchAdd() {
  const templates = selectedTemplates.value.map(id =>
    fieldTemplates.value.find(t => t.id === id)
  ).filter(Boolean)
  emit('selectBatch', templates)
  selectedTemplates.value = []
}

function handleGroupAdd(group: any) {
  const templates = group.templates.map((id: string) =>
    fieldTemplates.value.find(t => t.id === id)
  ).filter(Boolean)
  emit('selectBatch', templates)
}
</script>

<template>
  <div class="field-template-library">
    <!-- 搜索和分类 -->
    <div class="library-header">
      <a-input
        v-model:value="searchKeyword"
        placeholder="搜索模板..."
        size="small"
        allow-clear
      >
        <template #prefix>
          <IconifyIcon icon="lucide:search" />
        </template>
      </a-input>
    </div>

    <div class="category-tabs">
      <a-radio-group v-model:value="activeCategory" size="small" button-style="solid">
        <a-radio-button v-for="cat in categories" :key="cat.key" :value="cat.key">
          {{ cat.label }}
        </a-radio-button>
      </a-radio-group>
    </div>

    <!-- 模板组合 -->
    <div v-if="activeCategory === 'all'" class="template-groups">
      <div class="section-title">快速模板组合</div>
      <div class="group-list">
        <div v-for="group in templateGroups" :key="group.id" class="group-item" @click="handleGroupAdd(group)">
          <div class="group-name">{{ group.name }}</div>
          <div class="group-desc">{{ group.description }}</div>
        </div>
      </div>
    </div>

    <!-- 批量操作栏 -->
    <div v-if="selectedTemplates.length" class="batch-actions">
      <span>已选 {{ selectedTemplates.length }} 个</span>
      <a-button type="primary" size="small" @click="handleBatchAdd">批量添加</a-button>
      <a-button size="small" @click="selectedTemplates = []">清空</a-button>
    </div>

    <!-- 模板列表 -->
    <div class="template-list">
      <div
        v-for="template in filteredTemplates"
        :key="template.id"
        class="template-item"
        :class="{ selected: selectedTemplates.includes(template.id) }"
      >
        <a-checkbox
          :checked="selectedTemplates.includes(template.id)"
          @change="toggleSelect(template.id)"
          @click.stop
        />
        <div class="template-content" @click="handleSelect(template)">
          <div class="template-name">{{ template.name }}</div>
          <div class="template-meta">
            <a-tag size="small">{{ template.field }}</a-tag>
            <a-tag size="small" color="blue">{{ template.type }}</a-tag>
            <a-tag v-if="template.required" size="small" color="red">必填</a-tag>
          </div>
        </div>
        <a-button type="link" size="small" @click="handleSelect(template)">
          <IconifyIcon icon="lucide:plus" />
        </a-button>
      </div>
    </div>

    <a-empty v-if="!filteredTemplates.length" description="未找到匹配的模板" />
  </div>
</template>

<style scoped>
.field-template-library {
  padding: 12px;
}

.library-header {
  margin-bottom: 12px;
}

.category-tabs {
  margin-bottom: 12px;
}

.template-groups {
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px dashed #e8e8e8;
}

.section-title {
  font-weight: 500;
  font-size: 13px;
  margin-bottom: 10px;
  color: #666;
}

.group-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.group-item {
  padding: 10px;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.group-item:hover {
  border-color: #1890ff;
  background: #e6f7ff;
}

.group-name {
  font-weight: 500;
  font-size: 13px;
  margin-bottom: 4px;
}

.group-desc {
  font-size: 11px;
  color: #999;
}

.batch-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #e6f7ff;
  border-radius: 4px;
  margin-bottom: 12px;
  font-size: 13px;
}

.template-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.template-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  transition: all 0.2s;
}

.template-item:hover {
  border-color: #1890ff;
}

.template-item.selected {
  background: #e6f7ff;
  border-color: #1890ff;
}

.template-content {
  flex: 1;
  cursor: pointer;
}

.template-name {
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 4px;
}

.template-meta {
  display: flex;
  gap: 4px;
}
</style>
