import type { VxeGridInstance } from 'vxe-table';

import { h } from 'vue';

import { message, Modal } from 'ant-design-vue';

export interface RowActionsOptions<T = any> {
  /** VxeGrid 实例的 ref */
  gridRef: () => VxeGridInstance | undefined;
  /** 创建新行的默认数据 */
  createRowData?: () => Partial<T>;
  /** 删除行前的确认 */
  confirmBeforeDelete?: boolean;
  /** 删除已保存行的回调（返回 Promise） */
  onDeleteSaved?: (row: T) => Promise<void>;
  /** 行的主键字段，默认 'id' */
  rowKey?: string;
}

/**
 * 通用行操作 composable
 * 提供：复选框列、➕列、➖列 的配置和操作方法
 */
export function useRowActions<T extends Record<string, any> = any>(
  options: RowActionsOptions<T>,
) {
  const {
    gridRef,
    createRowData = () => ({}) as Partial<T>,
    confirmBeforeDelete = true,
    onDeleteSaved,
    rowKey = 'id',
  } = options;

  /**
   * 在指定行下方插入新行
   */
  async function insertAfter(row: T) {
    const $grid = gridRef();
    if (!$grid) return;

    const newRow = createRowData();
    const { row: insertedRow } = await $grid.insertAt(newRow, row);
    // 自动进入编辑状态
    await $grid.setEditRow(insertedRow);
  }

  /**
   * 在表格末尾追加新行
   */
  async function appendRow() {
    const $grid = gridRef();
    if (!$grid) return;

    const newRow = createRowData();
    const { row: insertedRow } = await $grid.insertAt(newRow, -1);
    // 自动进入编辑状态
    await $grid.setEditRow(insertedRow);
  }

  /**
   * 删除单行
   */
  async function removeRow(row: T) {
    const $grid = gridRef();
    if (!$grid) return;

    const doRemove = async () => {
      // 检查是否是已保存的行（有有效的主键ID）
      const id = row[rowKey];
      const isSavedRow = id !== undefined && id !== null && typeof id !== 'string';

      if (isSavedRow && onDeleteSaved) {
        try {
          await onDeleteSaved(row);
          message.success('删除成功');
        } catch (e: any) {
          message.error(e.message || '删除失败');
          return;
        }
      }
      await $grid.remove(row);
    };

    if (confirmBeforeDelete) {
      Modal.confirm({
        title: '确认删除',
        content: '确定要删除该行吗？',
        okText: '确定',
        cancelText: '取消',
        onOk: doRemove,
      });
    } else {
      await doRemove();
    }
  }

  /**
   * 删除选中的多行
   */
  async function removeSelectedRows() {
    const $grid = gridRef();
    if (!$grid) return;

    const selectedRows = $grid.getCheckboxRecords() as T[];
    if (selectedRows.length === 0) {
      message.warning('请先选择要删除的行');
      return;
    }

    const doRemove = async () => {
      // 分离已保存的行和新增的行
      const savedRows = selectedRows.filter((row) => {
        const id = row[rowKey];
        return id !== undefined && id !== null && typeof id !== 'string';
      });
      const _newRows = selectedRows.filter((row) => {
        const id = row[rowKey];
        return id === undefined || id === null || typeof id === 'string';
      });

      // 删除已保存的行
      if (savedRows.length > 0 && onDeleteSaved) {
        try {
          for (const row of savedRows) {
            await onDeleteSaved(row);
          }
          message.success(`成功删除 ${savedRows.length} 条记录`);
        } catch (e: any) {
          message.error(e.message || '删除失败');
          return;
        }
      }

      // 从表格中移除所有选中的行
      await $grid.removeCheckboxRow();
    };

    if (confirmBeforeDelete) {
      Modal.confirm({
        title: '确认删除',
        content: `确定要删除选中的 ${selectedRows.length} 行吗？`,
        okText: '确定',
        cancelText: '取消',
        onOk: doRemove,
      });
    } else {
      await doRemove();
    }
  }

  /**
   * 获取行操作列配置
   * @returns VxeTable 列配置数组
   */
  function getRowActionColumns() {
    return [
      {
        type: 'checkbox',
        width: 40,
      },
      {
        field: '_rowAdd',
        title: '',
        width: 36,
        align: 'center' as const,
        slots: {
          header: 'row_add_header',
          default: 'row_add_cell',
        },
      },
      {
        field: '_rowRemove',
        title: '',
        width: 36,
        align: 'center' as const,
        slots: {
          header: 'row_remove_header',
          default: 'row_remove_cell',
        },
      },
    ];
  }

  /**
   * 渲染 ➕ 按钮（用于模板 slot）
   */
  function renderAddButton(onClick: () => void, isHeader = false) {
    return h(
      'span',
      {
        style: {
          cursor: 'pointer',
          fontSize: '16px',
          color: '#1890ff',
          fontWeight: isHeader ? 'bold' : 'normal',
        },
        onClick,
      },
      '+',
    );
  }

  /**
   * 渲染 ➖ 按钮（用于模板 slot）
   */
  function renderRemoveButton(onClick: () => void, isHeader = false) {
    return h(
      'span',
      {
        style: {
          cursor: 'pointer',
          fontSize: '16px',
          color: '#ff4d4f',
          fontWeight: isHeader ? 'bold' : 'normal',
        },
        onClick,
      },
      '-',
    );
  }

  return {
    insertAfter,
    appendRow,
    removeRow,
    removeSelectedRows,
    getRowActionColumns,
    renderAddButton,
    renderRemoveButton,
  };
}
