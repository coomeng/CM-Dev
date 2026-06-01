import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace GarmentProductApi {
  export interface ProductItem {
    id?: number;
    code: string;
    categoryId: number;
    categoryCode?: string;
    name: string;
    shortCode?: string;
    attributeValues?: string;
    spec?: string;
    attrCode?: string;
    color?: string;
    part?: string;
    size?: string;
    brand?: string;
    material?: string;
    finishing?: string;
    productClass?: string;
    unit?: string;
    barcode?: string;
    imageUrl?: string;
    defaultSupplierId?: number;
    purchasePrice?: number;
    stockQty?: number;
    safetyStock?: number;
    sort?: number;
    status?: number;
    remark?: string;
    createTime?: string;
  }
}

// 获取商品明细分页
export function getProductItemPage(params: PageParam) {
  return requestClient.get<PageResult<GarmentProductApi.ProductItem>>(
    '/cmge/product-item/page',
    { params },
  );
}

// 获取商品明细详情
export function getProductItem(id: number) {
  return requestClient.get<GarmentProductApi.ProductItem>(
    `/cmge/product-item/get?id=${id}`,
  );
}

// 新增商品明细
export function createProductItem(data: GarmentProductApi.ProductItem) {
  return requestClient.post('/cmge/product-item/create', data);
}

// 更新商品明细
export function updateProductItem(data: GarmentProductApi.ProductItem) {
  return requestClient.put('/cmge/product-item/update', data);
}

// 删除商品明细
export function deleteProductItem(id: number) {
  return requestClient.delete(`/cmge/product-item/delete?id=${id}`);
}

// 获取指定大类的商品明细列表
export function getProductItemListByCategoryId(categoryId: number) {
  return requestClient.get<GarmentProductApi.ProductItem[]>(
    `/cmge/product-item/list-by-category?categoryId=${categoryId}`,
  );
}

// 批量更新商品明细状态
export function updateProductItemStatus(ids: number[], status: number) {
  return requestClient.put(
    `/cmge/product-item/update-status?ids=${ids.join(',')}&status=${status}`,
  );
}
