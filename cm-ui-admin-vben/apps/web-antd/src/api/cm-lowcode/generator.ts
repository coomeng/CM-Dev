/**
 * CooMeng Low-Code Platform - Generator API
 */

import { requestClient } from '#/api/request'

const BASE_URL = '/cm-lowcode/generator'

export interface PreviewResult {
  fileName: string
  content: string
  type: 'frontend' | 'backend' | 'sql'
}

export interface DeployResult {
  path: string
  apis: string[]
  success: boolean
  message?: string
}

/** 预览生成代码 */
export function previewCode(configId: string) {
  return requestClient.post<PreviewResult[]>(`${BASE_URL}/preview`, { configId })
}

/** 部署生成代码 */
export function deployCode(configId: string) {
  return requestClient.post<DeployResult>(`${BASE_URL}/deploy`, { configId })
}

/** 生成SQL */
export function generateSql(configId: string) {
  return requestClient.post<string>(`${BASE_URL}/sql`, { configId })
}

/** 生成前端代码 */
export function generateFrontend(configId: string) {
  return requestClient.post<PreviewResult[]>(`${BASE_URL}/frontend`, { configId })
}

/** 生成后端脚本 */
export function generateBackend(configId: string) {
  return requestClient.post<PreviewResult[]>(`${BASE_URL}/backend`, { configId })
}
