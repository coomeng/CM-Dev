/**
 * CooMeng Low-Code Platform - 自定义组件注册表
 * 支持第三方/业务组件的动态注册和渲染
 */
import { type Component, shallowRef } from 'vue'

export interface CustomComponentMeta {
  /** 组件唯一标识 */
  key: string
  /** 组件显示名称 */
  label: string
  /** 组件图标（Iconify格式） */
  icon?: string
  /** 组件分类 */
  category?: string
  /** 组件描述 */
  description?: string
  /** Vue组件实例 */
  component: Component
  /** 组件默认props */
  defaultProps?: Record<string, any>
  /** 属性面板配置（设计器用） */
  propsSchema?: Array<{
    field: string
    label: string
    type: 'input' | 'number' | 'select' | 'switch' | 'json'
    options?: Array<{ label: string; value: any }>
    defaultValue?: any
  }>
}

/** 全局组件注册表（使用shallowRef避免深层响应） */
const registry = shallowRef<Map<string, CustomComponentMeta>>(new Map())

/**
 * 注册自定义组件
 */
export function registerComponent(meta: CustomComponentMeta): void {
  const map = new Map(registry.value)
  map.set(meta.key, meta)
  registry.value = map
}

/**
 * 批量注册自定义组件
 */
export function registerComponents(metas: CustomComponentMeta[]): void {
  const map = new Map(registry.value)
  metas.forEach(meta => map.set(meta.key, meta))
  registry.value = map
}

/**
 * 获取已注册组件
 */
export function getRegisteredComponent(key: string): CustomComponentMeta | undefined {
  return registry.value.get(key)
}

/**
 * 获取所有已注册组件列表
 */
export function getRegisteredComponents(): CustomComponentMeta[] {
  return Array.from(registry.value.values())
}

/**
 * 按分类获取组件
 */
export function getComponentsByCategory(category: string): CustomComponentMeta[] {
  return getRegisteredComponents().filter(c => c.category === category)
}

/**
 * 检查组件是否已注册
 */
export function hasComponent(key: string): boolean {
  return registry.value.has(key)
}

/**
 * 注销组件
 */
export function unregisterComponent(key: string): boolean {
  const map = new Map(registry.value)
  const result = map.delete(key)
  registry.value = map
  return result
}
