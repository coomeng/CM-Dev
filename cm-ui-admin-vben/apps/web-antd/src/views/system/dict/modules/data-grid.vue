<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { SystemDictDataApi } from '#/api/system/dict/data';
import type { SystemDictTypeApi } from '#/api/system/dict/type';

import { computed, ref, watch } from 'vue';

import { confirm, useVbenModal } from '@vben/common-ui';
import { downloadFileFromBlobPart, isEmpty } from '@vben/utils';

import { Button, Dropdown, Menu, MenuItem, message, Tag } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteDictData,
  deleteDictDataList,
  exportDictData,
  getDictDataPage,
  createDictData,
  updateDictData,
  batchUpdateDictData,
  importDictData,
  downloadImportTemplate,
} from '#/api/system/dict/data';
import { $t } from '#/locales';

import { useDataGridColumns, useDataGridFormSchema } from '../data';
import DataForm from './data-form.vue';
import BatchUpdateForm from './batch-update-form.vue';

// 编辑状态管理
const editingRowId = ref<number | null>(null);
const isNewRow = ref(false);

interface ColumnConfigItem {
  field: string;
  title: string;
  width?: number;
  minWidth?: number;
}

const props = defineProps({
  dictType: {
    type: String,
    default: undefined,
  },
  dictTypeInfo: {
    type: Object as () => SystemDictTypeApi.DictType | null,
    default: null,
  },
});

// 获取基础列配置
function getBaseColumns(): any[] {
  return useDataGridColumns() as any[] || [];
}

// 解析 columnConfig 生成动态列
const dynamicColumns = computed(() => {
  const baseColumns = getBaseColumns();
  if (!props.dictTypeInfo?.columnConfig) {
    return baseColumns;
  }
  try {
    const configStr = props.dictTypeInfo.columnConfig;
    const extColumns: ColumnConfigItem[] = JSON.parse(configStr);
    // 找到操作列的位置，在其前插入动态列
    const actionIndex = baseColumns.findIndex((col: any) => col.title === '操作');
    const newColumns = [...baseColumns];
    const dynamicCols = extColumns.map((col) => ({
      field: col.field.startsWith('ext.') ? `extAttrs.${col.field.slice(4)}` : col.field,
      title: col.title,
      minWidth: col.width || col.minWidth || 120,
    }));
    if (actionIndex > -1) {
      newColumns.splice(actionIndex, 0, ...dynamicCols);
    } else {
      newColumns.push(...dynamicCols);
    }
    return newColumns;
  } catch (e) {
    console.warn('Failed to parse columnConfig:', e);
    return baseColumns;
  }
});

const [DataFormModal, dataFormModalApi] = useVbenModal({
  connectedComponent: DataForm,
  destroyOnClose: true,
});

const [BatchUpdateModal, batchUpdateModalApi] = useVbenModal({
  connectedComponent: BatchUpdateForm,
  destroyOnClose: true,
});

/** 批量修改 */
function handleBatchUpdate() {
  batchUpdateModalApi.setData({
    ids: checkedIds.value,
    count: checkedIds.value.length,
  }).open();
}

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 导出表格 */
async function handleExport() {
  const formValues = await gridApi.formApi.getValues();
  const data = await exportDictData({ dictType: props.dictType, ...formValues });
  downloadFileFromBlobPart({ fileName: '字典数据.xls', source: data });
}

/** 下载导入模板 */
async function handleDownloadTemplate() {
  if (!props.dictType) {
    message.warning('请先选择字典类型');
    return;
  }
  const data = await downloadImportTemplate(props.dictType);
  downloadFileFromBlobPart({ fileName: '字典数据导入模板.xls', source: data });
}

/** 导入文件输入框引用 */
const importInputRef = ref<HTMLInputElement | null>(null);

/** 触发导入文件选择 */
function handleImportClick() {
  if (!props.dictType) {
    message.warning('请先选择字典类型');
    return;
  }
  importInputRef.value?.click();
}

/** 处理导入文件 */
async function handleImportFile(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  const hideLoading = message.loading({ content: '正在导入...', duration: 0 });
  try {
    await importDictData(file, props.dictType!);
    message.success('导入成功');
    handleRefresh();
  } catch (error: any) {
    message.error(error.message || '导入失败');
  } finally {
    hideLoading();
    // 清空文件选择，允许再次选择同一文件
    target.value = '';
  }
}

/** 创建字典数据 */
function handleCreate() {
  dataFormModalApi.setData({ dictType: props.dictType }).open();
}

/** 开始行内编辑 */
function handleEdit(row: SystemDictDataApi.DictData) {
  editingRowId.value = row.id!;
  isNewRow.value = false;
  gridApi.grid?.setEditRow(row);
}

/** 保存行编辑 */
async function handleSave(row: SystemDictDataApi.DictData) {
  const $grid = gridApi.grid;
  if (!$grid) return;

  // 校验当前行
  const errMap = await $grid.validate(row);
  if (errMap) {
    message.error('请检查输入内容');
    return;
  }

  const hideLoading = message.loading({
    content: '正在保存...',
    duration: 0,
  });

  try {
    if (isNewRow.value) {
      // 新增
      await createDictData({
        dictType: props.dictType!,
        label: row.label,
        value: row.value,
        labelEn: row.labelEn,
        sort: row.sort,
        status: row.status,
        colorType: row.colorType,
        cssClass: row.cssClass,
        remark: row.remark,
      });
      message.success('新增成功');
    } else {
      // 更新
      await updateDictData({
        id: row.id,
        dictType: props.dictType!,
        label: row.label,
        value: row.value,
        labelEn: row.labelEn,
        sort: row.sort,
        status: row.status,
        colorType: row.colorType,
        cssClass: row.cssClass,
        remark: row.remark,
      });
      message.success('保存成功');
    }
    editingRowId.value = null;
    isNewRow.value = false;
    $grid.clearEdit();
    handleRefresh();
  } catch (e) {
    console.error(e);
  } finally {
    hideLoading();
  }
}

/** 取消行编辑 */
function handleCancel() {
  const $grid = gridApi.grid;
  if (!$grid) return;

  if (isNewRow.value) {
    // 新增行取消，移除该行
    $grid.revertData();
  } else {
    // 编辑行取消，恢复数据
    $grid.revertData();
  }
  editingRowId.value = null;
  isNewRow.value = false;
  $grid.clearEdit();
}

/** 新增一行 */
async function handleInsertRow() {
  const $grid = gridApi.grid;
  if (!$grid) return;

  const newRow = {
    dictType: props.dictType,
    label: '',
    value: '',
    labelEn: '',
    sort: 0,
    status: 0,
    colorType: '',
    cssClass: '',
    remark: '',
  };

  const { row } = await $grid.insertAt(newRow, -1);
  editingRowId.value = row.id || -1;
  isNewRow.value = true;
  await $grid.setEditRow(row);
}

/** 判断是否正在编辑指定行 */
function isEditing(row: SystemDictDataApi.DictData) {
  return editingRowId.value === row.id || (isNewRow.value && !row.id);
}

/** 删除字典数据 */
async function handleDelete(row: SystemDictDataApi.DictData) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.label]),
    duration: 0,
  });
  try {
    await deleteDictData(row.id!);
    message.success($t('ui.actionMessage.deleteSuccess', [row.label]));
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 批量删除字典数据 */
async function handleDeleteBatch() {
  await confirm($t('ui.actionMessage.deleteBatchConfirm'));
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting'),
    duration: 0,
  });
  try {
    await deleteDictDataList(checkedIds.value);
    checkedIds.value = [];
    message.success($t('ui.actionMessage.deleteSuccess'));
    handleRefresh();
  } finally {
    hideLoading();
  }
}

const checkedIds = ref<number[]>([]);
function handleRowCheckboxChange({
  records,
}: {
  records: SystemDictDataApi.DictData[];
}) {
  checkedIds.value = records.map((item) => item.id!);
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useDataGridFormSchema(),
  },
  gridOptions: {
    id: 'system_dict_data_grid',
    columns: dynamicColumns.value,
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getDictDataPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            dictType: props.dictType,
            ...formValues,
          });
        },
      },
    },
    checkboxConfig: {
      range: true, // 启用鼠标拖拽多选
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    editConfig: {
      trigger: 'manual',
      mode: 'row',
      showStatus: true,
      autoClear: false,
    },
    editRules: {
      label: [{ required: true, message: '请输入字典标签' }],
      value: [{ required: true, message: '请输入字典键值' }],
    },
    customConfig: {
      storage: true,
      checkMethod: ({ column }) => !['checkbox'].includes(column.type as string) && column.field !== 'actions',
    },
    toolbarConfig: {
      refresh: true,
      search: true,
      custom: true,
    },
  } as VxeTableGridOptions<SystemDictDataApi.DictData>,
  gridEvents: {
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
    checkboxRangeEnd: handleRowCheckboxChange,
  },
});

/** 监听 dictType 变化，重新查询 */
watch(
  () => props.dictType,
  () => {
    if (props.dictType) {
      handleRefresh();
    }
  },
);

/** 监听 dictTypeInfo 变化，更新列配置 */
watch(
  () => props.dictTypeInfo,
  () => {
    // 动态更新列配置
    gridApi.setGridOptions({ columns: dynamicColumns.value });
  },
  { deep: true },
);
</script>

<template>
  <div class="flex h-full flex-col">
    <DataFormModal @success="handleRefresh" />
    <BatchUpdateModal @success="handleRefresh" />

    <!-- 隐藏的文件导入输入框 -->
    <input
      ref="importInputRef"
      type="file"
      accept=".xls,.xlsx"
      style="display: none"
      @change="handleImportFile"
    />

    <Grid table-title="字典数据列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '新增一行',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['system:dict:create'],
              disabled: editingRowId !== null,
              onClick: handleInsertRow,
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['system:dict:export'],
              onClick: handleExport,
            },
            {
              label: '导入',
              type: 'primary',
              icon: ACTION_ICON.UPLOAD,
              auth: ['system:dict:create'],
              onClick: handleImportClick,
            },
          ]"
        />
        <Dropdown placement="bottomRight">
          <Button type="primary" style="margin-left: 8px">
            更多
            <template #icon>
              <span class="anticon" style="margin-left: 4px">▼</span>
            </template>
          </Button>
          <template #overlay>
            <Menu>
              <MenuItem key="template" @click="handleDownloadTemplate">
                下载导入模板
              </MenuItem>
              <MenuItem
                key="batchUpdate"
                :disabled="isEmpty(checkedIds) || editingRowId !== null"
                @click="handleBatchUpdate"
              >
                批量修改
              </MenuItem>
              <MenuItem
                key="batchDelete"
                :disabled="isEmpty(checkedIds) || editingRowId !== null"
                @click="handleDeleteBatch"
              >
                <span style="color: #ff4d4f">批量删除</span>
              </MenuItem>
            </Menu>
          </template>
        </Dropdown>
      </template>
      <template #colorType="{ row }">
        <Tag :color="row.colorType">{{ row.colorType }}</Tag>
      </template>
      <template #cssClass="{ row }">
        <Tag :color="row.cssClass">{{ row.cssClass }}</Tag>
      </template>
      <template #actions="{ row }">
        <!-- 编辑中状态：显示保存/取消 -->
        <TableAction
          v-if="isEditing(row)"
          :actions="[
            {
              label: '保存',
              type: 'link',
              icon: 'lucide:check',
              auth: ['system:dict:update'],
              onClick: handleSave.bind(null, row),
            },
            {
              label: '取消',
              type: 'link',
              icon: 'lucide:x',
              onClick: handleCancel,
            },
          ]"
        />
        <!-- 非编辑状态：显示编辑/删除 -->
        <TableAction
          v-else
          :actions="[
            {
              label: $t('common.edit'),
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['system:dict:update'],
              disabled: editingRowId !== null,
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['system:dict:delete'],
              disabled: editingRowId !== null,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.label]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </div>
</template>
