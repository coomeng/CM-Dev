<script lang="ts" setup>
/**
 * 库存余额查询页面 — 纯只读查询，不涉及库存写入
 */
import { ref, reactive, onMounted } from 'vue';
import {
  Card,
  Table,
  Form,
  FormItem,
  Input,
  Button,
  Switch,
  Space,
  Pagination,
  message,
} from 'ant-design-vue';
import { useRouter } from 'vue-router';
import { getInventoryBalancePage } from '#/api/cmge/inventoryQuery';

defineOptions({ name: 'InventoryBalanceQuery' });

const router = useRouter();

const loading = ref(false);
const dataSource = ref<any[]>([]);
const total = ref(0);

const queryForm = reactive({
  pageNo: 1,
  pageSize: 20,
  skuCode: '',
  warehouseCode: '',
  batchNo: '',
  onlyPositive: true,
});

const columns = [
  { title: 'SKU编码', dataIndex: 'skuCode', key: 'skuCode', width: 140 },
  { title: 'SKU名称', dataIndex: 'skuName', key: 'skuName', width: 160, ellipsis: true },
  { title: '仓库编码', dataIndex: 'warehouseCode', key: 'warehouseCode', width: 120 },
  { title: '仓库名称', dataIndex: 'warehouseName', key: 'warehouseName', width: 140, ellipsis: true },
  { title: '库位', dataIndex: 'locationId', key: 'locationId', width: 80 },
  { title: '批次号', dataIndex: 'batchNo', key: 'batchNo', width: 120 },
  {
    title: '在库数量',
    dataIndex: 'qtyOnHand',
    key: 'qtyOnHand',
    width: 120,
    align: 'right' as const,
  },
  {
    title: '锁定数量',
    dataIndex: 'qtyLocked',
    key: 'qtyLocked',
    width: 120,
    align: 'right' as const,
  },
  {
    title: '可用数量',
    dataIndex: 'qtyAvailable',
    key: 'qtyAvailable',
    width: 120,
    align: 'right' as const,
  },
  { title: '最后入库时间', dataIndex: 'lastInTime', key: 'lastInTime', width: 170 },
  { title: '最后出库时间', dataIndex: 'lastOutTime', key: 'lastOutTime', width: 170 },
  { title: '更新时间', dataIndex: 'updateTime', key: 'updateTime', width: 170 },
  { title: '操作', key: 'action', width: 100, fixed: 'right' as const },
];

function formatQty(val: any) {
  if (val === null || val === undefined) return '-';
  return Number(val).toFixed(4);
}

function formatTime(val: any) {
  if (val === null || val === undefined) return '-';
  const d = new Date(typeof val === 'number' ? val : Number(val));
  if (isNaN(d.getTime())) return '-';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

async function fetchData() {
  loading.value = true;
  try {
    const params: Record<string, any> = {
      pageNo: queryForm.pageNo,
      pageSize: queryForm.pageSize,
    };
    if (queryForm.skuCode) params.skuCode = queryForm.skuCode;
    if (queryForm.warehouseCode) params.warehouseCode = queryForm.warehouseCode;
    if (queryForm.batchNo) params.batchNo = queryForm.batchNo;
    if (queryForm.onlyPositive) params.onlyPositive = true;

    const res = await getInventoryBalancePage(params as any);
    dataSource.value = res?.list || [];
    total.value = res?.total || 0;
  } catch (e: any) {
    message.error(e?.message || '查询失败');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  queryForm.pageNo = 1;
  fetchData();
}

function handleReset() {
  queryForm.skuCode = '';
  queryForm.warehouseCode = '';
  queryForm.batchNo = '';
  queryForm.onlyPositive = true;
  queryForm.pageNo = 1;
  fetchData();
}

function handlePageChange(page: number, pageSize: number) {
  queryForm.pageNo = page;
  queryForm.pageSize = pageSize;
  fetchData();
}

function goToLedger(record: any) {
  const query: Record<string, any> = {};
  if (record.skuId) query.skuId = record.skuId;
  if (record.warehouseId) query.warehouseId = record.warehouseId;
  if (record.batchNo) query.batchNo = record.batchNo;
  if (record.locationId) query.locationId = record.locationId;
  router.push({ path: '/cmge/inventory-management/inventory-ledger-query', query: query });
}

onMounted(() => {
  fetchData();
});
</script>

<template>
  <div style="padding: 16px">
    <Card title="库存余额查询" style="margin-bottom: 16px">
      <Form layout="inline" :model="queryForm" @submit.prevent="handleSearch">
        <FormItem label="SKU编码">
          <Input
            v-model:value="queryForm.skuCode"
            placeholder="模糊搜索"
            allow-clear
            style="width: 160px"
          />
        </FormItem>
        <FormItem label="仓库编码">
          <Input
            v-model:value="queryForm.warehouseCode"
            placeholder="模糊搜索"
            allow-clear
            style="width: 160px"
          />
        </FormItem>
        <FormItem label="批次号">
          <Input
            v-model:value="queryForm.batchNo"
            placeholder="精确匹配"
            allow-clear
            style="width: 140px"
          />
        </FormItem>
        <FormItem label="仅有库存">
          <Switch v-model:checked="queryForm.onlyPositive" />
        </FormItem>
        <FormItem>
          <Space>
            <Button type="primary" html-type="submit">查询</Button>
            <Button @click="handleReset">重置</Button>
          </Space>
        </FormItem>
      </Form>
    </Card>

    <Card>
      <Table
        :columns="columns"
        :data-source="dataSource"
        :loading="loading"
        :pagination="false"
        row-key="id"
        :scroll="{ x: 1600 }"
        size="small"
        bordered
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'skuCode'">
            {{ record.skuCode || '-' }}
          </template>
          <template v-else-if="column.key === 'skuName'">
            {{ record.skuName || '-' }}
          </template>
          <template v-else-if="column.key === 'warehouseCode'">
            {{ record.warehouseCode || '-' }}
          </template>
          <template v-else-if="column.key === 'warehouseName'">
            {{ record.warehouseName || '-' }}
          </template>
          <template v-else-if="column.key === 'qtyOnHand'">
            {{ formatQty(record.qtyOnHand) }}
          </template>
          <template v-else-if="column.key === 'qtyLocked'">
            {{ formatQty(record.qtyLocked) }}
          </template>
          <template v-else-if="column.key === 'qtyAvailable'">
            {{ formatQty(record.qtyAvailable) }}
          </template>
          <template v-else-if="column.key === 'lastInTime'">
            {{ formatTime(record.lastInTime) }}
          </template>
          <template v-else-if="column.key === 'lastOutTime'">
            {{ formatTime(record.lastOutTime) }}
          </template>
          <template v-else-if="column.key === 'updateTime'">
            {{ formatTime(record.updateTime) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <Button type="link" size="small" @click="goToLedger(record)">
              查看流水
            </Button>
          </template>
        </template>
      </Table>
      <div style="display: flex; justify-content: flex-end; margin-top: 12px">
        <Pagination
          :current="queryForm.pageNo"
          :page-size="queryForm.pageSize"
          :total="total"
          show-size-changer
          show-quick-jumper
          :show-total="(t: number) => `共 ${t} 条`"
          @change="handlePageChange"
        />
      </div>
    </Card>
  </div>
</template>
