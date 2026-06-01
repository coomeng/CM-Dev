import { requestClient } from '#/api/request';

/**
 * 获取表格列配置
 */
export function getGridColumnConfig(pageKey: string) {
  return requestClient.get<string>(`/system/grid-column-config/get?pageKey=${encodeURIComponent(pageKey)}`);
}

/**
 * 保存表格列配置
 */
export function saveGridColumnConfig(pageKey: string, columnConfig: string) {
  return requestClient.put<boolean>(
    `/system/grid-column-config/save?pageKey=${encodeURIComponent(pageKey)}`,
    columnConfig,
    {
      headers: {
        'Content-Type': 'application/json',
      },
    },
  );
}
