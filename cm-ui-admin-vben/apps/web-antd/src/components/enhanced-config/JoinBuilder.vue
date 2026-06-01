<script lang="ts" setup>
/**
 * JoinBuilder JOIN关联构建器
 * 从 MG-A 系统迁移，适配 Ant Design Vue
 */
import { ref, computed, watch } from 'vue'
import { Card, Button, Space, Select, Input, Row, Col, Divider, Alert, Empty, Tag, Modal, message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import { generateJoin } from './utils/sql-generator'
import type { JoinConfig, JoinCondition } from './utils/sql-generator'

defineOptions({ name: 'JoinBuilder' })

interface JoinItem extends JoinConfig {
  id?: string
  conditions: (JoinCondition & { id?: string })[]
}

const props = defineProps({
  modelValue: {
    type: Array as () => JoinItem[],
    default: () => []
  },
  showPreview: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['update:modelValue', 'change'])

// 响应式数据
const joins = ref<JoinItem[]>(props.modelValue || [])
let joinIdCounter = 0
let conditionIdCounter = 0

// JOIN 类型选项
const joinTypeOptions = [
  { label: 'INNER JOIN', value: 'INNER' },
  { label: 'LEFT JOIN', value: 'LEFT' },
  { label: 'RIGHT JOIN', value: 'RIGHT' },
  { label: 'FULL JOIN', value: 'FULL' }
]

// 逻辑操作符选项
const logicOptions = [
  { label: 'AND', value: 'AND' },
  { label: 'OR', value: 'OR' }
]

// 比较操作符选项
const operatorOptions = [
  { label: '=', value: '=' },
  { label: '!=', value: '!=' },
  { label: '>', value: '>' },
  { label: '>=', value: '>=' },
  { label: '<', value: '<' },
  { label: '<=', value: '<=' }
]

// 生成的 SQL
const generatedSQL = computed(() => {
  return generateJoin(joins.value) || '-- 暂无 JOIN 关联'
})

// 添加 JOIN
function addJoin() {
  joins.value.push({
    id: `join_${joinIdCounter++}`,
    type: 'INNER',
    table: '',
    alias: '',
    conditions: [{
      id: `condition_${conditionIdCounter++}`,
      leftField: '',
      operator: '=',
      rightField: '',
      logic: 'AND'
    }]
  })
  emitChange()
}

// 移除 JOIN
function removeJoin(index: number) {
  joins.value.splice(index, 1)
  emitChange()
}

// 添加 ON 条件
function addCondition(join: JoinItem) {
  join.conditions.push({
    id: `condition_${conditionIdCounter++}`,
    leftField: '',
    operator: '=',
    rightField: '',
    logic: 'AND'
  })
  emitChange()
}

// 移除 ON 条件
function removeCondition(join: JoinItem, index: number) {
  if (join.conditions.length > 1) {
    join.conditions.splice(index, 1)
    emitChange()
  } else {
    message.warning('至少保留一个 ON 条件')
  }
}

// 清空所有 JOIN
function clearAll() {
  Modal.confirm({
    title: '确认清空',
    content: '确定要清空所有 JOIN 关联吗？',
    onOk: () => {
      joins.value = []
      emitChange()
    }
  })
}

// 复制 SQL
function copySQL() {
  navigator.clipboard.writeText(generatedSQL.value)
  message.success('SQL 已复制到剪贴板')
}

// 触发变更
function emitChange() {
  emit('update:modelValue', joins.value)
  emit('change', joins.value)
}

// 监听变化
watch(joins, () => {
  emitChange()
}, { deep: true })

// 监听 prop 变化
watch(() => props.modelValue, (newValue) => {
  if (newValue && JSON.stringify(newValue) !== JSON.stringify(joins.value)) {
    joins.value = [...newValue]
  }
}, { deep: true })

// 暴露方法
defineExpose({
  getJoins: () => joins.value,
  setJoins: (value: JoinItem[]) => { joins.value = value },
  getSQL: () => generatedSQL.value,
  clear: clearAll
})
</script>

<template>
  <div class="join-builder">
    <Card size="small">
      <template #title>
        <Space :size="8" style="width: 100%; justify-content: space-between">
          <span>JOIN 关联</span>
          <Space :size="8">
            <Button size="small" @click="addJoin">
              <template #icon><IconifyIcon icon="ant-design:plus-outlined" /></template>
              添加关联
            </Button>
            <Button size="small" danger @click="clearAll">
              <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
              清空
            </Button>
          </Space>
        </Space>
      </template>

      <!-- JOIN 列表 -->
      <Space v-if="joins.length > 0" direction="vertical" style="width: 100%">
        <Card
          v-for="(join, index) in joins"
          :key="join.id || index"
          size="small"
          class="join-card"
        >
          <template #title>
            <Space :size="8">
              <Tag color="blue">关联 {{ index + 1 }}</Tag>
            </Space>
          </template>
          <template #extra>
            <Button
              size="small"
              danger
              shape="circle"
              @click="removeJoin(index)"
            >
              <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
            </Button>
          </template>

          <Space direction="vertical" style="width: 100%">
            <!-- JOIN 类型和表名 -->
            <Row :gutter="12">
              <!-- JOIN 类型 -->
              <Col :span="6">
                <div style="margin-bottom: 4px; font-size: 12px; color: #666">JOIN 类型</div>
                <Select
                  v-model:value="join.type"
                  :options="joinTypeOptions"
                  size="small"
                  style="width: 100%"
                />
              </Col>

              <!-- 关联表 -->
              <Col :span="9">
                <div style="margin-bottom: 4px; font-size: 12px; color: #666">关联表</div>
                <Input
                  v-model:value="join.table"
                  placeholder="表名"
                  size="small"
                />
              </Col>

              <!-- 表别名 -->
              <Col :span="9">
                <div style="margin-bottom: 4px; font-size: 12px; color: #666">表别名（可选）</div>
                <Input
                  v-model:value="join.alias"
                  placeholder="别名"
                  size="small"
                />
              </Col>
            </Row>

            <!-- ON 条件 -->
            <Divider style="margin: 12px 0">ON 条件</Divider>

            <div
              v-for="(condition, condIndex) in join.conditions"
              :key="condition.id || condIndex"
              style="margin-bottom: 8px"
            >
              <Row :gutter="12" align="middle">
                <!-- 逻辑符 -->
                <Col :span="3">
                  <Select
                    v-if="condIndex > 0"
                    v-model:value="condition.logic"
                    :options="logicOptions"
                    size="small"
                    style="width: 100%"
                  />
                </Col>

                <!-- 左侧字段 -->
                <Col :span="8">
                  <Input
                    v-model:value="condition.leftField"
                    placeholder="左表.字段"
                    size="small"
                  />
                </Col>

                <!-- 操作符 -->
                <Col :span="3">
                  <Select
                    v-model:value="condition.operator"
                    :options="operatorOptions"
                    size="small"
                    style="width: 100%"
                  />
                </Col>

                <!-- 右侧字段 -->
                <Col :span="8">
                  <Input
                    v-model:value="condition.rightField"
                    placeholder="右表.字段"
                    size="small"
                  />
                </Col>

                <!-- 删除按钮 -->
                <Col :span="2" style="text-align: center">
                  <Button
                    size="small"
                    danger
                    shape="circle"
                    @click="removeCondition(join, condIndex)"
                  >
                    <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
                  </Button>
                </Col>
              </Row>
            </div>

            <Button
              size="small"
              type="dashed"
              block
              @click="addCondition(join)"
            >
              <template #icon><IconifyIcon icon="ant-design:plus-outlined" /></template>
              添加 ON 条件
            </Button>
          </Space>
        </Card>
      </Space>

      <!-- 空状态 -->
      <Empty
        v-else
        description="暂无 JOIN 关联，点击上方按钮添加"
      />
    </Card>

    <!-- SQL 预览 -->
    <Card v-if="showPreview" size="small" style="margin-top: 16px">
      <template #title>
        <Space :size="8" style="width: 100%; justify-content: space-between">
          <span>SQL 预览</span>
          <Button size="small" type="text" @click="copySQL">
            <template #icon><IconifyIcon icon="ant-design:copy-outlined" /></template>
            复制
          </Button>
        </Space>
      </template>
      <div style="border: 1px solid #d9d9d9; border-radius: 4px; overflow: hidden;">
        <pre style="background: #f5f5f5; padding: 12px; overflow-x: auto; margin: 0; font-family: 'Courier New', Consolas, monospace; font-size: 13px; line-height: 1.6; color: #333;">{{ generatedSQL }}</pre>
      </div>
    </Card>

    <!-- 说明 -->
    <Alert type="info" show-icon style="margin-top: 16px">
      <template #message>
        <div>
          <strong>JOIN 类型说明：</strong>
          <ul style="margin: 8px 0 0 20px; padding: 0">
            <li><strong>INNER JOIN:</strong> 返回两表中匹配的记录</li>
            <li><strong>LEFT JOIN:</strong> 返回左表所有记录，右表匹配的记录</li>
            <li><strong>RIGHT JOIN:</strong> 返回右表所有记录，左表匹配的记录</li>
            <li><strong>FULL JOIN:</strong> 返回两表所有记录（MySQL 不支持）</li>
          </ul>
        </div>
      </template>
    </Alert>
  </div>
</template>

<style scoped>
.join-builder {
  width: 100%;
}

.join-card {
  border: 2px solid #d9d9d9;
}

.join-card:hover {
  border-color: #1890ff;
}
</style>
