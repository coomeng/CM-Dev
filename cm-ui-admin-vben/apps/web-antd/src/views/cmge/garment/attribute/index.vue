<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { GarmentAttributeApi } from '#/api/cmge/garment/attribute';

import { ref } from 'vue';

import { Page, useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteAttribute, getAttributePage } from '#/api/cmge/garment/attribute';
import { $t } from '#/locales';

import AttributeForm from './modules/attribute-form.vue';

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: AttributeForm,
  destroyOnClose: true,
});

function handleRefresh() {
  gridApi.query();
}

function handleCreate() {
  formModalApi.setData(null).open();
}

function handleEdit(row: GarmentAttributeApi.Attribute) {
  formModalApi.setData(row).open();
}

async function handleDelete(row: GarmentAttributeApi.Attribute) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.name]),
    duration: 0,
  });
  try {
    await deleteAttribute(row.id!);
    message.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    handleRefresh();
  } finally {
    hideLoading();
  }
}

const dataTypeOptions = [
  { label: '文本', value: 1 },
  { label: '数值', value: 2 },
  { label: '单选', value: 3 },
  { label: '多选', value: 4 },
  { label: '日期', value: 5 },
];

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        fieldName: 'name',
        label: '属性名称',
        component: 'Input',
        componentProps: {
          placeholder: '请输入属性名称',
          allowClear: true,
        },
      },
      {
        fieldName: 'code',
        label: '属性编码',
        component: 'Input',
        componentProps: {
          placeholder: '请输入属性编码',
          allowClear: true,
        },
      },
      {
        fieldName: 'dataType',
        label: '数据类型',
        component: 'Select',
        componentProps: {
          options: dataTypeOptions,
          placeholder: '请选择数据类型',
          allowClear: true,
        },
      },
    ],
  },
  gridOptions: {
    columns: [
      { field: 'id', title: 'ID', width: 80 },
      { field: 'code', title: '属性编码', minWidth: 120 },
      { field: 'name', title: '属性名称', minWidth: 120 },
      { field: 'nameEn', title: '英文名称', minWidth: 120 },
      {
        field: 'dataType',
        title: '数据类型',
        width: 100,
        formatter: ({ cellValue }) => {
          const item = dataTypeOptions.find((o) => o.value === cellValue);
          return item?.label || cellValue;
        },
      },
      { field: 'unit', title: '单位', width: 80 },
      {
        field: 'isSystem',
        title: '系统内置',
        width: 100,
        formatter: ({ cellValue }) => (cellValue === 1 ? '是' : '否'),
      },
      { field: 'sort', title: '排序', width: 80 },
      { field: 'createTime', title: '创建时间', minWidth: 180, formatter: 'formatDateTime' },
      {
        field: 'actions',
        title: '操作',
        width: 150,
        fixed: 'right',
        slots: { default: 'actions' },
      },
    ],
    height: 'auto',
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getAttributePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          });
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
      custom: true,
    },
  } as VxeTableGridOptions<GarmentAttributeApi.Attribute>,
});
</script>

<template>
  <Page auto-content-height>
    <FormModal @success="handleRefresh" />
    <Grid table-title="属性库管理">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['属性']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['garment:attribute:create'],
              onClick: handleCreate,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['garment:attribute:update'],
              disabled: row.isSystem === 1,
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['garment:attribute:delete'],
              disabled: row.isSystem === 1,
              popConfirm: row.isSystem === 1 ? undefined : {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
