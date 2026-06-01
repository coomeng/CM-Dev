/**
 * CooMeng Low-Code Platform - 列表Schema处理Hook
 * 提供列表Schema的加载、查询、分页等功能
 */

import { ref, computed, reactive } from 'vue'
import { requestClient } from '#/api/request'
import type { ListSchema } from '../types/list'

export interface UseListSchemaOptions {
  initialSchema?: ListSchema
  immediate?: boolean
  defaultPageSize?: number
}

export interface ListState {
  loading: boolean
  dataSource: any[]
  total: number
  current: number
  pageSize: number
  selectedRowKeys: any[]
  selectedRows: any[]
}

export function useListSchema(options: UseListSchemaOptions = {}) {
  const { initialSchema = null, immediate = false, defaultPageSize = 10 } = options

  // Schema状态
  const schema = ref<ListSchema | null>(initialSchema)

  // 列表状态
  const state = reactive<ListState>({
    loading: false,
    dataSource: [],
    total: 0,
    current: 1,
    pageSize: defaultPageSize,
    selectedRowKeys: [],
    selectedRows: [],
  })

  // 查询参数
  const queryParams = ref<Record<string, any>>({})

  // 计算属性
  const queryFields = computed(() => schema.value?.query?.fields || [])

  const tableColumns = computed(() => schema.value?.table?.columns || [])

  const toolbarButtons = computed(() =>
    schema.value?.toolbar?.buttons?.filter((b: any) => b.position === 'toolbar') || []
  )

  const rowButtons = computed(() =>
    schema.value?.toolbar?.buttons?.filter((b: any) => b.position === 'row') || []
  )

  const batchButtons = computed(() =>
    schema.value?.toolbar?.buttons?.filter((b: any) => b.position === 'batch') || []
  )

  const pagination = computed(() => ({
    current: state.current,
    pageSize: state.pageSize,
    total: state.total,
    showSizeChanger: true,
    showQuickJumper: true,
    showTotal: (total: number) => `共 ${total} 条`,
  }))

  const rowKey = computed(() => schema.value?.table?.rowKey || 'id')

  const hasSelection = computed(() => state.selectedRowKeys.length > 0)

  // 加载Schema
  function loadSchema(newSchema: ListSchema) {
    schema.value = newSchema
    const pag = newSchema.table?.pagination
    state.pageSize = (typeof pag === 'object' && pag?.pageSize) ? pag.pageSize : defaultPageSize
    initQueryParams()
  }

  // 初始化查询参数
  function initQueryParams() {
    const params: Record<string, any> = {}
    for (const field of queryFields.value) {
      params[field.field] = undefined
    }
    queryParams.value = params
  }

  // 设置查询参数
  function setQueryParam(field: string, value: any) {
    queryParams.value[field] = value
  }

  // 批量设置查询参数
  function setQueryParams(params: Record<string, any>) {
    queryParams.value = { ...queryParams.value, ...params }
  }

  // 重置查询
  function resetQuery() {
    initQueryParams()
    state.current = 1
  }

  // 获取查询参数(带分页)
  function getQueryParams(): Record<string, any> {
    const params: Record<string, any> = {
      pageNo: state.current,
      pageSize: state.pageSize,
    }

    for (const [key, value] of Object.entries(queryParams.value)) {
      if (value !== undefined && value !== null && value !== '') {
        // 处理日期范围
        if (Array.isArray(value) && value.length === 2) {
          const field = queryFields.value.find(f => f.field === key)
          if (field?.type === 'dateRange') {
            params[`${key}Start`] = value[0]
            params[`${key}End`] = value[1]
            continue
          }
        }
        params[key] = value
      }
    }

    return params
  }

  // 加载数据
  async function loadData() {
    if (!schema.value?.api?.list) {
      console.warn('未配置列表API')
      return
    }

    state.loading = true
    try {
      const params = getQueryParams()
      const response = await requestClient.get(schema.value.api.list, { params })

      // 处理响应数据
      if (response.data) {
        state.dataSource = response.data.list || response.data.records || response.data || []
        state.total = response.data.total || state.dataSource.length
      } else {
        state.dataSource = []
        state.total = 0
      }
    } catch (error) {
      console.error('加载数据失败:', error)
      state.dataSource = []
      state.total = 0
    } finally {
      state.loading = false
    }
  }

  // 刷新数据
  function refresh() {
    loadData()
  }

  // 搜索(重置到第一页)
  function search() {
    state.current = 1
    loadData()
  }

  // 分页变化
  function handlePageChange(page: number, pageSize: number) {
    state.current = page
    state.pageSize = pageSize
    loadData()
  }

  // 表格变化(分页、筛选、排序)
  function handleTableChange(pagination: any, _filters: any, _sorter: any) {
    state.current = pagination.current
    state.pageSize = pagination.pageSize
    loadData()
  }

  // 选择变化
  function handleSelectionChange(keys: any[], rows: any[]) {
    state.selectedRowKeys = keys
    state.selectedRows = rows
  }

  // 清空选择
  function clearSelection() {
    state.selectedRowKeys = []
    state.selectedRows = []
  }

  // 删除记录
  async function deleteRecord(id: any): Promise<boolean> {
    if (!schema.value?.api?.delete) {
      console.warn('未配置删除API')
      return false
    }

    try {
      await requestClient.delete(`${schema.value.api.delete}?id=${id}`)
      refresh()
      return true
    } catch (error) {
      console.error('删除失败:', error)
      return false
    }
  }

  // 批量删除
  async function batchDelete(): Promise<boolean> {
    if (state.selectedRowKeys.length === 0) {
      return false
    }

    if (!schema.value?.api?.delete) {
      console.warn('未配置删除API')
      return false
    }

    try {
      const ids = state.selectedRowKeys.join(',')
      await requestClient.delete(`${schema.value.api.delete}?ids=${ids}`)
      clearSelection()
      refresh()
      return true
    } catch (error) {
      console.error('批量删除失败:', error)
      return false
    }
  }

  // 导出数据
  async function exportData() {
    if (!schema.value?.api?.export) {
      console.warn('未配置导出API')
      return
    }

    try {
      const params = getQueryParams()
      delete params.pageNo
      delete params.pageSize

      const response = await requestClient.get(schema.value.api.export, {
        params,
        responseType: 'blob',
      })

      // 下载文件
      const blob = new Blob([response as any])
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${schema.value.name || 'export'}.xlsx`
      link.click()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('导出失败:', error)
    }
  }

  // 获取单条记录
  async function getRecord(id: any): Promise<any> {
    if (!schema.value?.api?.get) {
      console.warn('未配置详情API')
      return null
    }

    try {
      const response = await requestClient.get(`${schema.value.api.get}?id=${id}`)
      return response.data
    } catch (error) {
      console.error('获取详情失败:', error)
      return null
    }
  }

  // 立即加载
  if (immediate && initialSchema) {
    loadData()
  }

  return {
    // 状态
    schema,
    state,
    queryParams,
    queryFields,
    tableColumns,
    toolbarButtons,
    rowButtons,
    batchButtons,
    pagination,
    rowKey,
    hasSelection,

    // 方法
    loadSchema,
    setQueryParam,
    setQueryParams,
    resetQuery,
    loadData,
    refresh,
    search,
    handlePageChange,
    handleTableChange,
    handleSelectionChange,
    clearSelection,
    deleteRecord,
    batchDelete,
    exportData,
    getRecord,
  }
}

export default useListSchema
