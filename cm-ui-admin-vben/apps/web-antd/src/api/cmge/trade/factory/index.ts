import type { TradeBankAccount, TradeContact } from '../types';

import { requestClient } from '#/api/request';
import type { PageParam, PageResult } from '@vben/request';

export namespace TradeFactoryApi {
  export interface Factory {
    id?: number;
    code: string;
    name: string;
    type?: number;
    dailyCapacity?: number;
    contactPerson?: string;
    phone?: string;
    address?: string;
    qualityLevel?: string;
    paymentCycle?: number;
    status?: number;
    remark?: string;
    taxNo?: string;
    createTime?: string;
    contacts?: TradeContact[];
    bankAccounts?: TradeBankAccount[];
  }
}

export function getFactoryPage(params: PageParam) {
  return requestClient.get<PageResult<TradeFactoryApi.Factory>>(
    '/cmge/trade/factory/page',
    { params },
  );
}

export function getFactory(id: number) {
  return requestClient.get<TradeFactoryApi.Factory>(
    '/cmge/trade/factory/get',
    { params: { id } },
  );
}

export function createFactory(data: TradeFactoryApi.Factory) {
  return requestClient.post('/cmge/trade/factory/create', data);
}

export function updateFactory(data: TradeFactoryApi.Factory) {
  return requestClient.put('/cmge/trade/factory/update', data);
}

/** 导出加工厂 Excel */
export function exportFactory(params: any) {
  return requestClient.download('/cmge/trade/factory/export-excel', { params });
}

export function deleteFactory(id: number) {
  return requestClient.delete('/cmge/trade/factory/delete', { params: { id } });
}

export function getFactorySimpleList() {
  return requestClient.get<TradeFactoryApi.Factory[]>(
    '/cmge/trade/factory/simple-list',
  );
}
