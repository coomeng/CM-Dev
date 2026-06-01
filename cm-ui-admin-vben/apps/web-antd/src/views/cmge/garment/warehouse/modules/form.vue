<script lang="ts" setup>
import type { GarmentWarehouseApi } from '#/api/cmge/garment/warehouse';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  createWarehouse,
  getSimpleWarehouseList,
  getWarehouse,
  updateWarehouse,
} from '#/api/cmge/garment/warehouse';

const emit = defineEmits(['success']);
const formData = ref<GarmentWarehouseApi.Warehouse>();

const getTitle = computed(() =>
  formData.value?.id ? '编辑仓库' : '新增仓库',
);

// 可选类型选项
const selectableTypeOptions = [
  { label: '入库码单可选', value: 'stock_in' },
  { label: '采购入库可选', value: 'purchase_in' },
  { label: '销售出库可选', value: 'sale_out' },
  { label: '调拨单可选', value: 'transfer' },
  { label: '盘点单可选', value: 'inventory' },
];

// 上级仓库选项
const parentOptions = ref<{ label: string; value: number }[]>([]);

async function loadParentOptions() {
  try {
    const list = await getSimpleWarehouseList();
    parentOptions.value = [
      { label: '顶级仓库', value: 0 },
      ...list.map((item) => ({
        label: item.name,
        value: item.id!,
      })),
    ];
  } catch (error) {
    console.error('加载上级仓库失败', error);
  }
}

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      fieldName: 'id',
      dependencies: {
        show: () => false,
        triggerFields: [''],
      },
    },
    {
      component: 'Input',
      fieldName: 'code',
      label: '仓库编号',
      rules: 'required',
      componentProps: {
        placeholder: '请输入仓库编号',
      },
    },
    {
      component: 'Input',
      fieldName: 'name',
      label: '仓库名称',
      rules: 'required',
      componentProps: {
        placeholder: '请输入仓库名称',
      },
    },
    {
      component: 'Input',
      fieldName: 'nameEn',
      label: '英文名称',
      componentProps: {
        placeholder: '请输入英文名称',
      },
    },
    {
      component: 'Select',
      fieldName: 'parentId',
      label: '上级仓库',
      componentProps: {
        options: parentOptions,
        placeholder: '请选择上级仓库',
        showSearch: true,
        filterOption: (input: string, option: any) =>
          option.label.toLowerCase().includes(input.toLowerCase()),
      },
    },
    {
      component: 'Switch',
      fieldName: 'disabled',
      label: '是否禁用',
      componentProps: {
        checkedValue: 1,
        unCheckedValue: 0,
      },
    },
    {
      component: 'Select',
      fieldName: 'selectableTypes',
      label: '可选类型',
      componentProps: {
        options: selectableTypeOptions,
        mode: 'multiple',
        placeholder: '请选择可选类型',
      },
    },
    {
      component: 'Switch',
      fieldName: 'purchaseDefault',
      label: '采购默认选择本地仓库',
      componentProps: {
        checkedValue: 1,
        unCheckedValue: 0,
      },
    },
    {
      component: 'Input',
      fieldName: 'thirdPartySupplier',
      label: '第三方供应商',
      componentProps: {
        placeholder: '请输入第三方供应商',
      },
    },
    {
      component: 'InputNumber',
      fieldName: 'sort',
      label: '排序',
      componentProps: {
        placeholder: '请输入排序',
        min: 0,
      },
    },
    {
      component: 'Textarea',
      fieldName: 'remark',
      label: '备注',
      componentProps: {
        placeholder: '请输入备注',
        rows: 3,
      },
    },
  ],
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    const data = (await formApi.getValues()) as any;
    // 处理可选类型
    if (Array.isArray(data.selectableTypes)) {
      data.selectableTypes = JSON.stringify(data.selectableTypes);
    }
    try {
      await (data.id ? updateWarehouse(data) : createWarehouse(data));
      await modalApi.close();
      emit('success');
      message.success('操作成功');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    await loadParentOptions();
    const data = modalApi.getData<GarmentWarehouseApi.Warehouse>();
    if (!data || !data.id) {
      // 新增，设置默认值和上级ID
      await formApi.setValues({
        parentId: data?.parentId || 0,
        disabled: 0,
        purchaseDefault: 0,
        sort: 0,
      });
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getWarehouse(data.id);
      // 解析可选类型
      let selectableTypes: string[] = [];
      if (formData.value.selectableTypes) {
        try {
          selectableTypes = JSON.parse(formData.value.selectableTypes);
        } catch {
          selectableTypes = [];
        }
      }
      await formApi.setValues({
        ...formData.value,
        selectableTypes,
      });
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal class="w-2/5" :title="getTitle">
    <Form class="mx-4" />
  </Modal>
</template>
