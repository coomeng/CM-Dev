import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace GarmentAttributeApi {
  export interface Attribute {
    id?: number;
    code: string;
    name: string;
    nameEn?: string;
    dataType: number;
    options?: string;
    unit?: string;
    isSystem?: number;
    sort?: number;
    status?: number;
    remark?: string;
    createTime?: string;
  }
}

// 获取属性分页
export function getAttributePage(params: PageParam) {
  return requestClient.get<PageResult<GarmentAttributeApi.Attribute>>(
    '/cmge/attribute/page',
    { params },
  );
}

// 获取属性详情
export function getAttribute(id: number) {
  return requestClient.get<GarmentAttributeApi.Attribute>(
    `/cmge/attribute/get?id=${id}`,
  );
}

// 新增属性
export function createAttribute(data: GarmentAttributeApi.Attribute) {
  return requestClient.post('/cmge/attribute/create', data);
}

// 更新属性
export function updateAttribute(data: GarmentAttributeApi.Attribute) {
  return requestClient.put('/cmge/attribute/update', data);
}

// 删除属性
export function deleteAttribute(id: number) {
  return requestClient.delete(`/cmge/attribute/delete?id=${id}`);
}

// 获取属性精简列表
export function getSimpleAttributeList() {
  return requestClient.get<GarmentAttributeApi.Attribute[]>(
    '/cmge/attribute/simple-list',
  );
}
