/**
 * CooMeng Low-Code Platform - Business Datasource API
 */

import { requestClient } from '#/api/request'

const BASE_URL = '/cm-lowcode/business-datasource'

export interface BusinessDatasourceVO {
  id: number
  module: string
  key: string
  name: string
  groupName?: string
  apiUrl: string
  labelField: string
  valueField: string
  status: number
  sort: number
  remark?: string
  createTime?: string
  updateTime?: string
}

export interface BusinessDatasourceSaveParams {
  id?: number
  module: string
  key: string
  name: string
  groupName?: string
  apiUrl: string
  labelField: string
  valueField: string
  status?: number
  sort?: number
  remark?: string
}

/** 创建业务数据源 */
export function createBusinessDatasource(data: BusinessDatasourceSaveParams) {
  return requestClient.post<number>(`${BASE_URL}/create`, data)
}

/** 更新业务数据源 */
export function updateBusinessDatasource(data: BusinessDatasourceSaveParams) {
  return requestClient.put<boolean>(`${BASE_URL}/update`, data)
}

/** 删除业务数据源 */
export function deleteBusinessDatasource(id: number) {
  return requestClient.delete(`${BASE_URL}/delete`, { params: { id } })
}

/** 获取业务数据源详情 */
export function getBusinessDatasource(id: number) {
  return requestClient.get<BusinessDatasourceVO>(`${BASE_URL}/get`, { params: { id } })
}

/** 获取所有业务数据源列表（管理页面用） */
export function getBusinessDatasourceList() {
  return requestClient.get<BusinessDatasourceVO[]>(`${BASE_URL}/list`)
}

/** 按模块获取启用的业务数据源（设计器用） */
export function getBusinessDatasourceListByModule(module?: string) {
  return requestClient.get<BusinessDatasourceVO[]>(`${BASE_URL}/list-by-module`, {
    params: module ? { module } : {},
  })
}
