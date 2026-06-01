import type { TradeBankAccount, TradeContact } from '../types';

import { requestClient } from '#/api/request';
import type { PageParam, PageResult } from '@vben/request';

export namespace TradeServiceProviderApi {
  export interface ServiceProvider {
    id?: number;
    code: string;
    name: string;
    serviceType?: number;
    contactPerson?: string;
    phone?: string;
    email?: string;
    address?: string;
    status?: number;
    remark?: string;
    taxNo?: string;
    createTime?: string;
    contacts?: TradeContact[];
    bankAccounts?: TradeBankAccount[];
  }
}

export function getServiceProviderPage(params: PageParam) {
  return requestClient.get<PageResult<TradeServiceProviderApi.ServiceProvider>>(
    '/cmge/trade/service-provider/page',
    { params },
  );
}

export function getServiceProvider(id: number) {
  return requestClient.get<TradeServiceProviderApi.ServiceProvider>(
    '/cmge/trade/service-provider/get',
    { params: { id } },
  );
}

export function createServiceProvider(data: TradeServiceProviderApi.ServiceProvider) {
  return requestClient.post('/cmge/trade/service-provider/create', data);
}

export function updateServiceProvider(data: TradeServiceProviderApi.ServiceProvider) {
  return requestClient.put('/cmge/trade/service-provider/update', data);
}

/** 导出服务商 Excel */
export function exportServiceProvider(params: any) {
  return requestClient.download('/cmge/trade/service-provider/export-excel', { params });
}

export function deleteServiceProvider(id: number) {
  return requestClient.delete('/cmge/trade/service-provider/delete', { params: { id } });
}

export function getServiceProviderSimpleList() {
  return requestClient.get<TradeServiceProviderApi.ServiceProvider[]>(
    '/cmge/trade/service-provider/simple-list',
  );
}
