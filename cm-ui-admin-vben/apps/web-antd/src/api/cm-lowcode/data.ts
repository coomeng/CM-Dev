/**
 * CooMeng Low-Code Platform - 业务数据 API
 * 使用Java低代码引擎的通用CRUD接口
 */

import { requestClient } from '#/api/request'

export interface MasterDetailData {
  id?: string
  configCode: string
  master: Record<string, any>
  details: Record<string, any[]>
}

export interface SaveResult {
  id: string
  billNo?: string
}

/** 保存主从表数据 - Java低代码引擎 */
export function saveMasterDetailData(data: MasterDetailData) {
  const { configCode, ...saveData } = data
  const url = `/lowcode-engine/${configCode}/master-detail/save`
  console.log('[DEBUG-API] saveMasterDetailData URL:', url, 'data:', saveData)
  return requestClient.post<SaveResult>(url, saveData)
}

/** 获取主从表数据 - Java低代码引擎 */
export function getMasterDetailData(configCode: string, id: string) {
  return requestClient.get<{ master: Record<string, any>, details: Record<string, any[]> }>(
    `/lowcode-engine/${configCode}/master-detail/get`,
    { params: { id } }
  )
}

/** 删除主从表数据 - Java低代码引擎 */
export function deleteMasterDetailData(configCode: string, id: string) {
  return requestClient.delete(`/lowcode-engine/${configCode}/master-detail/delete`, {
    params: { id }
  })
}
