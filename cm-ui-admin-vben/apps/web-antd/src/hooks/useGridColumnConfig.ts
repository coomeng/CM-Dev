import type { VxeGridInstance } from 'vxe-table';

import { onMounted, onUnmounted, ref, watch } from 'vue';

import { message } from 'ant-design-vue';
import { useDebounceFn } from '@vueuse/core';

import { getGridColumnConfig, saveGridColumnConfig } from '#/api/system/grid';

export interface ColumnConfig {
  field: string;
  visible?: boolean;
  width?: number;
  fixed?: 'left' | 'right' | null;
  sort?: number;
}

export interface GridColumnConfigOptions {
  autoSave?: boolean; // 是否自动保存列变化，默认 false
  debounceMs?: number; // 防抖延迟，默认 1000ms
  /** 字段映射：{ 旧字段名: 新字段名 }，用于列重命名后保持配置兼容 */
  fieldMapping?: Record<string, string>;
}

// 用于接收 gridApi 的类型（兼容 useVbenVxeGrid 返回的 api）
export interface GridApiLike {
  grid?: VxeGridInstance | null;
}

/**
 * 全局列配置 Hook
 *
 * 使用方式一（简化版，推荐）：
 * ```ts
 * const [Grid, gridApi] = useVbenVxeGrid({...});
 * useGridColumnConfig('page/key', { gridApi });
 * ```
 *
 * 使用方式二（手动控制）：
 * ```ts
 * const { initGridColumnConfig, unbindGridEvents, handleColumnChange } = useGridColumnConfig('page/key');
 * // 在 gridEvents.mounted 中调用 initGridColumnConfig(gridApi.grid)
 * // 在 onUnmounted 中调用 unbindGridEvents()
 * ```
 */
export function useGridColumnConfig(
  pageKey: string,
  options: GridColumnConfigOptions & { gridApi?: GridApiLike } = {}
) {
  const { autoSave = false, debounceMs = 1000, gridApi, fieldMapping = {} } = options;

  const columnConfig = ref<ColumnConfig[]>([]);
  const configLoaded = ref(false);
  const gridInstance = ref<VxeGridInstance | null>(null);

  /**
   * 从后端加载列配置
   */
  async function loadColumnConfig() {
    try {
      const configStr = await getGridColumnConfig(pageKey);
      if (configStr) {
        columnConfig.value = JSON.parse(configStr);
      }
      configLoaded.value = true;
    } catch (e) {
      console.warn('加载列配置失败:', e);
      configLoaded.value = true;
    }
  }

  /**
   * 保存列配置到后端
   */
  async function saveColumnConfigToServer(config: ColumnConfig[]) {
    try {
      await saveGridColumnConfig(pageKey, JSON.stringify(config));
      columnConfig.value = config;
      message.success('列配置已保存');
    } catch (e: any) {
      message.error(e.message || '保存列配置失败');
    }
  }

  /**
   * 从 VxeGrid 实例获取当前列配置
   */
  function getColumnConfigFromGrid(grid: VxeGridInstance): ColumnConfig[] {
    const columns = grid.getTableColumn().fullColumn;
    return columns
      .filter((col: any) => col.field)
      .map((col: any, index: number) => ({
        field: col.field,
        visible: col.visible !== false,
        width: col.renderWidth || col.width,
        fixed: col.fixed || null,
        sort: index,
      }));
  }

  /**
   * 将列配置应用到 VxeGrid
   * 支持字段映射：当列名重命名时，通过 fieldMapping 保持配置兼容
   */
  function applyColumnConfigToGrid(grid: VxeGridInstance, config: ColumnConfig[]) {
    if (!config || config.length === 0) return;

    // 构建配置映射，同时处理字段重命名
    const configMap = new Map(config.map((c) => [c.field, c]));

    // 添加字段映射：旧字段名 -> 新字段名
    // 例如：{ shortName: 'nameEn' } 表示 shortName 的配置应用到 nameEn
    const reverseMapping = Object.entries(fieldMapping).reduce((acc, [oldField, newField]) => {
      acc[newField] = oldField;
      return acc;
    }, {} as Record<string, string>);

    const columns = grid.getTableColumn().fullColumn;

    // 为每列添加排序信息
    const columnsWithSort = columns.map((col: any) => {
      if (!col.field) return { col, sort: 9999 }; // 无 field 的列放最后

      let conf = configMap.get(col.field);
      if (!conf && reverseMapping[col.field]) {
        conf = configMap.get(reverseMapping[col.field]!);
      }

      if (conf) {
        if (conf.visible !== undefined) {
          col.visible = conf.visible;
        }
        if (conf.width !== undefined) {
          col.width = conf.width;
          col.renderWidth = conf.width;
        }
        if (conf.fixed !== undefined) {
          col.fixed = conf.fixed;
        }
        return { col, sort: conf.sort ?? 9999 };
      }
      return { col, sort: 9999 };
    });

    // 按 sort 排序后重新设置列顺序
    columnsWithSort.sort((a: any, b: any) => a.sort - b.sort);
    const sortedColumns = columnsWithSort.map((item: any) => item.col);

    // 使用 VxeGrid 的 reloadColumn 方法重新加载列（包含顺序）
    grid.reloadColumn(sortedColumns);
  }

  /**
   * 手动保存列配置
   */
  function handleColumnChange(grid?: VxeGridInstance) {
    const targetGrid = grid || gridInstance.value;
    if (!targetGrid) return;
    const config = getColumnConfigFromGrid(targetGrid);
    saveColumnConfigToServer(config);
  }

  /**
   * 防抖保存函数（用于自动保存）
   */
  const debouncedSave = useDebounceFn(() => {
    if (gridInstance.value) {
      const config = getColumnConfigFromGrid(gridInstance.value);
      saveColumnConfigToServer(config);
    }
  }, debounceMs);

  /**
   * 初始化列配置（在 grid 渲染完成后调用）
   */
  async function initGridColumnConfig(grid: VxeGridInstance) {
    gridInstance.value = grid;

    // 加载配置
    await loadColumnConfig();

    // 应用配置
    if (columnConfig.value.length > 0) {
      applyColumnConfigToGrid(grid, columnConfig.value);
    }

    // 如果启用自动保存，绑定事件
    if (autoSave) {
      bindGridEvents(grid);
    }
  }

  /**
   * 绑定 VxeGrid 事件以监听列变化
   */
  function bindGridEvents(grid: VxeGridInstance) {
    // 使用 VxeGrid 的 on 方法监听事件
    const $grid = grid as any;

    // 监听列宽变化
    if ($grid.on) {
      $grid.on('resizable-change', debouncedSave);
    }

    // 监听"列设置"弹窗确认事件（custom事件）
    if ($grid.on) {
      $grid.on('custom', debouncedSave);
    }
  }

  /**
   * 解绑事件（组件卸载时调用）
   */
  function unbindGridEvents() {
    const $grid = gridInstance.value as any;
    if ($grid?.off) {
      $grid.off('resizable-change', debouncedSave);
      $grid.off('custom', debouncedSave);
    }
  }

  // 如果传入了 gridApi，自动初始化
  if (gridApi) {
    let initialized = false;

    // 监听 gridApi.grid 变化，当 grid 实例可用时自动初始化
    const checkAndInit = () => {
      if (!initialized && gridApi.grid) {
        initialized = true;
        initGridColumnConfig(gridApi.grid);
      }
    };

    onMounted(() => {
      // 延迟检查，确保 grid 已挂载
      setTimeout(checkAndInit, 100);
      // 使用 watch 监听 grid 变化
      watch(
        () => gridApi.grid,
        (grid) => {
          if (grid && !initialized) {
            initialized = true;
            initGridColumnConfig(grid);
          }
        },
        { immediate: true }
      );
    });

    onUnmounted(() => {
      unbindGridEvents();
    });
  }

  return {
    columnConfig,
    configLoaded,
    loadColumnConfig,
    saveColumnConfigToServer,
    getColumnConfigFromGrid,
    applyColumnConfigToGrid,
    handleColumnChange,
    initGridColumnConfig,
    unbindGridEvents,
  };
}
