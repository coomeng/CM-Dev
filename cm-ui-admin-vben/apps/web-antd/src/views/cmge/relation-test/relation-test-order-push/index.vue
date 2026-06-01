<script lang="ts" setup>
/**
 * 关系测试订单 - 下推入库页面
 */
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Card, Table, Button, InputNumber, Space, Spin, message, Tag, Descriptions, DescriptionsItem } from 'ant-design-vue'
import { requestClient } from '#/api/request'

defineOptions({ name: 'RelationTestOrderPush' })

const route = useRoute()
const router = useRouter()

const loading = ref(true)
const submitting = ref(false)
const orderData = ref<any>(null)
const orderDetails = ref<any[]>([])
const pushQtyMap = ref<Record<number, number>>({})

const orderId = route.params.id as string

const columns = [
  { title: 'SKU编码', dataIndex: 'skuCode', key: 'skuCode', width: 120 },
  { title: 'SKU名称', dataIndex: 'skuName', key: 'skuName', width: 150 },
  { title: '订单数量', dataIndex: 'qty', key: 'qty', width: 100 },
  { title: '已下推', dataIndex: 'pushedQty', key: 'pushedQty', width: 90 },
  { title: '剩余可下推', dataIndex: 'remainingQty', key: 'remainingQty', width: 100 },
  { title: '单位', dataIndex: 'unit', key: 'unit', width: 80 },
  { title: '本次下推', key: 'pushQty', width: 120 },
]

const canPush = computed(() => {
  return Object.values(pushQtyMap.value).some(qty => qty > 0)
})

async function loadData() {
  loading.value = true
  try {
    const data = await requestClient.get('/lowcode-engine/relation-test-order/detail', { params: { id: orderId } })
    orderData.value = data
    orderDetails.value = (data.items || []).map((item: any) => ({
      ...item,
      qty: Number(item.qty) || 0,
      pushedQty: Number(item.pushedQty) || 0,
      remainingQty: (Number(item.qty) || 0) - (Number(item.pushedQty) || 0),
    }))
    
    // 初始化下推数量为0
    orderDetails.value.forEach(detail => {
      pushQtyMap.value[detail.id] = 0
    })
  } catch (e: any) {
    message.error(e.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function handlePush() {
  const lines = Object.entries(pushQtyMap.value)
    .filter(([_, qty]) => qty > 0)
    .map(([id, qty]) => ({
      sourceDetailId: Number(id),
      pushQty: qty,
    }))

  if (lines.length === 0) {
    message.warning('请输入下推数量')
    return
  }

  submitting.value = true
  try {
    const result = await requestClient.post(`/bill-relation/relation-test-order/${orderId}/push-inbound`, { lines })
    message.success(`下推成功！入库单ID: ${result.targetBillId}，剩余可下推: ${result.remainingQty}`)
    router.push({ path: '/cmge/relation-test/relation-test-inbound-form', query: { id: result.targetBillId } })
  } catch (e: any) {
    message.error(e.message || '下推失败')
  } finally {
    submitting.value = false
  }
}

function handleCancel() {
  router.push('/cmge/relation-test/relation-test-order')
}

function handlePushQtyChange(detailId: number, value: number | null) {
  const detail = orderDetails.value.find(d => d.id === detailId)
  if (detail) {
    const maxQty = detail.remainingQty
    pushQtyMap.value[detailId] = Math.min(Math.max(value || 0, 0), maxQty)
  }
}

onMounted(() => {
  loadData()
})
</script>

<template>
  <div class="push-page">
    <Spin :spinning="loading">
      <Card title="下推入库" :bordered="false">
        <template #extra>
          <Space>
            <Button @click="handleCancel">取消</Button>
            <Button type="primary" :loading="submitting" :disabled="!canPush" @click="handlePush">确认下推</Button>
          </Space>
        </template>

        <template v-if="orderData">
          <Descriptions title="源单信息" :column="3" bordered size="small" style="margin-bottom: 24px;">
            <DescriptionsItem label="订单号">{{ orderData.billNo }}</DescriptionsItem>
            <DescriptionsItem label="订单日期">{{ orderData.orderDate }}</DescriptionsItem>
            <DescriptionsItem label="供应商">{{ orderData.supplierName }}</DescriptionsItem>
            <DescriptionsItem label="状态">
              <Tag :color="orderData.status === 2 ? 'green' : 'default'">
                {{ orderData.status === 2 ? '已审核' : '其他' }}
              </Tag>
            </DescriptionsItem>
          </Descriptions>

          <Table
            :dataSource="orderDetails"
            :columns="columns"
            :pagination="false"
            rowKey="id"
            size="small"
            bordered
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'remainingQty'">
                <span :style="{ color: record.remainingQty > 0 ? '#52c41a' : '#999' }">
                  {{ record.remainingQty }}
                </span>
              </template>
              <template v-if="column.key === 'pushQty'">
                <InputNumber
                  v-model:value="pushQtyMap[record.id]"
                  :min="0"
                  :max="record.remainingQty"
                  :disabled="record.remainingQty <= 0"
                  size="small"
                  style="width: 100%"
                  @change="(val: number | null) => handlePushQtyChange(record.id, val)"
                />
              </template>
            </template>
          </Table>
        </template>
      </Card>
    </Spin>
  </div>
</template>

<style scoped>
.push-page {
  padding: 16px;
}
</style>
