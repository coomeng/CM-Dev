<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { GarmentCategoryApi } from '#/api/cmge/garment/category';

import { ref, watch } from 'vue';

import { Page } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { useGridColumnConfig } from '#/hooks/useGridColumnConfig';
import { useUnsavedChangesWarning } from '#/hooks/useUnsavedChangesWarning';
import {
  createCategory,
  deleteCategory,
  getCategoryPage,
  updateCategory,
} from '#/api/cmge/garment/category';

// 编辑状态管理
const editingRowId = ref<number | string | null>(null);
const isNewRow = ref(false);
const currentEditingRow = ref<GarmentCategoryApi.Category | null>(null);

function handleRefresh() {
  gridApi.query();
}

// 在指定行后新增一行
async function handleInsertAfter(row: GarmentCategoryApi.Category) {
  const $grid = gridApi.grid;
  if (!$grid) return;

  const newRow: Partial<GarmentCategoryApi.Category> = {
    code: '',
    name: '',
    nameEn: '',
    defaultUnit: '',
    categoryGroup: '',
    remark: '',
  };

  const allRows = $grid.getData();
  const currentIndex = allRows.findIndex((r: any) => r === row || r.id === row.id);
  const nextRow = currentIndex >= 0 && currentIndex < allRows.length - 1
    ? allRows[currentIndex + 1]
    : null;

  const { row: insertedRow } = await $grid.insertAt(newRow, nextRow || -1);
  editingRowId.value = insertedRow.id || `temp_${Date.now()}`;
  isNewRow.value = true;
  currentEditingRow.value = insertedRow;
  await $grid.setEditRow(insertedRow);
}

// 在末尾新增一行
async function handleAppendRow() {
  const $grid = gridApi.grid;
  if (!$grid) return;

  const newRow: Partial<GarmentCategoryApi.Category> = {
    code: '',
    name: '',
    nameEn: '',
    defaultUnit: '',
    categoryGroup: '',
    remark: '',
  };

  const { row: insertedRow } = await $grid.insertAt(newRow, -1);
  editingRowId.value = insertedRow.id || `temp_${Date.now()}`;
  isNewRow.value = true;
  currentEditingRow.value = insertedRow;
  await $grid.setEditRow(insertedRow);
}

// 开始行内编辑
function handleEdit(row: GarmentCategoryApi.Category) {
  editingRowId.value = row.id!;
  isNewRow.value = false;
  currentEditingRow.value = row;
  gridApi.grid?.setEditRow(row);
}

// 取消编辑
async function handleCancel() {
  const $grid = gridApi.grid;
  if (!$grid) return;

  if (isNewRow.value) {
    const allRows = $grid.getData();
    const tempRow = allRows.find((r: any) =>
      r.id === undefined || r.id === null || typeof r.id === 'string'
    );
    if (tempRow) {
      await $grid.remove(tempRow);
    }
  }

  $grid.clearEdit();
  editingRowId.value = null;
  isNewRow.value = false;
  currentEditingRow.value = null;
}

// 保存行
async function handleSaveRow(row: GarmentCategoryApi.Category) {
  const $grid = gridApi.grid;
  if (!$grid) return;

  // 验证必填字段
  if (!row.code?.trim()) {
    message.warning('请输入类别编码');
    return;
  }
  if (!row.name?.trim()) {
    message.warning('请输入类别名称');
    return;
  }

  const hideLoading = message.loading({ content: '正在保存...', duration: 0 });
  try {
    if (isNewRow.value || !row.id || typeof row.id === 'string') {
      // 新增时不传 id，VxeTable 生成的临时 id 是字符串格式
      const { id, ...rest } = row;
      await createCategory(rest as GarmentCategoryApi.Category);
      message.success('新增成功');
    } else {
      await updateCategory(row);
      message.success('保存成功');
    }
    editingRowId.value = null;
    isNewRow.value = false;
    currentEditingRow.value = null;
    $grid.clearEdit();
    handleRefresh();
  } catch (e: any) {
    message.error(e.message || '保存失败');
  } finally {
    hideLoading();
  }
}

// 删除单行
async function handleRemoveRow(row: GarmentCategoryApi.Category) {
  const $grid = gridApi.grid;
  if (!$grid) return;

  if (row.id && typeof row.id === 'number') {
    const hideLoading = message.loading({ content: '正在删除...', duration: 0 });
    try {
      await deleteCategory(row.id);
      message.success('删除成功');
      await $grid.remove(row);
    } catch (e: any) {
      message.error(e.message || '删除失败');
    } finally {
      hideLoading();
    }
  } else {
    await $grid.remove(row);
  }
}

// 删除选中的行
async function handleRemoveSelectedRows() {
  const $grid = gridApi.grid;
  if (!$grid) return;

  const selectedRows = $grid.getCheckboxRecords() as GarmentCategoryApi.Category[];
  if (selectedRows.length === 0) {
    message.warning('请先选择要删除的行');
    return;
  }

  const savedRows = selectedRows.filter((row) => typeof row.id === 'number');

  const hideLoading = message.loading({ content: '正在删除...', duration: 0 });
  try {
    for (const row of savedRows) {
      await deleteCategory(row.id!);
    }
    if (savedRows.length > 0) {
      message.success(`成功删除 ${savedRows.length} 条记录`);
    }
    for (const row of selectedRows) {
      await $grid.remove(row);
    }
  } catch (e: any) {
    message.error(e.message || '删除失败');
  } finally {
    hideLoading();
  }
}

// 判断是否正在编辑指定行
function isEditing(row: GarmentCategoryApi.Category) {
  if (isNewRow.value && (row.id === undefined || row.id === null || typeof row.id === 'string')) {
    return editingRowId.value === row.id || editingRowId.value?.toString().startsWith('temp_');
  }
  return editingRowId.value === row.id;
}

// 列配置保存函数（稍后初始化）
let saveColumnConfig: (() => void) | null = null;

const [Grid, gridApi] = useVbenVxeGrid({
  gridEvents: {
    // 监听"列设置"弹窗确认事件（只在 confirm 时保存）
    custom: ({ type }: { type: string }) => {
      if (type === 'confirm' && saveColumnConfig) {
        saveColumnConfig();
      }
    },
    // 监听列宽变化事件
    resizableChange: () => {
      if (saveColumnConfig) {
        saveColumnConfig();
      }
    },
  },
  formOptions: {
    schema: [
      {
        fieldName: 'name',
        label: '类别名称',
        component: 'Input',
        componentProps: {
          placeholder: '请输入类别名称',
          allowClear: true,
        },
      },
      {
        fieldName: 'code',
        label: '类别编码',
        component: 'Input',
        componentProps: {
          placeholder: '请输入类别编码',
          allowClear: true,
        },
      },
      {
        fieldName: 'categoryGroup',
        label: '分组',
        component: 'Input',
        componentProps: {
          placeholder: '请输入分组',
          allowClear: true,
        },
      },
    ],
  },
  gridOptions: {
    keepSource: true,
    columns: [
      { type: 'checkbox', width: 30 },
      {
        field: '_rowAdd',
        title: '',
        width: 30,
        align: 'center',
        showOverflow: false,
        slots: { header: 'row_add_header', default: 'row_add_cell' },
      },
      {
        field: '_rowRemove',
        title: '',
        width: 30,
        align: 'center',
        showOverflow: false,
        slots: { header: 'row_remove_header', default: 'row_remove_cell' },
      },
      {
        field: 'code',
        title: '类别编码',
        minWidth: 120,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'name',
        title: '类别名称',
        minWidth: 150,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'nameEn',
        title: '英文名称',
        width: 120,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'categoryGroup',
        title: '分组',
        width: 120,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'defaultUnit',
        title: '默认单位',
        width: 100,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'remark',
        title: '备注',
        minWidth: 150,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'sort',
        title: '排序',
        width: 80,
        editRender: { name: 'VxeInput', immediate: true, attrs: { type: 'number', placeholder: '0' } },
      },
      {
        field: 'actions',
        title: '操作',
        width: 120,
        fixed: 'right',
        slots: { default: 'actions' },
      },
    ],
    height: 'auto',
    border: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getCategoryPage({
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
    editConfig: {
      trigger: 'manual',
      mode: 'row',
      showStatus: true,
      autoClear: false,
      showIcon: false,
    },
    editRules: {
      code: [{ required: true, message: '请输入类别编码' }],
      name: [{ required: true, message: '请输入类别名称' }],
    },
    checkboxConfig: {
      range: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
      custom: true,
    },
  } as VxeTableGridOptions<GarmentCategoryApi.Category>,
});

// 全局列配置（支持字段映射：shortName → nameEn）
const PAGE_KEY = 'erp/garment/category';
const { handleColumnChange } = useGridColumnConfig(PAGE_KEY, {
  gridApi,
  fieldMapping: { shortName: 'nameEn' }, // 旧字段名 → 新字段名
});

// 设置列配置保存函数，供 gridEvents 中的事件调用
saveColumnConfig = () => {
  if (gridApi.grid) {
    handleColumnChange(gridApi.grid);
  }
};

// 未保存修改警告 + Ctrl+S 快捷键保存
const { setHasUnsavedChanges } = useUnsavedChangesWarning({
  onSave: () => {
    if (currentEditingRow.value) {
      handleSaveRow(currentEditingRow.value);
    }
  },
});

// 监听编辑状态变化，自动设置未保存警告
watch(editingRowId, (newVal, oldVal) => {
  if (newVal !== null && oldVal === null) {
    setHasUnsavedChanges(true);
  } else if (newVal === null && oldVal !== null) {
    setHasUnsavedChanges(false);
  }
});
</script>

<template>
  <Page auto-content-height>
    <Grid table-title="物料类别管理">
      <!-- 工具栏按钮 -->
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '保存列配置',
              type: 'default',
              auth: ['system:grid-column-config:update'],
              onClick: () => gridApi.grid && handleColumnChange(gridApi.grid),
            },
          ]"
        />
      </template>
      <!-- ➕ 列表头 -->
      <template #row_add_header>
        <span class="row-action-btn add" @click="handleAppendRow">+</span>
      </template>
      <!-- ➕ 列单元格 -->
      <template #row_add_cell="{ row }">
        <span class="row-action-btn add" @click="handleInsertAfter(row)">+</span>
      </template>
      <!-- ➖ 列表头 -->
      <template #row_remove_header>
        <span class="row-action-btn remove" @click="handleRemoveSelectedRows">-</span>
      </template>
      <!-- ➖ 列单元格 -->
      <template #row_remove_cell="{ row }">
        <span class="row-action-btn remove" @click="handleRemoveRow(row)">-</span>
      </template>
      <!-- 操作列 -->
      <template #actions="{ row }">
        <TableAction
          v-if="isEditing(row)"
          :actions="[
            {
              label: '保存',
              type: 'link',
              icon: 'lucide:check',
              onClick: handleSaveRow.bind(null, row),
            },
            {
              label: '取消',
              type: 'link',
              icon: 'lucide:x',
              onClick: handleCancel,
            },
          ]"
        />
        <TableAction
          v-else
          :actions="[
            {
              label: '编辑',
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['garment:category:update'],
              disabled: editingRowId !== null,
              onClick: handleEdit.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>

<style scoped>
.row-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s;
}

.row-action-btn.add {
  color: #1890ff;
}

.row-action-btn.add:hover {
  background-color: #e6f7ff;
  color: #096dd9;
}

.row-action-btn.remove {
  color: #ff4d4f;
}

.row-action-btn.remove:hover {
  background-color: #fff1f0;
  color: #cf1322;
}
</style>
