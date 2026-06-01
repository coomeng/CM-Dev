import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace SystemDictDataApi {
  /** 字典数据 */
  export type DictData = {
    colorType: string;
    createTime: Date;
    cssClass: string;
    dictType: string;
    id?: number;
    label: string;
    remark: string;
    sort?: number;
    status: number;
    value: string;
    /** 业务编码 */
    code?: string;
    /** 英文标签 */
    labelEn?: string;
    /** 扩展属性 */
    extAttrs?: Record<string, any>;
  };
}

// 查询字典数据（精简)列表
export function getSimpleDictDataList() {
  return requestClient.get<SystemDictDataApi.DictData[]>(
    '/system/dict-data/simple-list',
  );
}

// 查询字典数据列表
export function getDictDataPage(params: PageParam) {
  return requestClient.get<PageResult<SystemDictDataApi.DictData>>(
    '/system/dict-data/page',
    { params },
  );
}

// 查询字典数据详情
export function getDictData(id: number) {
  return requestClient.get<SystemDictDataApi.DictData>(
    `/system/dict-data/get?id=${id}`,
  );
}

// 新增字典数据
export function createDictData(data: SystemDictDataApi.DictData) {
  return requestClient.post('/system/dict-data/create', data);
}

// 修改字典数据
export function updateDictData(data: SystemDictDataApi.DictData) {
  return requestClient.put('/system/dict-data/update', data);
}

// 删除字典数据
export function deleteDictData(id: number) {
  return requestClient.delete(`/system/dict-data/delete?id=${id}`);
}

// 批量删除字典数据
export function deleteDictDataList(ids: number[]) {
  return requestClient.delete(
    `/system/dict-data/delete-list?ids=${ids.join(',')}`,
  );
}

// 导出字典类型数据
export function exportDictData(params: any) {
  return requestClient.download('/system/dict-data/export-excel', { params });
}

// 批量更新字典数据
export function batchUpdateDictData(data: { ids: number[]; updateFields: Partial<SystemDictDataApi.DictData> }) {
  return requestClient.put('/system/dict-data/batch-update', data);
}

// 导入字典数据
export function importDictData(file: File, dictType: string, updateSupport: boolean = false) {
  return requestClient.upload('/system/dict-data/import', {
    file,
    dictType,
    updateSupport,
  });
}

// 下载导入模板
export function downloadImportTemplate(dictType: string) {
  return requestClient.download('/system/dict-data/get-import-template', { params: { dictType } });
}
