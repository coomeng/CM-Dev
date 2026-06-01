import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace GarmentCategoryApi {
  export interface Category {
    id?: number;
    code: string;
    name: string;
    shortName?: string;
    nameEn?: string;
    attributeConfig?: string;
    defaultUnit?: string;
    categoryGroup?: string;
    sort?: number;
    status?: number;
    remark?: string;
    createTime?: string;
  }
}

// 获取商品大类分页
export function getCategoryPage(params: PageParam) {
  return requestClient.get<PageResult<GarmentCategoryApi.Category>>(
    '/cmge/category/page',
    { params },
  );
}

// 获取商品大类详情
export function getCategory(id: number) {
  return requestClient.get<GarmentCategoryApi.Category>(
    `/cmge/category/get?id=${id}`,
  );
}

// 新增商品大类
export function createCategory(data: GarmentCategoryApi.Category) {
  return requestClient.post('/cmge/category/create', data);
}

// 更新商品大类
export function updateCategory(data: GarmentCategoryApi.Category) {
  return requestClient.put('/cmge/category/update', data);
}

// 删除商品大类
export function deleteCategory(id: number) {
  return requestClient.delete(`/cmge/category/delete?id=${id}`);
}

// 获取商品大类精简列表
export function getSimpleCategoryList() {
  return requestClient.get<GarmentCategoryApi.Category[]>(
    '/cmge/category/simple-list',
  );
}
