<script lang="ts" setup>
import type { TradeBankAccount } from '#/api/cmge/trade/types';

import { nextTick, ref, watch } from 'vue';

import { Button, Input, message, Switch } from 'ant-design-vue';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';

interface Props {
  bankAccounts?: TradeBankAccount[];
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  bankAccounts: () => [],
  disabled: false,
});

const emit = defineEmits(['update:bankAccounts']);

const tableData = ref<TradeBankAccount[]>([]);

function getColumns() {
  return [
    { type: 'seq', title: '#', width: 50 },
    {
      field: 'bankName',
      title: '开户行',
      minWidth: 140,
      slots: { default: 'bankName' },
    },
    {
      field: 'bankNo',
      title: '行号',
      minWidth: 120,
      slots: { default: 'bankNo' },
    },
    {
      field: 'bankAccount',
      title: '账号',
      minWidth: 150,
      slots: { default: 'bankAccount' },
    },
    {
      field: 'accountName',
      title: '户名',
      minWidth: 120,
      slots: { default: 'accountName' },
    },
    {
      field: 'currency',
      title: '币种',
      minWidth: 80,
      slots: { default: 'currency' },
    },
    {
      field: 'isDefault',
      title: '默认',
      width: 70,
      slots: { default: 'isDefault' },
    },
    {
      field: 'remark',
      title: '备注',
      minWidth: 120,
      slots: { default: 'remark' },
    },
    {
      title: '操作',
      width: 60,
      fixed: 'right',
      slots: { default: 'actions' },
      visible: !props.disabled,
    },
  ];
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: getColumns(),
    data: tableData.value,
    minHeight: 150,
    maxHeight: 300,
    autoResize: true,
    border: true,
    rowConfig: { isHover: true },
    pagerConfig: { enabled: false },
    toolbarConfig: { enabled: false },
  },
});

watch(
  () => props.bankAccounts,
  async (items) => {
    if (!items) return;
    tableData.value = [...items];
    await nextTick();
    await gridApi.grid?.reloadData(tableData.value);
  },
  { immediate: true },
);

function handleAdd() {
  const newRow: TradeBankAccount = {
    bankName: undefined,
    bankNo: undefined,
    bankAccount: undefined,
    accountName: undefined,
    currency: undefined,
    isDefault: 0,
    remark: undefined,
  };
  tableData.value.push(newRow);
  emit('update:bankAccounts', [...tableData.value]);
}

function handleDelete(rowIndex: number) {
  tableData.value.splice(rowIndex, 1);
  emit('update:bankAccounts', [...tableData.value]);
}

function handleDefaultChange(currentIndex: number, checked: number) {
  if (checked === 1) {
    tableData.value.forEach((row, i) => {
      if (i !== currentIndex) row.isDefault = 0;
    });
  }
  handleRowChange();
}

function handleRowChange() {
  emit('update:bankAccounts', [...tableData.value]);
}

function validate(): boolean {
  for (let i = 0; i < tableData.value.length; i++) {
    if (!tableData.value[i]?.bankAccount) {
      message.warning(`第 ${i + 1} 行银行账号不能为空`);
      return false;
    }
  }
  return true;
}

defineExpose({ validate });
</script>

<template>
  <div class="w-full">
    <div class="mb-2 flex items-center justify-between">
      <span class="text-sm font-medium">银行账户</span>
      <Button v-if="!disabled" type="link" size="small" @click="handleAdd">
        + 添加银行账户
      </Button>
    </div>
    <Grid>
      <template #bankName="{ row }">
        <Input
          v-model:value="row.bankName"
          :bordered="false"
          :disabled="disabled"
          placeholder="开户行"
          size="small"
          @change="handleRowChange"
        />
      </template>
      <template #bankNo="{ row }">
        <Input
          v-model:value="row.bankNo"
          :bordered="false"
          :disabled="disabled"
          placeholder="行号"
          size="small"
          @change="handleRowChange"
        />
      </template>
      <template #bankAccount="{ row }">
        <Input
          v-model:value="row.bankAccount"
          :bordered="false"
          :disabled="disabled"
          placeholder="账号"
          size="small"
          @change="handleRowChange"
        />
      </template>
      <template #accountName="{ row }">
        <Input
          v-model:value="row.accountName"
          :bordered="false"
          :disabled="disabled"
          placeholder="户名"
          size="small"
          @change="handleRowChange"
        />
      </template>
      <template #currency="{ row }">
        <Input
          v-model:value="row.currency"
          :bordered="false"
          :disabled="disabled"
          placeholder="币种"
          size="small"
          @change="handleRowChange"
        />
      </template>
      <template #isDefault="{ row, $rowIndex }">
        <Switch
          v-model:checked="row.isDefault"
          :disabled="disabled"
          :checked-value="1"
          :un-checked-value="0"
          size="small"
          @change="(val: number) => handleDefaultChange($rowIndex, val)"
        />
      </template>
      <template #remark="{ row }">
        <Input
          v-model:value="row.remark"
          :bordered="false"
          :disabled="disabled"
          placeholder="备注"
          size="small"
          @change="handleRowChange"
        />
      </template>
      <template #actions="{ $rowIndex }">
        <TableAction
          :actions="[
            {
              label: '删除',
              type: 'link',
              danger: true,
              onClick: () => handleDelete($rowIndex),
            },
          ]"
        />
      </template>
    </Grid>
  </div>
</template>
