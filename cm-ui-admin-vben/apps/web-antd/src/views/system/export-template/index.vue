<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { SystemExportTemplateApi } from '#/api/system/export-template';

import { ref } from 'vue';

import { confirm, useVbenModal } from '@vben/common-ui';
import { Page } from '@vben/common-ui';

import { message, Tag } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteExportTemplate,
  getExportTemplatePage,
} from '#/api/system/export-template';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import TemplateForm from './modules/template-form.vue';

const [TemplateFormModal, templateFormModalApi] = useVbenModal({
  connectedComponent: TemplateForm,
  destroyOnClose: true,
});

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 创建模板 */
function handleCreate() {
  templateFormModalApi.setData(null).open();
}

/** 编辑模板 */
function handleEdit(row: SystemExportTemplateApi.ExportTemplate) {
  templateFormModalApi.setData(row).open();
}

/** 复制模板 */
function handleCopy(row: SystemExportTemplateApi.ExportTemplate) {
  templateFormModalApi
    .setData({
      ...row,
      id: undefined,
      templateName: `${row.templateName} (副本)`,
      isDefault: false,
    })
    .open();
}

/** 删除模板 */
async function handleDelete(row: SystemExportTemplateApi.ExportTemplate) {
  await confirm($t('ui.actionMessage.deleteConfirm', [row.templateName]));
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.templateName]),
    duration: 0,
  });
  try {
    await deleteExportTemplate(row.id!);
    message.success($t('ui.actionMessage.deleteSuccess', [row.templateName]));
    handleRefresh();
  } finally {
    hideLoading();
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getExportTemplatePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          });
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isCurrent: true,
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<SystemExportTemplateApi.ExportTemplate>,
});
</script>

<template>
  <Page auto-content-height>
    <TemplateFormModal @success="handleRefresh" />
    <Grid table-title="导出模板管理">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['导出模板']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['system:export-template:create'],
              onClick: handleCreate,
            },
          ]"
        />
      </template>
      <template #templateType="{ row }">
        <Tag v-if="row.templateType === 'excel'" color="success">Excel</Tag>
        <Tag v-else-if="row.templateType === 'pdf'" color="error">PDF</Tag>
        <Tag v-else-if="row.templateType === 'word'" color="processing">
          Word
        </Tag>
      </template>
      <template #configMode="{ row }">
        <Tag v-if="row.configMode === 'quick'" color="blue">快速配置</Tag>
        <Tag v-else color="orange">高级模式</Tag>
      </template>
      <template #isDefault="{ row }">
        <Tag v-if="row.isDefault" color="success">是</Tag>
        <Tag v-else color="default">否</Tag>
      </template>
      <template #status="{ row }">
        <Tag v-if="row.status === 1" color="success">启用</Tag>
        <Tag v-else color="default">禁用</Tag>
      </template>
      <template #action="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.edit'),
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['system:export-template:update'],
              onClick: () => handleEdit(row),
            },
            {
              label: '复制',
              type: 'link',
              icon: ACTION_ICON.COPY,
              auth: ['system:export-template:create'],
              onClick: () => handleCopy(row),
            },
            {
              label: $t('ui.actionTitle.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['system:export-template:delete'],
              onClick: () => handleDelete(row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
