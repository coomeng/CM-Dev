import type { TradeBankAccount, TradeContact } from '../types';

import { requestClient } from '#/api/request';
import type { PageParam, PageResult } from '@vben/request';

export namespace TradeCustomerApi {
  export interface Customer {
    id?: number;
    code: string;
    name: string;
    nameEn?: string;
    country?: string;
    region?: string;
    currency?: string;
    paymentTerms?: string;
    creditLimit?: number;
    contactPerson?: string;
    email?: string;
    phone?: string;
    address?: string;
    status?: number;
    remark?: string;
    consignee?: string;
    level?: number;
    creditInsurance?: number;
    createTime?: string;
    contacts?: TradeContact[];
    bankAccounts?: TradeBankAccount[];
  }
}

/** 获取客户分页 */
export function getCustomerPage(params: PageParam) {
  return requestClient.get<PageResult<TradeCustomerApi.Customer>>(
    '/cmge/trade/customer/page',
    { params },
  );
}

/** 获取客户详情 */
export function getCustomer(id: number) {
  return requestClient.get<TradeCustomerApi.Customer>(
    '/cmge/trade/customer/get',
    { params: { id } },
  );
}

/** 创建客户 */
export function createCustomer(data: TradeCustomerApi.Customer) {
  return requestClient.post('/cmge/trade/customer/create', data);
}

/** 更新客户 */
export function updateCustomer(data: TradeCustomerApi.Customer) {
  return requestClient.put('/cmge/trade/customer/update', data);
}

/** 导出客户 Excel */
export function exportCustomer(params: any) {
  return requestClient.download('/cmge/trade/customer/export-excel', { params });
}

/** 删除客户 */
export function deleteCustomer(id: number) {
  return requestClient.delete('/cmge/trade/customer/delete', { params: { id } });
}

/** 获取客户精简列表 */
export function getCustomerSimpleList() {
  return requestClient.get<TradeCustomerApi.Customer[]>(
    '/cmge/trade/customer/simple-list',
  );
}
