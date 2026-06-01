/**
 * CooMeng Low-Code Platform - 权限集成 Hook
 * 对接Ruoyi权限系统
 */
import { ref, computed } from 'vue'
import { useUserStore, useAccessStore } from '@vben/stores'
import { getPermissions } from '../api/lowcodeApi'
import type { PermissionCheckResult as ApiPermissionCheckResult } from '../api/lowcodeApi'

// 权限配置类型
export interface PermissionConfig {
  // 页面权限
  view?: string[]       // 可查看的角色/用户
  edit?: string[]       // 可编辑的角色/用户
  delete?: string[]     // 可删除的角色/用户

  // 字段权限
  fieldPermissions?: FieldPermission[]

  // 按钮权限
  buttonPermissions?: ButtonPermission[]

  // 数据权限
  dataScope?: DataScopeConfig
}

export interface FieldPermission {
  field: string
  view?: string[]      // 可查看
  edit?: string[]      // 可编辑
  hidden?: string[]    // 对这些角色隐藏
}

export interface ButtonPermission {
  key: string
  permissions: string[]  // 需要的权限标识
}

export interface DataScopeConfig {
  type: 'all' | 'dept' | 'deptAndChild' | 'self' | 'custom'
  deptIds?: number[]
  customSql?: string
}

// 权限检查结果
export interface PermissionCheckResult {
  canView: boolean
  canEdit: boolean
  canDelete: boolean
  hiddenFields: string[]
  readonlyFields: string[]
  disabledButtons: string[]
  dataScopeFilter?: string
}

/**
 * 权限集成 Hook
 */
export function usePermission(config?: PermissionConfig) {
  const userStore = useUserStore()
  const accessStore = useAccessStore()

  // 当前用户信息
  const currentUser = computed(() => userStore.userInfo)
  const currentRoles = computed(() => userStore.userRoles || [])
  const currentPermissions = computed(() => accessStore.accessCodes || [])

  /**
   * 检查是否有指定权限
   */
  function hasPermission(permission: string): boolean {
    if (!permission) return true
    // 超级管理员拥有所有权限
    if (currentRoles.value.includes('admin')) return true
    return currentPermissions.value.includes(permission)
  }

  /**
   * 检查是否有指定角色
   */
  function hasRole(role: string): boolean {
    if (!role) return true
    return currentRoles.value.includes(role)
  }

  /**
   * 检查是否有任一权限
   */
  function hasAnyPermission(permissions: string[]): boolean {
    if (!permissions?.length) return true
    if (currentRoles.value.includes('admin')) return true
    return permissions.some(p => currentPermissions.value.includes(p))
  }

  /**
   * 检查是否有任一角色
   */
  function hasAnyRole(roles: string[]): boolean {
    if (!roles?.length) return true
    return roles.some(r => currentRoles.value.includes(r))
  }

  /**
   * 执行权限检查
   */
  function checkPermissions(): PermissionCheckResult {
    const result: PermissionCheckResult = {
      canView: true,
      canEdit: true,
      canDelete: true,
      hiddenFields: [],
      readonlyFields: [],
      disabledButtons: [],
    }

    if (!config) return result

    // 页面级权限
    if (config.view?.length) {
      result.canView = hasAnyRole(config.view)
    }
    if (config.edit?.length) {
      result.canEdit = hasAnyRole(config.edit)
    }
    if (config.delete?.length) {
      result.canDelete = hasAnyRole(config.delete)
    }

    // 字段权限
    config.fieldPermissions?.forEach(fp => {
      if (fp.hidden?.length && hasAnyRole(fp.hidden)) {
        result.hiddenFields.push(fp.field)
      } else if (fp.edit?.length && !hasAnyRole(fp.edit)) {
        result.readonlyFields.push(fp.field)
      }
    })

    // 按钮权限
    config.buttonPermissions?.forEach(bp => {
      if (!hasAnyPermission(bp.permissions)) {
        result.disabledButtons.push(bp.key)
      }
    })

    // 数据权限
    if (config.dataScope) {
      result.dataScopeFilter = buildDataScopeFilter(config.dataScope)
    }

    return result
  }

  /**
   * 构建数据权限过滤条件
   */
  function buildDataScopeFilter(scope: DataScopeConfig): string {
    const userId = currentUser.value?.id
    const deptId = currentUser.value?.deptId

    switch (scope.type) {
      case 'all':
        return ''
      case 'dept':
        return `dept_id = ${deptId}`
      case 'deptAndChild':
        return `dept_id IN (SELECT id FROM system_dept WHERE id = ${deptId} OR find_in_set(${deptId}, ancestors))`
      case 'self':
        return `creator = ${userId}`
      case 'custom':
        return scope.customSql || ''
      default:
        return ''
    }
  }

  /**
   * 检查字段是否可见
   */
  function isFieldVisible(field: string): boolean {
    const fp = config?.fieldPermissions?.find(f => f.field === field)
    if (!fp?.hidden?.length) return true
    return !hasAnyRole(fp.hidden)
  }

  /**
   * 检查字段是否只读
   */
  function isFieldReadonly(field: string): boolean {
    const fp = config?.fieldPermissions?.find(f => f.field === field)
    if (!fp?.edit?.length) return false
    return !hasAnyRole(fp.edit)
  }

  /**
   * 检查按钮是否可用
   */
  function isButtonEnabled(key: string): boolean {
    const bp = config?.buttonPermissions?.find(b => b.key === key)
    if (!bp?.permissions?.length) return true
    return hasAnyPermission(bp.permissions)
  }

  /** 从后端API加载权限（推荐，会覆盖本地检查） */
  const apiPermissions = ref<ApiPermissionCheckResult | null>(null)
  const permissionsLoading = ref(false)

  async function loadPermissionsFromApi(configCode: string) {
    permissionsLoading.value = true
    try {
      apiPermissions.value = await getPermissions(configCode)
    } catch (_) {
      apiPermissions.value = null
    } finally {
      permissionsLoading.value = false
    }
  }

  /** 综合权限检查（优先用API结果） */
  function getEffectivePermissions(): PermissionCheckResult {
    if (apiPermissions.value) {
      return {
        canView: apiPermissions.value.canView,
        canEdit: apiPermissions.value.canEdit,
        canDelete: apiPermissions.value.canDelete,
        hiddenFields: apiPermissions.value.hiddenFields || [],
        readonlyFields: apiPermissions.value.readonlyFields || [],
        disabledButtons: apiPermissions.value.disabledButtons || [],
        dataScopeFilter: apiPermissions.value.dataScopeFilter,
      }
    }
    return checkPermissions()
  }

  return {
    currentUser,
    currentRoles,
    currentPermissions,
    hasPermission,
    hasRole,
    hasAnyPermission,
    hasAnyRole,
    checkPermissions,
    isFieldVisible,
    isFieldReadonly,
    isButtonEnabled,
    buildDataScopeFilter,
    apiPermissions,
    permissionsLoading,
    loadPermissionsFromApi,
    getEffectivePermissions,
  }
}

/**
 * 权限配置构建器
 */
export class PermissionConfigBuilder {
  private config: PermissionConfig = {
    fieldPermissions: [],
    buttonPermissions: [],
  }

  static create(): PermissionConfigBuilder {
    return new PermissionConfigBuilder()
  }

  viewRoles(...roles: string[]): this {
    this.config.view = roles
    return this
  }

  editRoles(...roles: string[]): this {
    this.config.edit = roles
    return this
  }

  deleteRoles(...roles: string[]): this {
    this.config.delete = roles
    return this
  }

  fieldHidden(field: string, roles: string[]): this {
    this.config.fieldPermissions!.push({ field, hidden: roles })
    return this
  }

  fieldReadonly(field: string, roles: string[]): this {
    this.config.fieldPermissions!.push({ field, edit: roles })
    return this
  }

  buttonPermission(key: string, permissions: string[]): this {
    this.config.buttonPermissions!.push({ key, permissions })
    return this
  }

  dataScope(type: DataScopeConfig['type'], options?: Partial<DataScopeConfig>): this {
    this.config.dataScope = { type, ...options }
    return this
  }

  build(): PermissionConfig {
    return this.config
  }
}

export default usePermission
