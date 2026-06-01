/**
 * useBillRuntime — 单据状态流转 Composable（P2-A 元数据驱动版）
 *
 * 通过 GET /bill-runtime/{configCode}/definition 从后端动态加载 BillDefinition，
 * 实现完全元数据驱动，前端零硬编码。
 */
import { ref } from 'vue'
import { message, Modal } from 'ant-design-vue'
import { requestClient } from '#/api/request'
import { useAccessStore, useUserStore } from '@vben/stores'

/** 前端 BillDefinition 类型（与后端 FrontendBillDefinitionVO 对齐） */
interface StatusVO {
  value: number
  label: string
  color: string
  terminal: boolean
}

interface ActionVO {
  name: string
  label: string
  fromStatus: number[]
  confirm: boolean
  confirmMessage: string
  successMessage: string
  dangerLevel?: string
  permission?: string
}

interface ButtonVisibilityVO {
  allowedStatus: number[]
}

interface FrontendBillDefinition {
  configCode: string
  statuses: StatusVO[]
  actions: ActionVO[]
  buttonVisibility: Record<string, ButtonVisibilityVO>
}

export function useBillRuntime(configCode: string) {
  const definition = ref<FrontendBillDefinition | null>(null)
  const loading = ref(false)
  const loaded = ref(false)

  /**
   * 从后端加载 BillDefinition metadata
   * 防重复：loaded / loading 双标志
   */
  async function loadDefinition(): Promise<void> {
    if (loaded.value || loading.value) return
    loading.value = true
    try {
      const res = await requestClient.get(`/bill-runtime/${configCode}/definition`)
      definition.value = res
      loaded.value = true
    } catch (_e) {
      console.error(`[useBillRuntime] 加载单据配置失败: ${configCode}`, _e)
      message.error(`加载单据配置失败: ${configCode}`)
    } finally {
      loading.value = false
    }
  }

  function getStatusLabel(status: number): string {
    const s = definition.value?.statuses?.find(s => s.value === status)
    return s?.label ?? `未知(${status})`
  }

  function getStatusColor(status: number): string {
    const s = definition.value?.statuses?.find(s => s.value === status)
    return s?.color ?? 'default'
  }

  function isActionVisible(actionName: string, currentStatus: number): boolean {
    if (!loaded.value) return false
    // 1. 状态可见性判断（buttonVisibility）
    const bv = definition.value?.buttonVisibility?.[actionName]
    if (!bv || !bv.allowedStatus.includes(currentStatus)) return false
    // 2. 权限过滤：permission 非空时校验当前用户权限
    const actionDef = definition.value?.actions?.find(a => a.name === actionName)
    const permission = actionDef?.permission
    if (permission) {
      const userStore = useUserStore()
      const accessStore = useAccessStore()
      // super_admin 角色绕过（与 usePermission.ts 一致）
      if ((userStore.userRoles || []).includes('super_admin')) return true
      return (accessStore.accessCodes || []).includes(permission)
    }
    return true
  }

  /**
   * 执行状态动作
   * @param actionName  动作名（submit / approve / void / revoke）
   * @param row         当前行数据（需包含 id, status）
   * @param options     可选回调
   *
   * 错误提示策略：
   *   后端返回的业务错误由全局 errorMessageResponseInterceptor 统一展示，
   *   此处 catch 中不再重复调用 message.error，避免双重提示。
   */
  async function executeAction(
    actionName: string,
    row: any,
    options?: { onSuccess?: () => void },
  ): Promise<void> {
    if (!loaded.value) {
      message.warning('单据配置加载中，请稍后')
      return
    }

    const actionDef = definition.value?.actions?.find(a => a.name === actionName)
    if (!actionDef) {
      message.warning(`未知操作: ${actionName}`)
      return
    }

    if (!row?.id) {
      message.warning('请先选择一条记录')
      return
    }

    if (!actionDef.fromStatus.includes(row.status)) {
      message.warning(
        `当前状态"${getStatusLabel(row.status)}"不允许${actionDef.label}`,
      )
      return
    }

    if (actionDef.confirm) {
      Modal.confirm({
        title: `${actionDef.label}确认`,
        content: actionDef.confirmMessage,
        okText: '确定',
        cancelText: '取消',
        okType: actionDef.dangerLevel === 'danger' ? 'primary' : 'primary',
        okButtonProps:
          actionDef.dangerLevel === 'danger' ? { danger: true } : {},
        onOk: async () => {
          await doExecute(actionName, actionDef.label, actionDef.successMessage, row, options)
        },
      })
    } else {
      await doExecute(actionName, actionDef.label, actionDef.successMessage, row, options)
    }
  }

  async function doExecute(
    actionName: string,
    actionLabel: string,
    successMsg: string | undefined,
    row: any,
    options?: { onSuccess?: () => void },
  ): Promise<void> {
    try {
      await requestClient.post(
        `/bill-runtime/${configCode}/${actionName}`,
        { id: row.id },
      )
      message.success(successMsg || `${actionLabel}成功`)
      options?.onSuccess?.()
    } catch (_e) {
      // 后端业务错误已由 errorMessageResponseInterceptor 统一展示，
      // 此处不再调用 message.error，避免双重提示
    }
  }

  // 自动触发加载
  loadDefinition()

  return {
    definition,
    loading,
    loaded,
    loadDefinition,
    getStatusLabel,
    getStatusColor,
    isActionVisible,
    executeAction,
  }
}
