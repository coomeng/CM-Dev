/**
 * CooMeng Low-Code Platform - Runtime API
 */

import { requestClient } from '#/api/request'

const BASE_URL = '/cm-lowcode/runtime'

/** 根据配置编码获取渲染Schema */
export function getRenderSchema(code: string) {
  return requestClient.get<any>(`${BASE_URL}/schema`, { params: { code } })
}

/** 动态执行接口 */
export function executeApi(path: string, params?: Record<string, any>) {
  return requestClient.post<any>(`${BASE_URL}/execute`, { path, params })
}

/** 获取数据源选项 */
export function getDataSourceOptions(datasourceCode: string, params?: Record<string, any>) {
  return requestClient.get<Array<{ label: string; value: any }>>(`${BASE_URL}/datasource/options`, {
    params: { code: datasourceCode, ...params },
  })
}
