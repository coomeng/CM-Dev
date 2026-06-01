<script lang="ts" setup>
/**
 * OrderBuilder ORDER BY排序构建器
 * 从 MG-A 系统迁移，适配 Ant Design Vue
 */
import { ref, computed, watch } from 'vue'
import { Card, Button, Space, Select, Tag, Empty, Row, Col, Alert, Dropdown, Menu, Modal, message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import { generateOrderBy } from './utils/sql-generator'
import type { OrderByItem } from './utils/sql-generator'

defineOptions({ name: 'OrderBuilder' })

interface FieldOption {
  label: string
  value: string
  field?: string
  fieldLabel?: string
  fieldCode?: string
}

interface OrderItem extends OrderByItem {
  id?: string
}

const props = defineProps({
  modelValue: {
    type: Array as () => OrderItem[],
    default: () => []
  },
  fields: {
    type: Array as () => FieldOption[],
    default: () => []
  },
  showPreview: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['update:modelValue', 'change'])

// 响应式数据
const orders = ref<OrderItem[]>(props.modelValue || [])
let orderIdCounter = 0

// 字段选项
const fieldOptions = computed(() => {
  return props.fields.map(f => {
    const label = f.label || f.fieldLabel || f.field || ''
    const value = f.value || f.fieldCode || f.field || ''
    const displayLabel = (label !== value) ? `${label}（${value}）` : label
    return { label: displayLabel, value }
  })
})

// NULLS 处理选项
const nullsOptions = [
  { label: '默认（不指定）', key: '' },
  { label: 'NULL 值在前（NULLS FIRST）', key: 'NULLS FIRST' },
  { label: 'NULL 值在后（NULLS LAST）', key: 'NULLS LAST' }
]

// 生成的 SQL
const generatedSQL = computed(() => {
  return generateOrderBy(orders.value) || '-- 暂无排序'
})

// 添加排序
function addOrder() {
  orders.value.push({
    id: `order_${orderIdCounter++}`,
    field: '',
    direction: 'ASC',
    nulls: ''
  })
  emitChange()
}

// 移除排序
function removeOrder(index: number) {
  orders.value.splice(index, 1)
  emitChange()
}

// 清空所有排序
function clearAll() {
  Modal.confirm({
    title: '确认清空',
    content: '确定要清空所有排序规则吗？',
    onOk: () => {
      orders.value = []
      emitChange()
    }
  })
}

// NULLS 处理变化
function handleNullsChange(element: OrderItem, key: string) {
  element.nulls = key
  emitChange()
}

// 移动排序项
function moveOrder(index: number, direction: 'up' | 'down') {
  const newIndex = direction === 'up' ? index - 1 : index + 1
  if (newIndex < 0 || newIndex >= orders.value.length) return

  const temp = orders.value[index]
  orders.value[index] = orders.value[newIndex]
  orders.value[newIndex] = temp
  emitChange()
}

// 复制 SQL
function copySQL() {
  navigator.clipboard.writeText(generatedSQL.value)
  message.success('SQL 已复制到剪贴板')
}

// 触发变更
function emitChange() {
  emit('update:modelValue', orders.value)
  emit('change', orders.value)
}

// 监听变化
watch(orders, () => {
  emitChange()
}, { deep: true })

// 监听 prop 变化
watch(() => props.modelValue, (newValue) => {
  if (newValue && JSON.stringify(newValue) !== JSON.stringify(orders.value)) {
    orders.value = [...newValue]
  }
}, { deep: true })

// 暴露方法
defineExpose({
  getOrders: () => orders.value,
  setOrders: (value: OrderItem[]) => { orders.value = value },
  getSQL: () => generatedSQL.value,
  clear: clearAll
})
</script>

<template>
  <div class="order-builder">
    <Card size="small">
      <template #title>
        <Space :size="8" style="width: 100%; justify-content: space-between">
          <span>ORDER BY 排序</span>
          <Space :size="8">
            <Button size="small" @click="addOrder">
              <template #icon><IconifyIcon icon="ant-design:plus-outlined" /></template>
              添加排序
            </Button>
            <Button size="small" danger @click="clearAll">
              <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
              清空
            </Button>
          </Space>
        </Space>
      </template>

      <!-- 排序列表 -->
      <Space v-if="orders.length > 0" direction="vertical" style="width: 100%">
        <div
          v-for="(element, index) in orders"
          :key="element.id || index"
          class="order-item"
        >
          <Row :gutter="12" align="middle">
            <!-- 移动按钮 -->
            <Col :span="2">
              <Space :size="4">
                <Button
                  size="small"
                  :disabled="index === 0"
                  @click="moveOrder(index, 'up')"
                >
                  ↑
                </Button>
                <Button
                  size="small"
                  :disabled="index === orders.length - 1"
                  @click="moveOrder(index, 'down')"
                >
                  ↓
                </Button>
              </Space>
            </Col>

            <!-- 序号 -->
            <Col :span="2">
              <Tag color="blue">{{ index + 1 }}</Tag>
            </Col>

            <!-- 字段选择 -->
            <Col :span="8">
              <Select
                v-model:value="element.field"
                :options="fieldOptions"
                placeholder="选择排序字段"
                show-search
                size="small"
                style="width: 100%"
              />
            </Col>

            <!-- 排序方向 -->
            <Col :span="6">
              <Space :size="4">
                <Button
                  size="small"
                  :type="element.direction === 'ASC' ? 'primary' : 'default'"
                  @click="element.direction = 'ASC'"
                >
                  <template #icon><IconifyIcon icon="ant-design:arrow-up-outlined" /></template>
                  升序
                </Button>
                <Button
                  size="small"
                  :type="element.direction === 'DESC' ? 'primary' : 'default'"
                  @click="element.direction = 'DESC'"
                >
                  <template #icon><IconifyIcon icon="ant-design:arrow-down-outlined" /></template>
                  降序
                </Button>
              </Space>
            </Col>

            <!-- NULLS 处理 -->
            <Col :span="4">
              <Dropdown>
                <Button size="small" style="width: 100%">
                  {{ element.nulls || 'NULL处理' }}
                </Button>
                <template #overlay>
                  <Menu @click="({ key }) => handleNullsChange(element, key as string)">
                    <Menu.Item v-for="opt in nullsOptions" :key="opt.key">
                      {{ opt.label }}
                    </Menu.Item>
                  </Menu>
                </template>
              </Dropdown>
            </Col>

            <!-- 删除按钮 -->
            <Col :span="2" style="text-align: center">
              <Button
                size="small"
                danger
                shape="circle"
                @click="removeOrder(index)"
              >
                <template #icon><IconifyIcon icon="ant-design:delete-outlined" /></template>
              </Button>
            </Col>
          </Row>
        </div>
      </Space>

      <!-- 空状态 -->
      <Empty
        v-else
        description="暂无排序规则，点击上方按钮添加"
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

    <!-- 提示 -->
    <Alert v-if="orders.length > 1" type="info" show-icon style="margin-top: 16px">
      <template #message>
        提示：可以使用上下箭头调整排序优先级顺序
      </template>
    </Alert>
  </div>
</template>

<style scoped>
.order-builder {
  width: 100%;
}

.order-item {
  padding: 12px;
  margin-bottom: 8px;
  background: #fafafa;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  transition: all 0.3s;
}

.order-item:hover {
  border-color: #1890ff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}
</style>
