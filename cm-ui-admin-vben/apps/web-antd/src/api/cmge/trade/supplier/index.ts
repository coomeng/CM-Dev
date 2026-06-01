import type { TradeBankAccount, TradeContact } from '../types';

import { requestClient } from '#/api/request';
import type { PageParam, PageResult } from '@vben/request';

export namespace TradeSupplierApi {
  export interface Supplier {
    id?: number;
    code: string;
    name: string;
    type?: number;
    contactPerson?: string;
    phone?: string;
    email?: string;
    address?: string;
    paymentCycle?: number;
    qualityLevel?: string;
    status?: number;
    remark?: string;
    taxNo?: string;
    createTime?: string;
    contacts?: TradeContact[];
    bankAccounts?: TradeBankAccount[];
  }
}

/** 获取供应商分页 */
export function getSupplierPage(params: PageParam) {
  return requestClient.get<PageResult<TradeSupplierApi.Supplier>>(
    '/cmge/trade/supplier/page',
    { params },
  );
}

/** 获取供应商详情 */
export function getSupplier(id: number) {
  return requestClient.get<TradeSupplierApi.Supplier>(
    '/cmge/trade/supplier/get',
    { params: { id } },
  );
}

/** 创建供应商 */
export function createSupplier(data: TradeSupplierApi.Supplier) {
  return requestClient.post('/cmge/trade/supplier/create', data);
}

/** 更新供应商 */
export function updateSupplier(data: TradeSupplierApi.Supplier) {
  return requestClient.put('/cmge/trade/supplier/update', data);
}

/** 导出供应商 Excel */
export function exportTradeSupplier(params: any) {
  return requestClient.download('/cmge/trade/supplier/export-excel', { params });
}

/** 删除供应商 */
export function deleteSupplier(id: number) {
  return requestClient.delete('/cmge/trade/supplier/delete', { params: { id } });
}

/** 获取供应商精简列表 */
export function getSupplierSimpleList() {
  return requestClient.get<TradeSupplierApi.Supplier[]>(
    '/cmge/trade/supplier/simple-list',
  );
}

/** 按类型获取供应商列表 */
export function getSupplierListByType(type: number) {
  return requestClient.get<TradeSupplierApi.Supplier[]>(
    '/cmge/trade/supplier/list-by-type',
    { params: { type } },
  );
}
