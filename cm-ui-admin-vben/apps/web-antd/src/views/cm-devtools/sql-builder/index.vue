<script lang="ts" setup>
/**
 * CooMeng Dev Tools - SQL Builder 测试
 * SQL 可视化构建器测试（从 MG-A 迁移）
 */
import { ref, computed } from 'vue'
import { Page } from '@vben/common-ui'
import { message } from 'ant-design-vue'

defineOptions({ name: 'CmDevtoolsSqlBuilder' })

// 模拟字段数据
const mockFields = ref([
  { field: 'id', label: 'ID' },
  { field: 'order_no', label: '订单编号' },
  { field: 'order_date', label: '订单日期' },
  { field: 'customer_name', label: '客户名称' },
  { field: 'amount', label: '订单金额' },
  { field: 'status', label: '状态' },
  { field: 'create_by', label: '创建人' },
  { field: 'create_date', label: '创建时间' }
])

// SQL 配置
const sqlConfig = ref({
  table: 't_order',
  alias: 'o',
  fields: ['o.id', 'o.order_no', 'o.order_date', 'o.customer_name', 'o.amount'],
  limit: 100,
  offset: 0
})

// WHERE 条件
const whereConditions = ref([
  { id: 1, field: 'o.status', operator: '!=', value: 'deleted', logic: 'AND' },
  { id: 2, field: 'o.order_date', operator: '>=', value: '${startDate}', logic: 'AND' },
])

// ORDER BY
const orderBy = ref([
  { id: 1, field: 'o.order_date', direction: 'DESC' },
  { id: 2, field: 'o.id', direction: 'ASC' },
])

// 操作符列表
const operators = [
  { value: '=', label: '等于 (=)' },
  { value: '!=', label: '不等于 (!=)' },
  { value: '>', label: '大于 (>)' },
  { value: '<', label: '小于 (<)' },
  { value: '>=', label: '大于等于 (>=)' },
  { value: '<=', label: '小于等于 (<=)' },
  { value: 'LIKE', label: '包含 (LIKE)' },
  { value: 'NOT LIKE', label: '不包含 (NOT LIKE)' },
  { value: 'IN', label: '在列表中 (IN)' },
  { value: 'NOT IN', label: '不在列表中 (NOT IN)' },
  { value: 'IS NULL', label: '为空 (IS NULL)' },
  { value: 'IS NOT NULL', label: '不为空 (IS NOT NULL)' },
  { value: 'BETWEEN', label: '范围 (BETWEEN)' },
]

// 生成的 SQL
const generatedSql = computed(() => {
  const fields = sqlConfig.value.fields.join(', ')
  const table = `${sqlConfig.value.table} ${sqlConfig.value.alias}`

  let sql = `SELECT ${fields}\nFROM ${table}`

  // WHERE
  if (whereConditions.value.length > 0) {
    const whereClauses = whereConditions.value.map((c, i) => {
      const prefix = i === 0 ? '' : `${c.logic} `
      if (['IS NULL', 'IS NOT NULL'].includes(c.operator)) {
        return `${prefix}${c.field} ${c.operator}`
      }
      return `${prefix}${c.field} ${c.operator} '${c.value}'`
    })
    sql += `\nWHERE ${whereClauses.join('\n      ')}`
  }

  // ORDER BY
  if (orderBy.value.length > 0) {
    const orderClauses = orderBy.value.map(o => `${o.field} ${o.direction}`)
    sql += `\nORDER BY ${orderClauses.join(', ')}`
  }

  // LIMIT
  if (sqlConfig.value.limit) {
    sql += `\nLIMIT ${sqlConfig.value.limit}`
    if (sqlConfig.value.offset) {
      sql += ` OFFSET ${sqlConfig.value.offset}`
    }
  }

  return sql
})

// 添加 WHERE 条件
function addWhereCondition() {
  whereConditions.value.push({
    id: Date.now(),
    field: '',
    operator: '=',
    value: '',
    logic: 'AND'
  })
}

// 删除 WHERE 条件
function removeWhereCondition(id: number) {
  const index = whereConditions.value.findIndex(c => c.id === id)
  if (index > -1) {
    whereConditions.value.splice(index, 1)
  }
}

// 添加 ORDER BY
function addOrderBy() {
  orderBy.value.push({
    id: Date.now(),
    field: '',
    direction: 'ASC'
  })
}

// 删除 ORDER BY
function removeOrderBy(id: number) {
  const index = orderBy.value.findIndex(o => o.id === id)
  if (index > -1) {
    orderBy.value.splice(index, 1)
  }
}

// 复制 SQL
function copySql() {
  navigator.clipboard.writeText(generatedSql.value)
  message.success('SQL 已复制到剪贴板')
}

// 加载简单示例
function loadSimpleDemo() {
  sqlConfig.value = {
    table: 't_order',
    alias: 'o',
    fields: ['o.id', 'o.order_no', 'o.order_date', 'o.customer_name', 'o.amount'],
    limit: 100,
    offset: 0
  }
  whereConditions.value = []
  orderBy.value = []
  message.success('简单示例已加载')
}

// 加载演示数据
function loadDemoData() {
  sqlConfig.value = {
    table: 't_order',
    alias: 'o',
    fields: ['o.id', 'o.order_no', 'o.order_date', 'o.customer_name', 'o.amount', 'o.status'],
    limit: 100,
    offset: 0
  }
  whereConditions.value = [
    { id: 1, field: 'o.status', operator: '!=', value: 'deleted', logic: 'AND' },
    { id: 2, field: 'o.order_date', operator: '>=', value: '${startDate}', logic: 'AND' },
    { id: 3, field: 'o.amount', operator: '>', value: '1000', logic: 'AND' },
  ]
  orderBy.value = [
    { id: 1, field: 'o.order_date', direction: 'DESC' },
    { id: 2, field: 'o.id', direction: 'ASC' },
  ]
  message.success('演示数据已加载')
}

</script>

<template>
  <Page title="SQL Builder 测试">
    <a-card :bordered="false">
      <template #title>
        <span>SQL 可视化构建器测试</span>
      </template>
      <template #extra>
        <div style="display: flex; gap: 16px;">
          <a-button type="primary" @click="loadDemoData">加载演示数据</a-button>
          <a-button @click="loadSimpleDemo">简单示例</a-button>
        </div>
      </template>

      <a-row :gutter="16">
        <!-- 左侧：配置区 -->
        <a-col :span="12">
          <!-- 基本配置 -->
          <a-card title="基本配置" size="small" style="margin-bottom: 16px">
            <a-form layout="vertical">
              <a-row :gutter="12">
                <a-col :span="12">
                  <a-form-item label="表名">
                    <a-input v-model:value="sqlConfig.table" placeholder="表名" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="别名">
                    <a-input v-model:value="sqlConfig.alias" placeholder="别名" />
                  </a-form-item>
                </a-col>
              </a-row>
              <a-form-item label="查询字段">
                <a-select
                  v-model:value="sqlConfig.fields"
                  mode="tags"
                  placeholder="选择或输入字段"
                  style="width: 100%"
                />
              </a-form-item>
              <a-row :gutter="12">
                <a-col :span="12">
                  <a-form-item label="LIMIT">
                    <a-input-number v-model:value="sqlConfig.limit" :min="0" style="width: 100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="OFFSET">
                    <a-input-number v-model:value="sqlConfig.offset" :min="0" style="width: 100%" />
                  </a-form-item>
                </a-col>
              </a-row>
            </a-form>
          </a-card>

          <!-- WHERE 条件 -->
          <a-card size="small" style="margin-bottom: 16px">
            <template #title>
              <a-space :size="8">
                <span>WHERE 条件</span>
                <a-button size="small" type="link" @click="addWhereCondition">+ 添加条件</a-button>
              </a-space>
            </template>
            <div v-for="(cond, index) in whereConditions" :key="cond.id" style="margin-bottom: 8px">
              <a-space :size="8" style="width: 100%">
                <a-select v-if="index > 0" v-model:value="cond.logic" style="width: 80px">
                  <a-select-option value="AND">AND</a-select-option>
                  <a-select-option value="OR">OR</a-select-option>
                </a-select>
                <a-input v-model:value="cond.field" placeholder="字段" style="width: 120px" />
                <a-select v-model:value="cond.operator" style="width: 140px">
                  <a-select-option v-for="op in operators" :key="op.value" :value="op.value">
                    {{ op.label }}
                  </a-select-option>
                </a-select>
                <a-input v-model:value="cond.value" placeholder="值" style="width: 120px" />
                <a-button type="text" danger size="small" @click="removeWhereCondition(cond.id)">删除</a-button>
              </a-space>
            </div>
            <a-empty v-if="whereConditions.length === 0" description="暂无条件" :image="null" />
          </a-card>

          <!-- ORDER BY -->
          <a-card size="small">
            <template #title>
              <a-space :size="8">
                <span>ORDER BY</span>
                <a-button size="small" type="link" @click="addOrderBy">+ 添加排序</a-button>
              </a-space>
            </template>
            <div v-for="order in orderBy" :key="order.id" style="margin-bottom: 8px">
              <a-space :size="8">
                <a-input v-model:value="order.field" placeholder="字段" style="width: 160px" />
                <a-select v-model:value="order.direction" style="width: 100px">
                  <a-select-option value="ASC">ASC</a-select-option>
                  <a-select-option value="DESC">DESC</a-select-option>
                </a-select>
                <a-button type="text" danger size="small" @click="removeOrderBy(order.id)">删除</a-button>
              </a-space>
            </div>
            <a-empty v-if="orderBy.length === 0" description="暂无排序" :image="null" />
          </a-card>
        </a-col>

        <!-- 右侧：SQL 预览 -->
        <a-col :span="12">
          <a-card title="生成的 SQL" size="small">
            <template #extra>
              <a-button size="small" @click="copySql">复制</a-button>
            </template>
            <pre style="background: #f5f5f5; padding: 16px; border-radius: 4px; margin: 0; overflow: auto; min-height: 300px; font-family: 'Monaco', 'Menlo', monospace; font-size: 13px">{{ generatedSql }}</pre>
          </a-card>
        </a-col>
      </a-row>
    </a-card>
  </Page>
</template>
