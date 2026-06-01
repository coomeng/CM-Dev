<script lang="ts" setup>
/**
 * 采购订单表单页 - 低代码渲染页面
 * 支持下推入库按钮 / 下推弹窗
 */
import { ref, onMounted } from 'vue'
import { Spin, Empty, Card, Button, Modal, InputNumber, Select, Table, message } from 'ant-design-vue'
import MasterDetailRenderer from '#/views/cm-lowcode/renderer/MasterDetailRenderer.vue'
import { getConfigByCode } from '#/api/cm-lowcode/config'
import { saveMasterDetailData, getMasterDetailData } from '#/api/cm-lowcode/data'
import { useRoute, useRouter } from 'vue-router'
import { requestClient } from '#/api/request'

defineOptions({ name: 'PurchaseOrderForm' })

const route = useRoute()
const router = useRouter()
const loading = ref(true)
const error = ref('')
const schema = ref<any>(null)
const recordId = ref<string | undefined>(undefined)
const routeMode = ref<string | undefined>(undefined)
const billStatus = ref<number>(0)
const masterData = ref<any>(null)
const detailData = ref<any[]>([])

const CONFIG_CODE = 'purchase-order'

// 下推弹窗状态
const pushModalVisible = ref(false)
const pushLoading = ref(false)
const pushWarehouseId = ref<number | undefined>(undefined)
const pushLines = ref<any[]>([])

const apiHandler = {
  get: async (id: string) => {
    const res = await getMasterDetailData(CONFIG_CODE, id)
    if (res) {
      masterData.value = res.master
      detailData.value = res.details || []
      billStatus.value = res.master?.status ?? 0
    }
    return res
  },
  save: async (data: any) => {
    const res = await saveMasterDetailData({
      id: recordId.value,
      configCode: CONFIG_CODE,
      master: data.master,
      details: data.details
    })
    if (res?.id && !recordId.value) {
      router.replace({ query: { id: res.id } })
      recordId.value = res.id
    }
    return res
  }
}

function handleSave(result: any) {
  message.success('保存成功')
}

// 下推入库
function openPushModal() {
  if (!detailData.value || detailData.value.length === 0) {
    message.warning('无明细数据')
    return
  }
  pushLines.value = detailData.value.map((d: any) => ({
    sourceDetailId: d.id,
    skuId: d.sku_id,
    qty: Number(d.qty) || 0,
    receivedQty: Number(d.received_qty) || 0,
    remainingQty: (Number(d.qty) || 0) - (Number(d.received_qty) || 0),
    pushQty: (Number(d.qty) || 0) - (Number(d.received_qty) || 0),
    unit: d.unit || '',
  })).filter((l: any) => l.remainingQty > 0)

  if (pushLines.value.length === 0) {
    message.warning('所有明细已全部入库，无法下推')
    return
  }

  pushWarehouseId.value = 1
  pushModalVisible.value = true
}

async function handlePush() {
  if (!pushWarehouseId.value) {
    message.warning('请选择仓库')
    return
  }

  const lines = pushLines.value
    .filter((l: any) => l.pushQty > 0)
    .map((l: any) => ({
      sourceDetailId: l.sourceDetailId,
      pushQty: l.pushQty
    }))

  if (lines.length === 0) {
    message.warning('请输入下推数量')
    return
  }

  pushLoading.value = true
  try {
    const res = await requestClient.post(
      `/bill-relation/purchase-order/${recordId.value}/push-inbound`,
      { warehouseId: pushWarehouseId.value, lines }
    )
    message.success(`下推成功！入库单号: ${res.targetBillNo}`)
    pushModalVisible.value = false
    // 刷新当前页面数据
    if (recordId.value) {
      await apiHandler.get(recordId.value)
    }
  } catch (e: any) {
    message.error(e?.message || '下推失败')
  } finally {
    pushLoading.value = false
  }
}

const pushColumns = [
  { title: 'SKU ID', dataIndex: 'skuId', width: 80 },
  { title: '采购数量', dataIndex: 'qty', width: 100 },
  { title: '已入库', dataIndex: 'receivedQty', width: 100 },
  { title: '剩余', dataIndex: 'remainingQty', width: 100 },
  { title: '本次下推', dataIndex: 'pushQty', width: 140, key: 'pushQty' },
  { title: '单位', dataIndex: 'unit', width: 80 },
]

async function loadConfig() {
  loading.value = true
  error.value = ''

  try {
    const res = await getConfigByCode(CONFIG_CODE)
    if (res && res.schemaJson) {
      schema.value = JSON.parse(res.schemaJson)
    } else {
      error.value = '配置不存在，请先在低代码平台创建配置'
    }
  } catch (e) {
    console.error('加载配置失败:', e)
    error.value = '加载配置失败，请检查网络连接'
  } finally {
    loading.value = false
  }
}

function getIdFromRoute() {
  recordId.value = route.query.id as string || undefined
  routeMode.value = route.query.mode as string || undefined
}

onMounted(() => {
  getIdFromRoute()
  loadConfig()
})
</script>

<template>
  <div class="purchase-order-form-page">
    <Spin :spinning="loading" tip="加载配置中...">
      <template v-if="error">
        <Card>
          <Empty :description="error" />
        </Card>
      </template>
      <template v-else-if="schema">
        <MasterDetailRenderer
          :schema="schema"
          :id="recordId"
          :mode="routeMode"
          :bill-runtime-config-code="CONFIG_CODE"
          :api-handler="apiHandler"
          @save="handleSave"
        />
        <!-- 下推入库按钮：仅已审核状态显示 -->
        <Card v-if="recordId && billStatus === 2" style="margin-top: 12px;">
          <Button type="primary" @click="openPushModal">下推采购入库</Button>
        </Card>
      </template>
      <template v-else-if="!loading">
        <Card>
          <Empty description="暂无配置" />
        </Card>
      </template>
    </Spin>

    <!-- 下推弹窗 -->
    <Modal
      v-model:open="pushModalVisible"
      title="下推采购入库"
      :confirm-loading="pushLoading"
      width="800px"
      @ok="handlePush"
    >
      <div style="margin-bottom: 16px;">
        <span style="margin-right: 8px;">入库仓库：</span>
        <Select v-model:value="pushWarehouseId" style="width: 200px;" placeholder="选择仓库">
          <Select.Option :value="1">测试仓库A (WH-001)</Select.Option>
        </Select>
      </div>
      <Table
        :columns="pushColumns"
        :data-source="pushLines"
        :pagination="false"
        row-key="sourceDetailId"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'pushQty'">
            <InputNumber
              v-model:value="record.pushQty"
              :min="0"
              :max="record.remainingQty"
              :precision="4"
              style="width: 120px;"
            />
          </template>
        </template>
      </Table>
    </Modal>
  </div>
</template>

<style scoped>
.purchase-order-form-page {
  padding: 16px;
}
</style>
