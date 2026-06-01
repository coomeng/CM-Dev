/**
 * 列设置项
 */
export interface ColumnSettingItem {
  /** 字段名（唯一标识） */
  field: string;
  /** 列标题 */
  title: string;
  /** 列宽 */
  width: number;
  /** 是否显示 */
  visible: boolean;
  /** 对齐方式 */
  align: 'left' | 'center' | 'right';
  /** 冻结位置 */
  fixed: 'left' | 'right' | false;
  /** 排序索引 */
  sortIndex?: number;
}

/**
 * 列设置存储结构
 */
export interface ColumnSettingStorage {
  /** 页面标识 */
  pageKey: string;
  /** 用户ID（可选） */
  userId?: number;
  /** 列配置 */
  columns: ColumnSettingItem[];
  /** 更新时间 */
  updatedAt: string;
}
