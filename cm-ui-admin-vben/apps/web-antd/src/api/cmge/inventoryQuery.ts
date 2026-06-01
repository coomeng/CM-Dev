import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace InventoryQueryApi {
  /** 库存余额响应 */
  export interface BalanceRespVO {
    id: number;
    skuId: number;
    skuCode: string;
    skuName: string;
    warehouseId: number;
    warehouseCode: string;
    warehouseName: string;
    locationId: number;
    batchNo: string;
    qtyOnHand: number;
    qtyLocked: number;
    qtyAvailable: number;
    lastInTime: string;
    lastOutTime: string;
    updateTime: string;
  }

  /** 库存流水响应 */
  export interface LedgerRespVO {
    id: number;
    direction: number;
    movementType: string;
    effectType: string;
    qty: number;
    beforeQty: number;
    afterQty: number;
    skuId: number;
    skuCode: string;
    skuName: string;
    warehouseId: number;
    warehouseCode: string;
    warehouseName: string;
    locationId: number;
    batchNo: string;
    sourceConfigCode: string;
    sourceBillId: number;
    sourceBillNo: string;
    sourceDetailId: number;
    sourceAction: string;
    sourceStatusFrom: number;
    sourceStatusTo: number;
    reverseOfLedgerId: number;
    idempotentKey: string;
    effectCycle: number;
    reversed: boolean;
    activeFlag: boolean;
    remark: string;
    creator: string;
    createTime: string;
  }
}

/** 查询库存余额分页 */
export function getInventoryBalancePage(params: PageParam & Record<string, any>) {
  return requestClient.get<PageResult<InventoryQueryApi.BalanceRespVO>>(
    '/admin-api/inventory/balance/page',
    { params },
  );
}

/** 查询库存流水分页 */
export function getInventoryLedgerPage(params: PageParam & Record<string, any>) {
  return requestClient.get<PageResult<InventoryQueryApi.LedgerRespVO>>(
    '/admin-api/inventory/ledger/page',
    { params },
  );
}
