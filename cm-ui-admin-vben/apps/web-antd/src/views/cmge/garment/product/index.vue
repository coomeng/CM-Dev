<script lang="ts" setup>
import type { VxeGridInstance, VxeTableGridOptions } from '#/adapter/vxe-table';
import type { GarmentCategoryApi } from '#/api/cmge/garment/category';
import type { GarmentProductApi } from '#/api/cmge/garment/product';

import { computed, h, onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { getDictOptions } from '@vben/hooks';


import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { useGridColumnConfig } from '#/hooks/useGridColumnConfig';
import { useUnsavedChangesWarning } from '#/hooks/useUnsavedChangesWarning';
import { getSimpleCategoryList } from '#/api/cmge/garment/category';
import { AutoComplete, InputNumber, message, Modal, Select, Tag } from 'ant-design-vue';

import {
  createProductItem,
  deleteProductItem,
  getProductItemPage,
  updateProductItem,
  updateProductItemStatus,
} from '#/api/cmge/garment/product';
import { createPinyinFilterOption } from '#/utils/pinyinSearch';

const categoryList = ref<GarmentCategoryApi.Category[]>([]);

// 编辑状态管理
const editingRowId = ref<number | string | null>(null);
const isNewRow = ref(false);
const currentEditingRow = ref<GarmentProductApi.ProductItem | null>(null);

// 类别选项（Select 组件格式）
const categoryOptions = computed(() => {
  return categoryList.value.map((c) => ({
    label: c.name,
    value: c.id,
  }));
});

// 单位选项（从字典加载，字典类型 cmge_unit）
const unitOptions = computed(() => getDictOptions('cmge_unit'));

async function loadCategoryList() {
  categoryList.value = await getSimpleCategoryList();
}

onMounted(() => {
  loadCategoryList();
});

// 获取大类名称
function getCategoryName(categoryId: number): string {
  const category = categoryList.value.find((c) => c.id === categoryId);
  return category?.name || '';
}

// 获取单位名称
function getUnitName(unitValue: string): string {
  const unit = unitOptions.value.find((u: any) => u.value === unitValue);
  return unit?.label || unitValue || '';
}

// 刷新表格
function handleRefresh() {
  gridApi.query();
}

// 在指定行后新增一行
async function handleInsertAfter(row: GarmentProductApi.ProductItem) {
  const $grid = gridApi.grid;
  if (!$grid) return;

  const newRow: Partial<GarmentProductApi.ProductItem> = {
    name: '',
    unit: '',
    status: 0,
  };

  // insertAt 是在指定行之前插入，所以需要找到下一行
  const allRows = $grid.getData();
  const currentIndex = allRows.findIndex((r: any) => r === row || r.id === row.id);
  const nextRow = currentIndex >= 0 && currentIndex < allRows.length - 1
    ? allRows[currentIndex + 1]
    : null;

  // 如果有下一行，在下一行之前插入；否则在末尾插入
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

  const newRow: Partial<GarmentProductApi.ProductItem> = {
    name: '',
    unit: '',
    status: 0,
  };

  const { row: insertedRow } = await $grid.insertAt(newRow, -1);
  editingRowId.value = insertedRow.id || `temp_${Date.now()}`;
  isNewRow.value = true;
  currentEditingRow.value = insertedRow;
  await $grid.setEditRow(insertedRow);
}

// 开始行内编辑
function handleEdit(row: GarmentProductApi.ProductItem) {
  editingRowId.value = row.id!;
  isNewRow.value = false;
  currentEditingRow.value = row;
  gridApi.grid?.setEditRow(row);
}

// 保存行编辑
async function handleSaveRow(row: GarmentProductApi.ProductItem) {
  const $grid = gridApi.grid;
  if (!$grid) return;

  // 校验当前行
  const errMap = await $grid.validate(row);
  if (errMap) {
    message.error('请检查输入内容');
    return;
  }

  const hideLoading = message.loading({ content: '正在保存...', duration: 0 });

  try {
    if (isNewRow.value) {
      // 新增时不传 id，VxeTable 生成的临时 id 是字符串格式
      const { id, ...rest } = row;
      await createProductItem(rest as GarmentProductApi.ProductItem);
      message.success('新增成功');
    } else {
      await updateProductItem(row);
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

// 取消行编辑
function handleCancel() {
  const $grid = gridApi.grid;
  if (!$grid) return;

  $grid.revertData();
  editingRowId.value = null;
  isNewRow.value = false;
  currentEditingRow.value = null;
  $grid.clearEdit();
}

// 删除单行
async function handleRemoveRow(row: GarmentProductApi.ProductItem) {
  const $grid = gridApi.grid;
  if (!$grid) return;

  // 检查是否是已保存的行
  const id = row.id;
  const isSavedRow = id !== undefined && id !== null && typeof id === 'number';

  if (isSavedRow) {
    const hideLoading = message.loading({ content: '正在删除...', duration: 0 });
    try {
      await deleteProductItem(id);
      message.success('删除成功');
    } catch (e: any) {
      message.error(e.message || '删除失败');
      return;
    } finally {
      hideLoading();
    }
  }
  await $grid.remove(row);
}

// 删除选中的多行
async function handleRemoveSelectedRows() {
  const $grid = gridApi.grid;
  if (!$grid) return;

  const selectedRows = $grid.getCheckboxRecords() as GarmentProductApi.ProductItem[];
  if (selectedRows.length === 0) {
    message.warning('请先选择要删除的行');
    return;
  }

  // 过滤掉已启用的行
  const deletableRows = selectedRows.filter((row) => row.status !== 1);
  const enabledCount = selectedRows.length - deletableRows.length;
  if (enabledCount > 0) {
    message.warning(`已跳过 ${enabledCount} 条已启用的记录`);
  }
  if (deletableRows.length === 0) {
    return;
  }

  // 分离已保存的行和新增的行
  const savedRows = deletableRows.filter((row) => {
    const id = row.id;
    return id !== undefined && id !== null && typeof id === 'number';
  });

  const hideLoading = message.loading({ content: '正在删除...', duration: 0 });
  try {
    // 删除已保存的行
    for (const row of savedRows) {
      await deleteProductItem(row.id!);
    }
    if (savedRows.length > 0) {
      message.success(`成功删除 ${savedRows.length} 条记录`);
    }
    // 从表格中移除可删除的行
    for (const row of deletableRows) {
      await $grid.remove(row);
    }
  } catch (e: any) {
    message.error(e.message || '删除失败');
  } finally {
    hideLoading();
  }
}

// 判断是否正在编辑指定行
function isEditing(row: GarmentProductApi.ProductItem) {
  // 新增行时，id 可能是临时字符串
  if (isNewRow.value && (row.id === undefined || row.id === null || typeof row.id === 'string')) {
    return editingRowId.value === row.id || editingRowId.value?.toString().startsWith('temp_');
  }
  return editingRowId.value === row.id;
}

// ========== 工具栏功能 ==========

// 批量启用
async function handleBatchEnable() {
  const $grid = gridApi.grid;
  if (!$grid) return;

  const selectedRows = $grid.getCheckboxRecords() as GarmentProductApi.ProductItem[];
  const savedRows = selectedRows.filter((row) => typeof row.id === 'number');

  if (savedRows.length === 0) {
    message.warning('请先选择已保存的行');
    return;
  }

  const hideLoading = message.loading({ content: '正在启用...', duration: 0 });
  try {
    await updateProductItemStatus(savedRows.map((r) => r.id!), 1);
    message.success(`成功启用 ${savedRows.length} 条记录`);
    handleRefresh();
  } catch (e: any) {
    message.error(e.message || '启用失败');
  } finally {
    hideLoading();
  }
}

// 批量取消启用
async function handleBatchDisable() {
  const $grid = gridApi.grid;
  if (!$grid) return;

  const selectedRows = $grid.getCheckboxRecords() as GarmentProductApi.ProductItem[];
  const savedRows = selectedRows.filter((row) => typeof row.id === 'number');

  if (savedRows.length === 0) {
    message.warning('请先选择已保存的行');
    return;
  }

  const hideLoading = message.loading({ content: '正在取消启用...', duration: 0 });
  try {
    await updateProductItemStatus(savedRows.map((r) => r.id!), 0);
    message.success(`成功取消启用 ${savedRows.length} 条记录`);
    handleRefresh();
  } catch (e: any) {
    message.error(e.message || '取消启用失败');
  } finally {
    hideLoading();
  }
}

// 本行复制N次
const copyCount = ref(1);
function handleCopyRows() {
  const $grid = gridApi.grid;
  if (!$grid) return;

  const selectedRows = $grid.getCheckboxRecords() as GarmentProductApi.ProductItem[];
  if (selectedRows.length === 0) {
    message.warning('请先选择要复制的行');
    return;
  }

  Modal.confirm({
    title: '复制行',
    content: () => {
      return h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, [
        h('span', '复制次数：'),
        h(InputNumber, {
          min: 1,
          max: 100,
          value: copyCount.value,
          onChange: (val: number) => {
            copyCount.value = val || 1;
          },
        }),
      ]);
    },
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      const count = copyCount.value;
      for (const row of selectedRows) {
        for (let i = 0; i < count; i++) {
          const newRow: Partial<GarmentProductApi.ProductItem> = {
            ...row,
            id: undefined,
          };
          await $grid.insertAt(newRow, row);
        }
      }
      message.success(`成功复制 ${selectedRows.length * count} 行`);
    },
  });
}

// 批量保存
async function handleBatchSave() {
  const $grid = gridApi.grid;
  if (!$grid) return;

  const { insertRecords, updateRecords } = $grid.getRecordset();
  const totalCount = insertRecords.length + updateRecords.length;

  if (totalCount === 0) {
    message.info('没有需要保存的数据');
    return;
  }

  const hideLoading = message.loading({ content: '正在批量保存...', duration: 0 });
  try {
    // 保存新增的行
    for (const row of insertRecords) {
      const { id, ...rest } = row;
      await createProductItem(rest as GarmentProductApi.ProductItem);
    }
    // 保存修改的行
    for (const row of updateRecords) {
      await updateProductItem(row as GarmentProductApi.ProductItem);
    }

    message.success(`成功保存 ${totalCount} 条记录`);
    editingRowId.value = null;
    isNewRow.value = false;
    $grid.clearEdit();
    handleRefresh();
  } catch (e: any) {
    message.error(e.message || '保存失败');
  } finally {
    hideLoading();
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        fieldName: 'name',
        label: '商品名称',
        component: 'Input',
        componentProps: {
          placeholder: '请输入商品名称',
          allowClear: true,
        },
      },
      {
        fieldName: 'categoryId',
        label: '所属大类',
        component: 'Select',
        componentProps: {
          options: categoryList,
          fieldNames: { label: 'name', value: 'id' },
          placeholder: '请选择所属大类',
          allowClear: true,
          showSearch: true,
          optionFilterProp: 'label',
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
        field: 'status',
        title: '状态',
        width: 66,
        align: 'center',
        slots: { default: 'status' },
      },
      {
        field: 'categoryId',
        title: '物料大类',
        width: 120,
        editRender: {},
        slots: { default: 'categoryId', edit: 'categoryId_edit' },
      },
      {
        field: 'name',
        title: '物料名称',
        minWidth: 120,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'unit',
        title: '单位',
        width: 80,
        editRender: {},
        slots: { default: 'unit', edit: 'unit_edit' },
      },
      {
        field: 'spec',
        title: '幅宽/规格/品质',
        minWidth: 120,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'attrCode',
        title: '代码',
        width: 80,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'color',
        title: '颜色',
        width: 80,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'part',
        title: '部位',
        width: 80,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'size',
        title: '尺码',
        width: 80,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'brand',
        title: '品牌/商店',
        width: 100,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'material',
        title: '品质/材质',
        width: 100,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'finishing',
        title: '后处理',
        width: 100,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'productClass',
        title: '商品分类',
        width: 100,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'barcode',
        title: '条形码',
        minWidth: 120,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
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
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getProductItemPage({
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
    border: true,
    editConfig: {
      trigger: 'manual',
      mode: 'row',
      showStatus: true,
      autoClear: false,
      showIcon: false,
    },
    editRules: {
      categoryId: [{ required: true, message: '请选择物料大类' }],
      name: [{ required: true, message: '请输入物料名称' }],
      unit: [{ required: true, message: '请输入单位' }],
    },
    checkboxConfig: {
      range: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
      custom: true,
    },
  } as VxeTableGridOptions<GarmentProductApi.ProductItem>,
});

// 全局列配置（简化版API：自动初始化，自动解绑）
const PAGE_KEY = 'erp/garment/product';
const { handleColumnChange } = useGridColumnConfig(PAGE_KEY, { gridApi });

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
    <Grid table-title="物料明细管理">
      <!-- 工具栏按钮 -->
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '启用',
              type: 'primary',
              auth: ['garment:product:update'],
              onClick: handleBatchEnable,
            },
            {
              label: '取消启用',
              type: 'default',
              auth: ['garment:product:update'],
              onClick: handleBatchDisable,
            },
            {
              label: '复制N次',
              type: 'default',
              auth: ['garment:product:create'],
              onClick: handleCopyRows,
            },
            {
              label: '批量保存',
              type: 'primary',
              auth: ['garment:product:create', 'garment:product:update'],
              onClick: handleBatchSave,
            },
            {
              label: '保存列配置',
              type: 'default',
              auth: ['system:grid-column-config:update'],
              onClick: () => gridApi.grid && handleColumnChange(gridApi.grid),
            },
          ]"
        />
      </template>
      <!-- ➕ 列表头：在末尾新增行 -->
      <template #row_add_header>
        <span
          class="row-action-btn add"
          @click="handleAppendRow"
        >+</span>
      </template>
      <!-- ➕ 列单元格：在当前行下方新增 -->
      <template #row_add_cell="{ row }">
        <span
          class="row-action-btn add"
          @click="handleInsertAfter(row)"
        >+</span>
      </template>
      <!-- ➖ 列表头：删除选中的行 -->
      <template #row_remove_header>
        <span
          class="row-action-btn remove"
          @click="handleRemoveSelectedRows"
        >-</span>
      </template>
      <!-- ➖ 列单元格：删除当前行 -->
      <template #row_remove_cell="{ row }">
        <span
          v-if="row.status !== 1"
          class="row-action-btn remove"
          @click="handleRemoveRow(row)"
        >-</span>
        <span
          v-else
          class="row-action-btn disabled"
        >-</span>
      </template>
      <!-- 状态列 -->
      <template #status="{ row }">
        <Tag :color="row.status === 1 ? 'success' : 'default'">
          {{ row.status === 1 ? '已启用' : '未启用' }}
        </Tag>
      </template>
      <template #categoryId="{ row }">
        {{ getCategoryName(row.categoryId) }}
      </template>
      <template #categoryId_edit="{ row }">
        <Select
          v-model:value="row.categoryId"
          :options="categoryOptions"
          placeholder="请选择"
          style="width: 100%"
          show-search
          :filter-option="createPinyinFilterOption()"
        />
      </template>
      <template #unit="{ row }">
        {{ getUnitName(row.unit) }}
      </template>
      <template #unit_edit="{ row }">
        <Select
          v-model:value="row.unit"
          :options="unitOptions"
          placeholder="请选择"
          style="width: 100%"
          show-search
          :filter-option="createPinyinFilterOption()"
        />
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
        <!-- 非编辑状态：显示编辑/删除 -->
        <TableAction
          v-else
          :actions="[
            {
              label: '编辑',
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['garment:product:update'],
              disabled: editingRowId !== null || row.status === 1,
              onClick: handleEdit.bind(null, row),
            },
            {
              label: '删除',
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['garment:product:delete'],
              disabled: editingRowId !== null || row.status === 1,
              popConfirm: {
                title: `确认删除「${row.name || '此行'}」吗？`,
                confirm: handleRemoveRow.bind(null, row),
              },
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

.row-action-btn.disabled {
  color: #d9d9d9;
  cursor: not-allowed;
}
</style>
