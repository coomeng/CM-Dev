<script lang="ts" setup>
import type { TradeContact } from '#/api/cmge/trade/types';

import { nextTick, ref, watch } from 'vue';

import { Button, Input, message, Switch } from 'ant-design-vue';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';

interface Props {
  contacts?: TradeContact[];
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  contacts: () => [],
  disabled: false,
});

const emit = defineEmits(['update:contacts']);

const tableData = ref<TradeContact[]>([]);

function getColumns() {
  return [
    { type: 'seq', title: '#', width: 50 },
    {
      field: 'name',
      title: '姓名',
      minWidth: 100,
      slots: { default: 'name' },
    },
    {
      field: 'position',
      title: '职位',
      minWidth: 100,
      slots: { default: 'position' },
    },
    {
      field: 'phone',
      title: '电话',
      minWidth: 120,
      slots: { default: 'phone' },
    },
    {
      field: 'email',
      title: '邮箱',
      minWidth: 140,
      slots: { default: 'email' },
    },
    {
      field: 'wechat',
      title: '微信',
      minWidth: 110,
      slots: { default: 'wechat' },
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
  () => props.contacts,
  async (items) => {
    if (!items) return;
    tableData.value = [...items];
    await nextTick();
    await gridApi.grid?.reloadData(tableData.value);
  },
  { immediate: true },
);

function handleAdd() {
  const newRow: TradeContact = {
    name: undefined,
    position: undefined,
    phone: undefined,
    email: undefined,
    wechat: undefined,
    isDefault: 0,
    remark: undefined,
  };
  tableData.value.push(newRow);
  emit('update:contacts', [...tableData.value]);
}

function handleDelete(rowIndex: number) {
  tableData.value.splice(rowIndex, 1);
  emit('update:contacts', [...tableData.value]);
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
  emit('update:contacts', [...tableData.value]);
}

function validate(): boolean {
  for (let i = 0; i < tableData.value.length; i++) {
    if (!tableData.value[i]?.name) {
      message.warning(`第 ${i + 1} 行联系人姓名不能为空`);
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
      <span class="text-sm font-medium">联系人</span>
      <Button v-if="!disabled" type="link" size="small" @click="handleAdd">
        + 添加联系人
      </Button>
    </div>
    <Grid>
      <template #name="{ row }">
        <Input
          v-model:value="row.name"
          :bordered="false"
          :disabled="disabled"
          placeholder="姓名"
          size="small"
          @change="handleRowChange"
        />
      </template>
      <template #position="{ row }">
        <Input
          v-model:value="row.position"
          :bordered="false"
          :disabled="disabled"
          placeholder="职位"
          size="small"
          @change="handleRowChange"
        />
      </template>
      <template #phone="{ row }">
        <Input
          v-model:value="row.phone"
          :bordered="false"
          :disabled="disabled"
          placeholder="电话"
          size="small"
          @change="handleRowChange"
        />
      </template>
      <template #email="{ row }">
        <Input
          v-model:value="row.email"
          :bordered="false"
          :disabled="disabled"
          placeholder="邮箱"
          size="small"
          @change="handleRowChange"
        />
      </template>
      <template #wechat="{ row }">
        <Input
          v-model:value="row.wechat"
          :bordered="false"
          :disabled="disabled"
          placeholder="微信"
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
