import { requestClient } from '#/api/request';

export namespace GarmentWarehouseApi {
  export interface Warehouse {
    id?: number;
    code: string;
    name: string;
    nameEn?: string;
    parentId?: number;
    disabled?: number;
    selectableTypes?: string;
    purchaseDefault?: number;
    thirdPartySupplier?: string;
    sort?: number;
    remark?: string;
    createTime?: Date;
    children?: Warehouse[];
  }
}

// 获取仓库树形列表
export function getWarehouseTree() {
  return requestClient.get<GarmentWarehouseApi.Warehouse[]>(
    '/cmge/warehouse/tree',
  );
}

// 获取仓库列表
export function getWarehouseList(params?: { name?: string; code?: string }) {
  return requestClient.get<GarmentWarehouseApi.Warehouse[]>(
    '/cmge/warehouse/list',
    { params },
  );
}

// 获取仓库精简列表
export function getSimpleWarehouseList() {
  return requestClient.get<GarmentWarehouseApi.Warehouse[]>(
    '/cmge/warehouse/simple-list',
  );
}

// 获取仓库详情
export function getWarehouse(id: number) {
  return requestClient.get<GarmentWarehouseApi.Warehouse>(
    `/cmge/warehouse/get?id=${id}`,
  );
}

// 创建仓库
export function createWarehouse(data: GarmentWarehouseApi.Warehouse) {
  return requestClient.post<number>('/cmge/warehouse/create', data);
}

// 更新仓库
export function updateWarehouse(data: GarmentWarehouseApi.Warehouse) {
  return requestClient.put<boolean>('/cmge/warehouse/update', data);
}

// 删除仓库
export function deleteWarehouse(id: number) {
  return requestClient.delete<boolean>(`/cmge/warehouse/delete?id=${id}`);
}
