/**
 * CooMeng Low-Code Platform - 业务数据源注册表
 * 预置的业务模块数据源，供设计器下拉选择 + 渲染器自动加载
 */

export interface BusinessDataSource {
  /** 唯一标识 */
  key: string
  /** 显示名称 */
  label: string
  /** 分组（模块归属） */
  group: string
  /** API 路径（相对于 admin-api） */
  apiUrl: string
  /** 选项 label 对应的字段名 */
  labelField: string
  /** 选项 value 对应的字段名 */
  valueField: string
}

/** 预置业务数据源列表（按实际 CMGE 模块组织） */
export const businessDataSources: BusinessDataSource[] = [
  // ========== 库存管理 ==========
  { key: 'warehouse', label: '仓库', group: '库存管理', apiUrl: '/cmge/warehouse/simple-list', labelField: 'name', valueField: 'id' },

  // ========== 产品管理 ==========
  { key: 'product', label: '产品', group: '产品管理', apiUrl: '/cmge/product/simple-list', labelField: 'name', valueField: 'id' },
  { key: 'product_category', label: '产品分类', group: '产品管理', apiUrl: '/cmge/product-category/simple-list', labelField: 'name', valueField: 'id' },
  { key: 'product_unit', label: '产品单位', group: '产品管理', apiUrl: '/cmge/product-unit/simple-list', labelField: 'name', valueField: 'id' },

  // ========== 物料管理 ==========
  { key: 'garment_warehouse', label: '物料仓库', group: '物料管理', apiUrl: '/cmge/warehouse/simple-list', labelField: 'name', valueField: 'id' },
  { key: 'garment_category', label: '商品大类', group: '物料管理', apiUrl: '/cmge/category/simple-list', labelField: 'name', valueField: 'id' },
  { key: 'garment_attribute', label: '物料属性', group: '物料管理', apiUrl: '/cmge/attribute/simple-list', labelField: 'name', valueField: 'id' },

  // ========== 采购管理 ==========
  { key: 'supplier', label: '供应商', group: '采购管理', apiUrl: '/cmge/supplier/simple-list', labelField: 'name', valueField: 'id' },

  // ========== 销售管理 ==========
  { key: 'customer', label: '客户', group: '销售管理', apiUrl: '/cmge/customer/simple-list', labelField: 'name', valueField: 'id' },

  // ========== 财务管理 ==========
  { key: 'account', label: '结算账户', group: '财务管理', apiUrl: '/cmge/account/simple-list', labelField: 'name', valueField: 'id' },

  // ========== 关联方管理 ==========
  { key: 'trade_customer', label: '客户', group: '关联方管理', apiUrl: '/cmge/trade/customer/simple-list', labelField: 'name', valueField: 'id' },
  { key: 'trade_supplier', label: '供应商', group: '关联方管理', apiUrl: '/cmge/trade/supplier/simple-list', labelField: 'name', valueField: 'id' },
  { key: 'trade_factory', label: '加工厂', group: '关联方管理', apiUrl: '/cmge/trade/factory/simple-list', labelField: 'name', valueField: 'id' },
  { key: 'trade_service_provider', label: '服务商', group: '关联方管理', apiUrl: '/cmge/trade/service-provider/simple-list', labelField: 'name', valueField: 'id' },

  // ========== 系统管理 ==========
  { key: 'sys_user', label: '系统用户', group: '系统管理', apiUrl: '/system/user/simple-list', labelField: 'nickname', valueField: 'id' },
  { key: 'sys_dept', label: '部门', group: '系统管理', apiUrl: '/system/dept/simple-list', labelField: 'name', valueField: 'id' },
]

/** 根据 key 查找数据源配置 */
export function getBusinessDataSource(key: string): BusinessDataSource | undefined {
  return businessDataSources.find(ds => ds.key === key)
}

/** 按分组聚合（用于设计器下拉分组展示） */
export function getGroupedBusinessDataSources(): Record<string, BusinessDataSource[]> {
  const groups: Record<string, BusinessDataSource[]> = {}
  for (const ds of businessDataSources) {
    if (!groups[ds.group]) groups[ds.group] = []
    groups[ds.group].push(ds)
  }
  return groups
}
