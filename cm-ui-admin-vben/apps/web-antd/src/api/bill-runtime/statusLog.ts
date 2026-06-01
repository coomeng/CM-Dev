import { requestClient } from '#/api/request'

/** 单据状态变更日志 VO */
export interface BillStatusLogVO {
  id: number
  configCode: string
  billId: number
  billNo: string
  action: string
  actionLabel: string
  fromStatus: number
  fromStatusLabel: string
  toStatus: number
  toStatusLabel: string
  operatorId: number
  operatorName: string
  remark: string
  createTime: string
}

/**
 * 查询单据状态变更日志
 */
export function getStatusLogs(configCode: string, billId: string | number) {
  return requestClient.get<BillStatusLogVO[]>(
    `/bill-runtime/${configCode}/${billId}/status-logs`,
  )
}
