/**
 * 低代码Excel导入导出API
 */
import { requestClient } from '#/api/request'

const BASE = '/lowcode-engine'

/**
 * 导出Excel
 */
export async function exportExcel(configCode: string, params: Record<string, any> = {}) {
  const res = await requestClient.post<Blob>(
    `${BASE}/${configCode}/export`,
    params,
    { responseType: 'blob' },
  )
  // 触发下载
  downloadBlob(res, `${configCode}-导出.xlsx`)
}

/**
 * 下载导入模板
 */
export async function downloadTemplate(configCode: string) {
  const res = await requestClient.get<Blob>(
    `${BASE}/${configCode}/export-template`,
    { responseType: 'blob' },
  )
  downloadBlob(res, `${configCode}-导入模板.xlsx`)
}

/**
 * 导入Excel
 */
export async function importExcel(configCode: string, file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return requestClient.post<{ successCount: number; failCount: number; errors: string[] }>(
    `${BASE}/${configCode}/import`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )
}

/**
 * 工具：Blob下载
 */
function downloadBlob(blob: Blob | any, filename: string) {
  // 如果返回的是包装对象，尝试提取
  const realBlob = blob instanceof Blob ? blob : new Blob([blob])
  const url = window.URL.createObjectURL(realBlob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.URL.revokeObjectURL(url)
}
