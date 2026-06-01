<script lang="ts" setup>
/**
 * SQL可视化构建器组件
 * 支持: WHERE/ORDER/GROUP/JOIN 条件构建
 */
import { ref, computed, watch } from 'vue'
import { IconifyIcon } from '@vben/icons'

interface WhereCondition {
  id: string
  field: string
  operator: string
  value: string
  logic: 'AND' | 'OR'
}

interface OrderItem {
  field: string
  direction: 'ASC' | 'DESC'
}

interface JoinItem {
  type: 'INNER' | 'LEFT' | 'RIGHT'
  table: string
  alias: string
  on: string
}

interface GroupItem {
  field: string
}

const props = defineProps<{
  tableName: string
  fields: Array<{ field: string; label: string }>
}>()

const emit = defineEmits<{
  (e: 'update:sql', sql: string): void
}>()

const whereConditions = ref<WhereCondition[]>([])
const orderItems = ref<OrderItem[]>([])
const groupItems = ref<GroupItem[]>([])
const joinItems = ref<JoinItem[]>([])
const selectedFields = ref<string[]>([])

const operators = [
  { value: '=', label: '等于 =' },
  { value: '!=', label: '不等于 !=' },
  { value: '>', label: '大于 >' },
  { value: '<', label: '小于 <' },
  { value: '>=', label: '大于等于 >=' },
  { value: '<=', label: '小于等于 <=' },
  { value: 'LIKE', label: '包含 LIKE' },
  { value: 'NOT LIKE', label: '不包含 NOT LIKE' },
  { value: 'IN', label: '在列表 IN' },
  { value: 'NOT IN', label: '不在列表 NOT IN' },
  { value: 'IS NULL', label: '为空 IS NULL' },
  { value: 'IS NOT NULL', label: '不为空 IS NOT NULL' },
  { value: 'BETWEEN', label: '范围 BETWEEN' },
]

const joinTypes = [
  { value: 'INNER', label: 'INNER JOIN' },
  { value: 'LEFT', label: 'LEFT JOIN' },
  { value: 'RIGHT', label: 'RIGHT JOIN' },
]

const fieldOptions = computed(() =>
  props.fields.map(f => ({ label: `${f.label} (${f.field})`, value: f.field }))
)

// 生成SQL
const generatedSql = computed(() => {
  let sql = 'SELECT '

  // SELECT 字段
  if (selectedFields.value.length) {
    sql += selectedFields.value.join(', ')
  } else {
    sql += '*'
  }

  // FROM
  sql += `\nFROM ${props.tableName || 'table_name'}`

  // JOIN
  joinItems.value.forEach(join => {
    if (join.table) {
      sql += `\n${join.type} JOIN ${join.table}`
      if (join.alias) sql += ` AS ${join.alias}`
      if (join.on) sql += ` ON ${join.on}`
    }
  })

  // WHERE
  if (whereConditions.value.length) {
    sql += '\nWHERE '
    whereConditions.value.forEach((cond, idx) => {
      if (idx > 0) sql += ` ${cond.logic} `
      if (['IS NULL', 'IS NOT NULL'].includes(cond.operator)) {
        sql += `${cond.field} ${cond.operator}`
      } else if (cond.operator === 'LIKE' || cond.operator === 'NOT LIKE') {
        sql += `${cond.field} ${cond.operator} '%${cond.value}%'`
      } else if (cond.operator === 'IN' || cond.operator === 'NOT IN') {
        sql += `${cond.field} ${cond.operator} (${cond.value})`
      } else if (cond.operator === 'BETWEEN') {
        sql += `${cond.field} BETWEEN ${cond.value}`
      } else {
        sql += `${cond.field} ${cond.operator} '${cond.value}'`
      }
    })
  }

  // GROUP BY
  if (groupItems.value.length) {
    sql += '\nGROUP BY ' + groupItems.value.map(g => g.field).join(', ')
  }

  // ORDER BY
  if (orderItems.value.length) {
    sql += '\nORDER BY ' + orderItems.value.map(o => `${o.field} ${o.direction}`).join(', ')
  }

  return sql
})

watch(generatedSql, (sql) => {
  emit('update:sql', sql)
}, { immediate: true })

function addWhereCondition() {
  whereConditions.value.push({
    id: `cond_${Date.now()}`,
    field: props.fields[0]?.field || '',
    operator: '=',
    value: '',
    logic: 'AND'
  })
}

function removeWhereCondition(index: number) {
  whereConditions.value.splice(index, 1)
}

function addOrderItem() {
  orderItems.value.push({
    field: props.fields[0]?.field || '',
    direction: 'ASC'
  })
}

function removeOrderItem(index: number) {
  orderItems.value.splice(index, 1)
}

function addGroupItem() {
  groupItems.value.push({
    field: props.fields[0]?.field || ''
  })
}

function removeGroupItem(index: number) {
  groupItems.value.splice(index, 1)
}

function addJoinItem() {
  joinItems.value.push({
    type: 'LEFT',
    table: '',
    alias: '',
    on: ''
  })
}

function removeJoinItem(index: number) {
  joinItems.value.splice(index, 1)
}
</script>

<template>
  <div class="sql-builder">
    <a-tabs size="small">
      <!-- SELECT -->
      <a-tab-pane key="select" tab="字段选择">
        <div class="builder-section">
          <a-checkbox-group v-model:value="selectedFields" style="width: 100%">
            <a-row :gutter="[8, 8]">
              <a-col v-for="f in fields" :key="f.field" :span="8">
                <a-checkbox :value="f.field">{{ f.label }}</a-checkbox>
              </a-col>
            </a-row>
          </a-checkbox-group>
          <div class="tip">不选择则默认 SELECT *</div>
        </div>
      </a-tab-pane>

      <!-- WHERE -->
      <a-tab-pane key="where" tab="查询条件">
        <div class="builder-section">
          <a-button type="dashed" size="small" block @click="addWhereCondition">
            <IconifyIcon icon="lucide:plus" /> 添加条件
          </a-button>
          <div v-for="(cond, idx) in whereConditions" :key="cond.id" class="condition-row">
            <a-select v-if="idx > 0" v-model:value="cond.logic" style="width: 80px" size="small">
              <a-select-option value="AND">AND</a-select-option>
              <a-select-option value="OR">OR</a-select-option>
            </a-select>
            <a-select v-model:value="cond.field" :options="fieldOptions" style="width: 140px" size="small" />
            <a-select v-model:value="cond.operator" style="width: 120px" size="small">
              <a-select-option v-for="op in operators" :key="op.value" :value="op.value">{{ op.label }}</a-select-option>
            </a-select>
            <a-input
              v-if="!['IS NULL', 'IS NOT NULL'].includes(cond.operator)"
              v-model:value="cond.value"
              placeholder="值"
              style="width: 120px"
              size="small"
            />
            <a-button type="text" size="small" danger @click="removeWhereCondition(idx)">
              <IconifyIcon icon="lucide:x" />
            </a-button>
          </div>
        </div>
      </a-tab-pane>

      <!-- JOIN - 增强版 -->
      <a-tab-pane key="join" tab="表关联">
        <div class="builder-section">
          <a-alert type="info" show-icon style="margin-bottom: 12px">
            <template #message>
              支持多表JOIN，可配置关联类型、表名、别名和ON条件
            </template>
          </a-alert>
          <a-button type="dashed" size="small" block @click="addJoinItem">
            <IconifyIcon icon="lucide:plus" /> 添加表关联
          </a-button>
          <div v-for="(join, idx) in joinItems" :key="idx" class="join-card">
            <div class="join-header">
              <span class="join-index">关联 {{ idx + 1 }}</span>
              <a-button type="text" size="small" danger @click="removeJoinItem(idx)">
                <IconifyIcon icon="lucide:trash-2" />
              </a-button>
            </div>
            <div class="join-body">
              <a-row :gutter="8">
                <a-col :span="8">
                  <a-form-item label="关联类型" style="margin-bottom: 8px">
                    <a-select v-model:value="join.type" size="small">
                      <a-select-option v-for="jt in joinTypes" :key="jt.value" :value="jt.value">
                        <span :class="['join-type-' + jt.value.toLowerCase()]">{{ jt.label }}</span>
                      </a-select-option>
                    </a-select>
                  </a-form-item>
                </a-col>
                <a-col :span="10">
                  <a-form-item label="关联表名" style="margin-bottom: 8px">
                    <a-input v-model:value="join.table" placeholder="如: sys_dept" size="small" />
                  </a-form-item>
                </a-col>
                <a-col :span="6">
                  <a-form-item label="别名" style="margin-bottom: 8px">
                    <a-input v-model:value="join.alias" placeholder="如: d" size="small" />
                  </a-form-item>
                </a-col>
              </a-row>
              <a-form-item label="ON条件" style="margin-bottom: 0">
                <a-input v-model:value="join.on" placeholder="如: t.dept_id = d.id" size="small" />
                <div class="join-tip">
                  <span>示例: </span>
                  <code @click="join.on = `${tableName}.${join.alias || 'xxx'}_id = ${join.alias || 'xxx'}.id`">
                    {{ tableName }}.{{ join.alias || 'xxx' }}_id = {{ join.alias || 'xxx' }}.id
                  </code>
                </div>
              </a-form-item>
            </div>
          </div>
          <div v-if="joinItems.length" class="join-preview">
            <div class="preview-title">关联预览</div>
            <div class="preview-diagram">
              <div class="table-node main">{{ tableName || 'main_table' }}</div>
              <template v-for="(join, idx) in joinItems" :key="idx">
                <div class="join-arrow" :class="join.type.toLowerCase()">
                  <span>{{ join.type }}</span>
                </div>
                <div class="table-node">{{ join.table || '?' }}{{ join.alias ? ` (${join.alias})` : '' }}</div>
              </template>
            </div>
          </div>
        </div>
      </a-tab-pane>

      <!-- ORDER BY -->
      <a-tab-pane key="order" tab="排序">
        <div class="builder-section">
          <a-button type="dashed" size="small" block @click="addOrderItem">
            <IconifyIcon icon="lucide:plus" /> 添加排序
          </a-button>
          <div v-for="(order, idx) in orderItems" :key="idx" class="order-row">
            <a-select v-model:value="order.field" :options="fieldOptions" style="width: 200px" size="small" />
            <a-radio-group v-model:value="order.direction" button-style="solid" size="small">
              <a-radio-button value="ASC">升序</a-radio-button>
              <a-radio-button value="DESC">降序</a-radio-button>
            </a-radio-group>
            <a-button type="text" size="small" danger @click="removeOrderItem(idx)">
              <IconifyIcon icon="lucide:x" />
            </a-button>
          </div>
        </div>
      </a-tab-pane>

      <!-- GROUP BY -->
      <a-tab-pane key="group" tab="分组">
        <div class="builder-section">
          <a-button type="dashed" size="small" block @click="addGroupItem">
            <IconifyIcon icon="lucide:plus" /> 添加分组
          </a-button>
          <div v-for="(group, idx) in groupItems" :key="idx" class="group-row">
            <a-select v-model:value="group.field" :options="fieldOptions" style="width: 200px" size="small" />
            <a-button type="text" size="small" danger @click="removeGroupItem(idx)">
              <IconifyIcon icon="lucide:x" />
            </a-button>
          </div>
        </div>
      </a-tab-pane>
    </a-tabs>

    <!-- SQL预览 -->
    <div class="sql-preview">
      <div class="preview-header">
        <span>SQL预览</span>
        <a-button type="link" size="small" @click="navigator.clipboard.writeText(generatedSql)">
          <IconifyIcon icon="lucide:copy" /> 复制
        </a-button>
      </div>
      <pre class="sql-code">{{ generatedSql }}</pre>
    </div>
  </div>
</template>

<style scoped>
.sql-builder {
  padding: 12px;
}

.builder-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 0;
}

.condition-row,
.order-row,
.group-row,
.join-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  background: #fafafa;
  border-radius: 4px;
}

.tip {
  font-size: 12px;
  color: #999;
  margin-top: 8px;
}

.sql-preview {
  margin-top: 16px;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  overflow: hidden;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #fafafa;
  border-bottom: 1px solid #e8e8e8;
  font-weight: 500;
}

.sql-code {
  margin: 0;
  padding: 12px;
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 12px;
  line-height: 1.6;
  background: #f5f5f5;
  color: #333;
  white-space: pre-wrap;
  word-break: break-all;
}

/* JOIN增强样式 */
.join-card {
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  margin-top: 8px;
  overflow: hidden;
}

.join-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #fafafa;
  border-bottom: 1px solid #e8e8e8;
}

.join-index {
  font-weight: 500;
  font-size: 13px;
}

.join-body {
  padding: 12px;
}

.join-tip {
  font-size: 11px;
  color: #999;
  margin-top: 4px;
}

.join-tip code {
  color: #1890ff;
  cursor: pointer;
  padding: 2px 4px;
  background: #f0f5ff;
  border-radius: 2px;
}

.join-tip code:hover {
  background: #e6f7ff;
}

.join-type-inner { color: #52c41a; }
.join-type-left { color: #1890ff; }
.join-type-right { color: #faad14; }

.join-preview {
  margin-top: 16px;
  padding: 12px;
  background: #f5f5f5;
  border-radius: 6px;
}

.preview-title {
  font-size: 12px;
  color: #666;
  margin-bottom: 8px;
}

.preview-diagram {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.table-node {
  padding: 6px 12px;
  background: #fff;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  font-size: 12px;
  font-family: monospace;
}

.table-node.main {
  border-color: #1890ff;
  background: #e6f7ff;
}

.join-arrow {
  display: flex;
  align-items: center;
  font-size: 10px;
  color: #999;
}

.join-arrow::before,
.join-arrow::after {
  content: '';
  width: 20px;
  height: 1px;
  background: #d9d9d9;
}

.join-arrow.inner { color: #52c41a; }
.join-arrow.left { color: #1890ff; }
.join-arrow.right { color: #faad14; }
</style>
