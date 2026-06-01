<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { GarmentWarehouseApi } from '#/api/cmge/garment/warehouse';

import { nextTick, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Checkbox, message, Modal, Select, Space, Tag } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  createWarehouse,
  deleteWarehouse,
  getWarehouseList,
  updateWarehouse,
} from '#/api/cmge/garment/warehouse';
import { useGridColumnConfig } from '#/hooks/useGridColumnConfig';
import { useUnsavedChangesWarning } from '#/hooks/useUnsavedChangesWarning';
import { createPinyinFilterOption } from '#/utils/pinyinSearch';

// 可选类型选项
const selectableTypeOptions = [
  { label: '入库码单可选', value: 'stock_in' },
  { label: '采购入库可选', value: 'purchase_in' },
  { label: '销售出库可选', value: 'sale_out' },
  { label: '调拨单可选', value: 'transfer' },
  { label: '盘点单可选', value: 'inventory' },
];

const selectableTypeMap: Record<string, string> = {
  stock_in: '入库码单',
  purchase_in: '采购入库',
  sale_out: '销售出库',
  transfer: '调拨单',
  inventory: '盘点单',
};

// 编辑状态
const editingRowId = ref<number | string | null>(null);
const isNewRow = ref(false);
const currentEditingRow = ref<any>(null);

// 节点类型选择弹窗
const nodeTypeModalVisible = ref(false);
const pendingTargetRow = ref<any>(null);

/** 切换展开/收缩 */
const isExpanded = ref(true);
function handleExpand() {
  isExpanded.value = !isExpanded.value;
  gridApi.grid?.setAllTreeExpand(isExpanded.value);
}

/** 刷新表格 */
async function handleRefresh() {
  editingRowId.value = null;
  isNewRow.value = false;
  currentEditingRow.value = null;
  await gridApi.query();
  await nextTick();
  gridApi.grid?.setAllTreeExpand(isExpanded.value);
}

/** 在最底部新增行（顶级） */
async function handleAppendRow() {
  const $grid = gridApi.grid;
  if (!$grid) return;

  const newRow = {
    id: `new_${Date.now()}`,
    code: '',
    name: '',
    nameEn: '',
    parentId: 0,
    disabled: 0,
    selectableTypes: '[]',
    purchaseDefault: 0,
    thirdPartySupplier: '',
    remark: '',
    sort: 0,
    _isNew: true,
  };

  // 在最底部插入
  const { row } = await $grid.insertAt(newRow, -1);
  editingRowId.value = row.id;
  isNewRow.value = true;
  currentEditingRow.value = row;
  await nextTick();
  await $grid.setEditRow(row);
}

/** 点击单元格➕按钮，弹出选择框 */
function handleCellAddClick(targetRow: any) {
  pendingTargetRow.value = targetRow;
  nodeTypeModalVisible.value = true;
}

/** 选择新增同级 */
async function handleAddSibling() {
  nodeTypeModalVisible.value = false;
  const targetRow = pendingTargetRow.value;
  if (!targetRow) return;

  const $grid = gridApi.grid;
  if (!$grid) return;

  const newRow = {
    id: `new_${Date.now()}`,
    code: '',
    name: '',
    nameEn: '',
    parentId: targetRow.parentId || 0, // 继承父级ID，即同级
    disabled: 0,
    selectableTypes: '[]',
    purchaseDefault: 0,
    thirdPartySupplier: '',
    remark: '',
    sort: 0,
    _isNew: true,
  };

  // 找到下一行位置插入
  const allRows = $grid.getData();
  const currentIndex = allRows.findIndex((r: any) => r.id === targetRow.id);
  const nextRow = currentIndex >= 0 && currentIndex < allRows.length - 1
    ? allRows[currentIndex + 1]
    : null;

  const { row } = await $grid.insertAt(newRow, nextRow || -1);
  editingRowId.value = row.id;
  isNewRow.value = true;
  currentEditingRow.value = row;
  await nextTick();
  await $grid.setEditRow(row);
}

/** 选择新增下级 */
async function handleAddChildFromModal() {
  nodeTypeModalVisible.value = false;
  const targetRow = pendingTargetRow.value;
  if (!targetRow) return;
  await handleAddChild(targetRow);
}

/** 新增下级仓库 */
async function handleAddChild(parentRow: any) {
  const $grid = gridApi.grid;
  if (!$grid) return;

  const parentId = typeof parentRow.id === 'string' && parentRow.id.startsWith('new_') ? 0 : parentRow.id;

  const newRow = {
    id: `new_${Date.now()}`,
    code: '',
    name: '',
    nameEn: '',
    parentId, // 设置父级ID
    disabled: 0,
    selectableTypes: '[]',
    purchaseDefault: 0,
    thirdPartySupplier: '',
    remark: '',
    sort: 0,
    _isNew: true,
  };

  // 先展开父节点
  await $grid.setTreeExpand(parentRow, true);
  await nextTick();

  // 使用 insert 插入新行（会根据 parentId 自动归到树形结构）
  const { row } = await $grid.insert(newRow);

  // 再次确保父节点展开
  await $grid.setTreeExpand(parentRow, true);
  await nextTick();

  // 设置编辑状态
  editingRowId.value = row.id;
  isNewRow.value = true;
  currentEditingRow.value = row;

  // 延迟设置编辑，确保 DOM 完全更新
  setTimeout(async () => {
    await $grid.setEditRow(row);
  }, 100);
}

/** 编辑仓库 */
function handleEdit(row: any) {
  editingRowId.value = row.id;
  isNewRow.value = false;
  currentEditingRow.value = row;
  gridApi.grid?.setEditRow(row);
}

/** 保存 */
async function handleSave(row: any) {
  const $grid = gridApi.grid;
  if (!$grid) return;

  if (!row.code || !row.name) {
    message.warning('仓库编号和名称不能为空');
    return;
  }

  try {
    const data = {
      id: row._isNew ? undefined : (typeof row.id === 'string' && row.id.startsWith('new_') ? undefined : row.id),
      code: row.code,
      name: row.name,
      nameEn: row.nameEn,
      parentId: row.parentId || 0,
      disabled: row.disabled || 0,
      selectableTypes: row.selectableTypes,
      purchaseDefault: row.purchaseDefault || 0,
      thirdPartySupplier: row.thirdPartySupplier,
      remark: row.remark,
      sort: row.sort || 0,
    };

    if (row._isNew) {
      await createWarehouse(data);
      message.success('创建成功');
    } else {
      await updateWarehouse(data);
      message.success('更新成功');
    }

    await handleRefresh();
  } catch (error: any) {
    message.error(error.message || '保存失败');
  }
}

/** 取消编辑 */
async function handleCancel() {
  const $grid = gridApi.grid;
  if (!$grid) return;

  if (isNewRow.value && editingRowId.value) {
    await $grid.remove(editingRowId.value);
  } else if (editingRowId.value) {
    await $grid.revertData(editingRowId.value);
  }

  editingRowId.value = null;
  isNewRow.value = false;
  currentEditingRow.value = null;
  await $grid.clearEdit();
}

/** 删除行 */
async function handleRemoveRow(row: any) {
  if (row._isNew) {
    await gridApi.grid?.remove(row);
    if (editingRowId.value === row.id) {
      editingRowId.value = null;
      isNewRow.value = false;
      currentEditingRow.value = null;
    }
    return;
  }
  try {
    await deleteWarehouse(row.id);
    message.success(`删除 ${row.name} 成功`);
    await handleRefresh();
  } catch (error: any) {
    message.error(error.message || '删除失败');
  }
}

/** 删除选中的行 */
async function handleRemoveSelectedRows() {
  const $grid = gridApi.grid;
  if (!$grid) return;

  const selected = $grid.getCheckboxRecords();
  if (selected.length === 0) {
    message.warning('请先选择要删除的行');
    return;
  }

  for (const row of selected) {
    if (row._isNew) {
      await $grid.remove(row);
    } else {
      await deleteWarehouse(row.id);
    }
  }
  message.success(`删除 ${selected.length} 条记录成功`);
  await handleRefresh();
}

/** 解析可选类型 */
function parseSelectableTypes(types: string): string[] {
  if (!types) return [];
  try {
    return JSON.parse(types);
  } catch {
    return [];
  }
}

/** 更新可选类型 */
function updateSelectableTypes(row: any, values: string[]) {
  row.selectableTypes = JSON.stringify(values);
}

/** 判断是否正在编辑 */
function isEditing(row: any): boolean {
  return editingRowId.value === row.id;
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: [
      { type: 'checkbox', width: 30 },
      // ➕ 新增行按钮列
      {
        field: '_rowAdd',
        title: '',
        width: 30,
        align: 'center',
        showOverflow: false,
        slots: { header: 'row_add_header', default: 'row_add_cell' },
      },
      // ➖ 删除行按钮列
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
        title: '仓库编号',
        width: 140,
        treeNode: true,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'name',
        title: '仓库名称',
        minWidth: 150,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'nameEn',
        title: '英文名',
        width: 120,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'disabled',
        title: '禁用',
        width: 70,
        align: 'center',
        slots: { default: 'disabled', edit: 'disabled_edit' },
        editRender: {},
      },
      {
        field: 'selectableTypes',
        title: '可选类型',
        minWidth: 200,
        slots: { default: 'selectableTypes', edit: 'selectableTypes_edit' },
        editRender: {},
      },
      {
        field: 'purchaseDefault',
        title: '采购默认本地仓',
        width: 130,
        align: 'center',
        slots: { default: 'purchaseDefault', edit: 'purchaseDefault_edit' },
        editRender: {},
      },
      {
        field: 'thirdPartySupplier',
        title: '第三方供应商',
        width: 140,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'remark',
        title: '备注',
        minWidth: 150,
        editRender: { name: 'VxeInput', immediate: true, attrs: { placeholder: '请输入' } },
      },
      {
        field: 'actions',
        title: '操作',
        width: 180,
        fixed: 'right',
        slots: { default: 'actions' },
      },
    ],
    height: 'auto',
    keepSource: true,
    pagerConfig: {
      enabled: false,
    },
    proxyConfig: {
      ajax: {
        query: async () => {
          return await getWarehouseList();
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      custom: true,
    },
    treeConfig: {
      parentField: 'parentId',
      rowField: 'id',
      transform: true,
      reserve: true,
    },
    editConfig: {
      trigger: 'manual',
      mode: 'row',
      showStatus: true,
      autoClear: false,
      showIcon: false,
    },
    checkboxConfig: {
      range: true,
    },
  } as VxeTableGridOptions<GarmentWarehouseApi.Warehouse>,
});

// 全局列配置
const PAGE_KEY = 'erp/garment/warehouse';
const { handleColumnChange } = useGridColumnConfig(PAGE_KEY, { gridApi });

// 未保存修改警告 + Ctrl+S 快捷键保存
const { setHasUnsavedChanges } = useUnsavedChangesWarning({
  onSave: () => {
    if (currentEditingRow.value) {
      handleSave(currentEditingRow.value);
    }
  },
});

// 监听编辑状态变化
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
    <Grid table-title="仓库管理">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: isExpanded ? '收缩' : '展开',
              type: 'primary',
              onClick: handleExpand,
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
        <span class="row-action-btn add" @click="handleAppendRow">+</span>
      </template>
      <!-- ➕ 列单元格：弹出选择框（同级/下级） -->
      <template #row_add_cell="{ row }">
        <span class="row-action-btn add" @click="handleCellAddClick(row)">+</span>
      </template>
      <!-- ➖ 列表头：删除选中的行 -->
      <template #row_remove_header>
        <span class="row-action-btn remove" @click="handleRemoveSelectedRows">-</span>
      </template>
      <!-- ➖ 列单元格：删除当前行 -->
      <template #row_remove_cell="{ row }">
        <span class="row-action-btn remove" @click="handleRemoveRow(row)">-</span>
      </template>

      <template #disabled="{ row }">
        <Checkbox :checked="row.disabled === 1" disabled />
      </template>
      <template #disabled_edit="{ row }">
        <Checkbox
          :checked="row.disabled === 1"
          @change="(e: any) => (row.disabled = e.target.checked ? 1 : 0)"
        />
      </template>

      <template #purchaseDefault="{ row }">
        <Checkbox :checked="row.purchaseDefault === 1" disabled />
      </template>
      <template #purchaseDefault_edit="{ row }">
        <Checkbox
          :checked="row.purchaseDefault === 1"
          @change="(e: any) => (row.purchaseDefault = e.target.checked ? 1 : 0)"
        />
      </template>

      <template #selectableTypes="{ row }">
        <template v-for="type in parseSelectableTypes(row.selectableTypes)" :key="type">
          <Tag color="blue" style="margin: 2px">
            {{ selectableTypeMap[type] || type }}
          </Tag>
        </template>
      </template>
      <template #selectableTypes_edit="{ row }">
        <Select
          :value="parseSelectableTypes(row.selectableTypes)"
          :options="selectableTypeOptions"
          mode="multiple"
          placeholder="请选择"
          style="width: 100%"
          show-search
          :filter-option="createPinyinFilterOption()"
          @change="(v: string[]) => updateSelectableTypes(row, v)"
        />
      </template>

      <template #actions="{ row }">
        <TableAction
          v-if="isEditing(row)"
          :actions="[
            {
              label: '保存',
              type: 'link',
              icon: 'lucide:check',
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
        <TableAction
          v-else
          :actions="[
            {
              label: '编辑',
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['garment:warehouse:update'],
              disabled: editingRowId !== null,
              onClick: handleEdit.bind(null, row),
            },
            {
              label: '删除',
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['garment:warehouse:delete'],
              disabled: editingRowId !== null,
              popConfirm: {
                title: `确定删除 ${row.name} 吗？`,
                confirm: handleRemoveRow.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 节点类型选择弹窗 -->
    <Modal
      v-model:open="nodeTypeModalVisible"
      title="节点类型"
      :footer="null"
      :width="300"
      centered
    >
      <div class="node-type-modal">
        <p>新增节点为当前节点的？</p>
        <Space :size="12">
          <Button type="primary" ghost @click="handleAddChildFromModal">
            <span class="i-lucide-git-branch-plus" style="margin-right: 4px" />
            下级
          </Button>
          <Button type="primary" @click="handleAddSibling">
            <span class="i-lucide-equal" style="margin-right: 4px" />
            同级
          </Button>
        </Space>
      </div>
    </Modal>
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

.node-type-modal {
  text-align: center;
  padding: 16px 0;
}

.node-type-modal p {
  margin-bottom: 20px;
  font-size: 15px;
}
</style>
