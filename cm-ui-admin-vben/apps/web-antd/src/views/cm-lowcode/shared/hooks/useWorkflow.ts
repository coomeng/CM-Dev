/**
 * CooMeng Low-Code Platform - 工作流集成 Hook
 * 对接Flowable工作流引擎
 */
import { ref, computed } from 'vue'
import { requestClient } from '#/api/request'
import { message } from 'ant-design-vue'

// 工作流配置
export interface WorkflowConfig {
  processDefinitionKey: string  // 流程定义Key
  businessKey?: string          // 业务Key字段
  titleField?: string           // 标题字段
  variables?: Record<string, string>  // 流程变量映射 { 变量名: 字段名 }
  startPermission?: string      // 发起流程权限
}

// 任务信息
export interface TaskInfo {
  id: string
  name: string
  assignee?: string
  assigneeName?: string
  createTime: string
  dueDate?: string
  processInstanceId: string
  taskDefinitionKey: string
  formKey?: string
}

// 流程实例信息
export interface ProcessInstance {
  id: string
  processDefinitionId: string
  processDefinitionKey: string
  processDefinitionName: string
  businessKey: string
  startUserId: string
  startTime: string
  endTime?: string
  status: 'running' | 'completed' | 'cancelled'
}

// 审批记录
export interface ApprovalRecord {
  id: string
  taskId: string
  taskName: string
  assignee: string
  assigneeName: string
  action: 'approve' | 'reject' | 'delegate' | 'transfer'
  comment?: string
  createTime: string
}

// API路径
const WORKFLOW_API = '/admin-api/bpm'

/**
 * 工作流集成 Hook
 */
export function useWorkflow(config: WorkflowConfig) {
  const loading = ref(false)
  const currentTask = ref<TaskInfo | null>(null)
  const processInstance = ref<ProcessInstance | null>(null)
  const approvalHistory = ref<ApprovalRecord[]>([])

  /**
   * 发起流程
   */
  async function startProcess(formData: Record<string, any>): Promise<string | null> {
    loading.value = true
    try {
      // 构建流程变量
      const variables: Record<string, any> = {}
      if (config.variables) {
        Object.entries(config.variables).forEach(([varName, fieldName]) => {
          variables[varName] = formData[fieldName]
        })
      }

      // 构建业务标题
      const businessTitle = config.titleField ? formData[config.titleField] : '未命名流程'

      const res = await requestClient.post<{ processInstanceId: string }>(`${WORKFLOW_API}/process-instance/create`, {
        processDefinitionKey: config.processDefinitionKey,
        businessKey: formData[config.businessKey || 'id'],
        variables: {
          ...variables,
          businessTitle,
        },
      })

      message.success('流程发起成功')
      return res.processInstanceId
    } catch (e) {
      console.error('发起流程失败:', e)
      message.error('发起流程失败')
      return null
    } finally {
      loading.value = false
    }
  }

  /**
   * 获取当前任务
   */
  async function getCurrentTask(businessKey: string): Promise<TaskInfo | null> {
    loading.value = true
    try {
      const res = await requestClient.get<TaskInfo>(`${WORKFLOW_API}/task/get-by-business-key`, {
        params: {
          processDefinitionKey: config.processDefinitionKey,
          businessKey,
        },
      })
      currentTask.value = res
      return res
    } catch (e) {
      console.error('获取当前任务失败:', e)
      return null
    } finally {
      loading.value = false
    }
  }

  /**
   * 获取流程实例
   */
  async function getProcessInstance(businessKey: string): Promise<ProcessInstance | null> {
    loading.value = true
    try {
      const res = await requestClient.get<ProcessInstance>(`${WORKFLOW_API}/process-instance/get-by-business-key`, {
        params: {
          processDefinitionKey: config.processDefinitionKey,
          businessKey,
        },
      })
      processInstance.value = res
      return res
    } catch (e) {
      console.error('获取流程实例失败:', e)
      return null
    } finally {
      loading.value = false
    }
  }

  /**
   * 审批通过
   */
  async function approve(taskId: string, comment?: string): Promise<boolean> {
    loading.value = true
    try {
      await requestClient.post(`${WORKFLOW_API}/task/approve`, {
        id: taskId,
        comment: comment || '同意',
      })
      message.success('审批通过')
      return true
    } catch (e) {
      console.error('审批失败:', e)
      message.error('审批失败')
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * 审批拒绝
   */
  async function reject(taskId: string, comment: string): Promise<boolean> {
    if (!comment) {
      message.warning('请填写拒绝原因')
      return false
    }

    loading.value = true
    try {
      await requestClient.post(`${WORKFLOW_API}/task/reject`, {
        id: taskId,
        comment,
      })
      message.success('已拒绝')
      return true
    } catch (e) {
      console.error('拒绝失败:', e)
      message.error('操作失败')
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * 转办
   */
  async function transfer(taskId: string, userId: string, comment?: string): Promise<boolean> {
    loading.value = true
    try {
      await requestClient.post(`${WORKFLOW_API}/task/transfer`, {
        id: taskId,
        assigneeUserId: userId,
        comment,
      })
      message.success('转办成功')
      return true
    } catch (e) {
      console.error('转办失败:', e)
      message.error('转办失败')
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * 委派
   */
  async function delegate(taskId: string, userId: string, comment?: string): Promise<boolean> {
    loading.value = true
    try {
      await requestClient.post(`${WORKFLOW_API}/task/delegate`, {
        id: taskId,
        delegateUserId: userId,
        comment,
      })
      message.success('委派成功')
      return true
    } catch (e) {
      console.error('委派失败:', e)
      message.error('委派失败')
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * 撤回
   */
  async function revoke(processInstanceId: string): Promise<boolean> {
    loading.value = true
    try {
      await requestClient.delete(`${WORKFLOW_API}/process-instance/cancel`, {
        params: { id: processInstanceId },
      })
      message.success('已撤回')
      return true
    } catch (e) {
      console.error('撤回失败:', e)
      message.error('撤回失败')
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * 获取审批历史
   */
  async function getApprovalHistory(processInstanceId: string): Promise<ApprovalRecord[]> {
    loading.value = true
    try {
      const res = await requestClient.get<ApprovalRecord[]>(`${WORKFLOW_API}/task/list-by-process-instance-id`, {
        params: { processInstanceId },
      })
      approvalHistory.value = res || []
      return res || []
    } catch (e) {
      console.error('获取审批历史失败:', e)
      return []
    } finally {
      loading.value = false
    }
  }

  /**
   * 获取流程图
   */
  function getProcessDiagramUrl(processInstanceId: string): string {
    return `${WORKFLOW_API}/process-instance/highlight-img?id=${processInstanceId}`
  }

  /**
   * 判断是否可以发起流程
   */
  const canStartProcess = computed(() => {
    return !processInstance.value || processInstance.value.status !== 'running'
  })

  /**
   * 判断是否可以审批
   */
  const canApprove = computed(() => {
    return !!currentTask.value
  })

  /**
   * 判断是否可以撤回
   */
  const canRevoke = computed(() => {
    return processInstance.value?.status === 'running'
  })

  return {
    loading,
    currentTask,
    processInstance,
    approvalHistory,
    startProcess,
    getCurrentTask,
    getProcessInstance,
    approve,
    reject,
    transfer,
    delegate,
    revoke,
    getApprovalHistory,
    getProcessDiagramUrl,
    canStartProcess,
    canApprove,
    canRevoke,
  }
}

/**
 * 工作流配置构建器
 */
export class WorkflowConfigBuilder {
  private config: WorkflowConfig = {
    processDefinitionKey: '',
    variables: {},
  }

  static create(processKey: string): WorkflowConfigBuilder {
    const builder = new WorkflowConfigBuilder()
    builder.config.processDefinitionKey = processKey
    return builder
  }

  businessKey(field: string): this {
    this.config.businessKey = field
    return this
  }

  titleField(field: string): this {
    this.config.titleField = field
    return this
  }

  variable(varName: string, fieldName: string): this {
    this.config.variables![varName] = fieldName
    return this
  }

  startPermission(permission: string): this {
    this.config.startPermission = permission
    return this
  }

  build(): WorkflowConfig {
    return this.config
  }
}

export default useWorkflow
