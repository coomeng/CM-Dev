<script lang="ts" setup>
/**
 * 库存流水查询页面 — 纯只读查询
 */
import { ref, reactive, onMounted } from 'vue';
import {
  Card,
  Table,
  Form,
  FormItem,
  Input,
  Button,
  Select,
  SelectOption,
  Tag,
  Space,
  Pagination,
  message,
} from 'ant-design-vue';
import { useRoute } from 'vue-router';
import { getInventoryLedgerPage } from '#/api/cmge/inventoryQuery';

defineOptions({ name: 'InventoryLedgerQuery' });

const route = useRoute();

const loading = ref(false);
const dataSource = ref<any[]>([]);
const total = ref(0);

const queryForm = reactive({
  pageNo: 1,
  pageSize: 20,
  skuId: undefined as number | undefined,
  skuCode: '',
  warehouseId: undefined as number | undefined,
  warehouseCode: '',
  effectType: '',
  direction: undefined as number | undefined,
  sourceConfigCode: '',
  sourceBillNo: '',
  activeFlag: undefined as boolean | undefined,
  reversed: undefined as boolean | undefined,
  createTimeFrom: '',
  createTimeTo: '',
});

const effectTypeOptions = [
  { label: '全部', value: '' },
  { label: 'INCREASE', value: 'INCREASE' },
  { label: 'DECREASE', value: 'DECREASE' },
  { label: 'REVERSE_INCREASE', value: 'REVERSE_INCREASE' },
  { label: 'REVERSE_DECREASE', value: 'REVERSE_DECREASE' },
];

const directionOptions = [
  { label: '全部', value: undefined },
  { label: '入库(1)', value: 1 },
  { label: '出库(-1)', value: -1 },
];

const activeFlagOptions = [
  { label: '全部', value: undefined },
  { label: '有效', value: true },
  { label: '无效', value: false },
];

const reversedOptions = [
  { label: '全部', value: undefined },
  { label: '已冲销', value: true },
  { label: '未冲销', value: false },
];

const columns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 70 },
  { title: '方向', key: 'direction', width: 80 },
  { title: '副作用类型', key: 'effectType', width: 160 },
  { title: '变更数量', dataIndex: 'qty', key: 'qty', width: 110, align: 'right' as const },
  { title: '变更前', dataIndex: 'beforeQty', key: 'beforeQty', width: 110, align: 'right' as const },
  { title: '变更后', dataIndex: 'afterQty', key: 'afterQty', width: 110, align: 'right' as const },
  { title: 'SKU编码', dataIndex: 'skuCode', key: 'skuCode', width: 130 },
  { title: 'SKU名称', dataIndex: 'skuName', key: 'skuName', width: 140, ellipsis: true },
  { title: '仓库编码', dataIndex: 'warehouseCode', key: 'warehouseCode', width: 110 },
  { title: '仓库名称', dataIndex: 'warehouseName', key: 'warehouseName', width: 130, ellipsis: true },
  { title: '来源单据类型', dataIndex: 'sourceConfigCode', key: 'sourceConfigCode', width: 140 },
  { title: '来源单据编号', dataIndex: 'sourceBillNo', key: 'sourceBillNo', width: 160 },
  { title: '来源动作', dataIndex: 'sourceAction', key: 'sourceAction', width: 100 },
  { title: '循环次数', dataIndex: 'effectCycle', key: 'effectCycle', width: 90 },
  { title: '已冲销', key: 'reversed', width: 80 },
  { title: '有效', key: 'activeFlag', width: 80 },
  { title: '原流水ID', dataIndex: 'reverseOfLedgerId', key: 'reverseOfLedgerId', width: 100 },
  { title: '创建时间', dataIndex: 'createTime', key: 'createTime', width: 170 },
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

function getEffectTypeColor(type: string) {
  switch (type) {
    case 'INCREASE': return 'green';
    case 'DECREASE': return 'red';
    case 'REVERSE_INCREASE': return 'orange';
    case 'REVERSE_DECREASE': return 'blue';
    default: return 'default';
  }
}

async function fetchData() {
  loading.value = true;
  try {
    const params: Record<string, any> = {
      pageNo: queryForm.pageNo,
      pageSize: queryForm.pageSize,
    };
    if (queryForm.skuId) params.skuId = queryForm.skuId;
    if (queryForm.skuCode) params.skuCode = queryForm.skuCode;
    if (queryForm.warehouseId) params.warehouseId = queryForm.warehouseId;
    if (queryForm.warehouseCode) params.warehouseCode = queryForm.warehouseCode;
    if (queryForm.effectType) params.effectType = queryForm.effectType;
    if (queryForm.direction !== undefined) params.direction = queryForm.direction;
    if (queryForm.sourceConfigCode) params.sourceConfigCode = queryForm.sourceConfigCode;
    if (queryForm.sourceBillNo) params.sourceBillNo = queryForm.sourceBillNo;
    if (queryForm.activeFlag !== undefined) params.activeFlag = queryForm.activeFlag;
    if (queryForm.reversed !== undefined) params.reversed = queryForm.reversed;
    if (queryForm.createTimeFrom) params.createTimeFrom = queryForm.createTimeFrom;
    if (queryForm.createTimeTo) params.createTimeTo = queryForm.createTimeTo;

    const res = await getInventoryLedgerPage(params as any);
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
  queryForm.skuId = undefined;
  queryForm.skuCode = '';
  queryForm.warehouseId = undefined;
  queryForm.warehouseCode = '';
  queryForm.effectType = '';
  queryForm.direction = undefined;
  queryForm.sourceConfigCode = '';
  queryForm.sourceBillNo = '';
  queryForm.activeFlag = undefined;
  queryForm.reversed = undefined;
  queryForm.createTimeFrom = '';
  queryForm.createTimeTo = '';
  queryForm.pageNo = 1;
  fetchData();
}

function handlePageChange(page: number, pageSize: number) {
  queryForm.pageNo = page;
  queryForm.pageSize = pageSize;
  fetchData();
}

onMounted(() => {
  // 从 URL query 读取参数（从余额页跳转）
  const q = route.query;
  if (q.skuId) queryForm.skuId = Number(q.skuId);
  if (q.warehouseId) queryForm.warehouseId = Number(q.warehouseId);
  if (q.batchNo) queryForm.sourceBillNo = ''; // batchNo 不直接映射
  fetchData();
});
</script>

<template>
  <div style="padding: 16px">
    <Card title="库存流水查询" style="margin-bottom: 16px">
      <Form layout="inline" :model="queryForm" @submit.prevent="handleSearch">
        <FormItem label="SKU编码">
          <Input
            v-model:value="queryForm.skuCode"
            placeholder="模糊搜索"
            allow-clear
            style="width: 140px"
          />
        </FormItem>
        <FormItem label="仓库编码">
          <Input
            v-model:value="queryForm.warehouseCode"
            placeholder="模糊搜索"
            allow-clear
            style="width: 140px"
          />
        </FormItem>
        <FormItem label="副作用类型">
          <Select v-model:value="queryForm.effectType" style="width: 160px" allow-clear>
            <SelectOption v-for="opt in effectTypeOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </SelectOption>
          </Select>
        </FormItem>
        <FormItem label="方向">
          <Select v-model:value="queryForm.direction" style="width: 110px" allow-clear>
            <SelectOption v-for="opt in directionOptions" :key="String(opt.value)" :value="opt.value">
              {{ opt.label }}
            </SelectOption>
          </Select>
        </FormItem>
        <FormItem label="来源单据类型">
          <Input
            v-model:value="queryForm.sourceConfigCode"
            placeholder="如 inventory-other-inbound"
            allow-clear
            style="width: 200px"
          />
        </FormItem>
        <FormItem label="来源单据编号">
          <Input
            v-model:value="queryForm.sourceBillNo"
            placeholder="模糊搜索"
            allow-clear
            style="width: 160px"
          />
        </FormItem>
        <FormItem label="有效">
          <Select v-model:value="queryForm.activeFlag" style="width: 100px" allow-clear>
            <SelectOption v-for="opt in activeFlagOptions" :key="String(opt.value)" :value="opt.value">
              {{ opt.label }}
            </SelectOption>
          </Select>
        </FormItem>
        <FormItem label="创建时间从">
          <Input
            v-model:value="queryForm.createTimeFrom"
            placeholder="yyyy-MM-dd HH:mm:ss"
            allow-clear
            style="width: 180px"
          />
        </FormItem>
        <FormItem label="创建时间至">
          <Input
            v-model:value="queryForm.createTimeTo"
            placeholder="yyyy-MM-dd HH:mm:ss"
            allow-clear
            style="width: 180px"
          />
        </FormItem>
        <FormItem label="已冲销">
          <Select v-model:value="queryForm.reversed" style="width: 100px" allow-clear>
            <SelectOption v-for="opt in reversedOptions" :key="String(opt.value)" :value="opt.value">
              {{ opt.label }}
            </SelectOption>
          </Select>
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
        :scroll="{ x: 2400 }"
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
          <template v-else-if="column.key === 'direction'">
            <Tag :color="record.direction === 1 ? 'green' : 'red'">
              {{ record.direction === 1 ? '入库' : '出库' }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'effectType'">
            <Tag :color="getEffectTypeColor(record.effectType)">
              {{ record.effectType }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'qty'">
            {{ formatQty(record.qty) }}
          </template>
          <template v-else-if="column.key === 'beforeQty'">
            {{ formatQty(record.beforeQty) }}
          </template>
          <template v-else-if="column.key === 'afterQty'">
            {{ formatQty(record.afterQty) }}
          </template>
          <template v-else-if="column.key === 'reversed'">
            <Tag :color="record.reversed ? 'orange' : 'default'">
              {{ record.reversed ? '是' : '否' }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'activeFlag'">
            <Tag :color="record.activeFlag ? 'green' : 'default'">
              {{ record.activeFlag ? '有效' : '无效' }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'createTime'">
            {{ formatTime(record.createTime) }}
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
