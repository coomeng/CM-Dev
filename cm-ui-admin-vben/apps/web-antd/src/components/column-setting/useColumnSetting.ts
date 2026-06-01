import { ref, computed } from 'vue';
import type { Ref } from 'vue';
import type { ColumnSettingItem } from './types';

const STORAGE_PREFIX = 'column_setting:';

/**
 * 列设置 Hook
 * @param pageKey 页面标识
 */
export function useColumnSetting(pageKey: string) {
  // 所有列配置
  const allColumns: Ref<ColumnSettingItem[]> = ref([]);

  // 可见列（过滤掉hidden的，按sortIndex排序）
  const visibleColumns = computed(() =>
    allColumns.value
      .filter((col) => col.visible)
      .sort((a, b) => (a.sortIndex || 0) - (b.sortIndex || 0)),
  );

  /**
   * 从 localStorage 加载列设置
   */
  function loadColumnSetting() {
    const storageKey = STORAGE_PREFIX + pageKey;
    const savedStr = localStorage.getItem(storageKey);

    if (savedStr) {
      try {
        const saved = JSON.parse(savedStr);
        // 合并保存的配置（保留新增列，更新已有列）
        allColumns.value = allColumns.value.map((col) => {
          const savedCol = saved.columns?.find(
            (s: ColumnSettingItem) => s.field === col.field,
          );
          return savedCol ? { ...col, ...savedCol } : col;
        });
      } catch (e) {
        console.warn('Failed to load column setting:', e);
      }
    }
  }

  /**
   * 保存列设置到 localStorage
   */
  function saveColumnSetting(columns: ColumnSettingItem[]) {
    const storageKey = STORAGE_PREFIX + pageKey;
    const storage = {
      pageKey,
      columns: columns.map((col, index) => ({
        field: col.field,
        width: col.width,
        visible: col.visible,
        align: col.align,
        fixed: col.fixed,
        sortIndex: index,
      })),
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(storageKey, JSON.stringify(storage));

    // 更新当前列
    allColumns.value = columns;
  }

  /**
   * 重置为默认配置
   */
  function resetColumnSetting(defaultColumns: ColumnSettingItem[]) {
    const storageKey = STORAGE_PREFIX + pageKey;
    localStorage.removeItem(storageKey);
    allColumns.value = JSON.parse(JSON.stringify(defaultColumns));
  }

  /**
   * 初始化列配置
   */
  function initColumns(columns: ColumnSettingItem[]) {
    allColumns.value = columns.map((col, index) => ({
      ...col,
      visible: col.visible ?? true,
      align: col.align || 'left',
      fixed: col.fixed || false,
      sortIndex: col.sortIndex ?? index,
    }));
    loadColumnSetting();
  }

  return {
    allColumns,
    visibleColumns,
    initColumns,
    loadColumnSetting,
    saveColumnSetting,
    resetColumnSetting,
  };
}
