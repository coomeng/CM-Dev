/**
 * Enhanced Config 组件库
 * 从 MG-A 系统迁移的低代码配置增强组件
 *
 * 包含：
 * - 类型定义 (types/)
 * - 工具函数 (utils/)
 * - 核心组件
 */

// 导出类型定义 (使用 type 导出避免与 utils 中的同名导出冲突)
export type {
  FieldConfig,
  SelectOption,
  ValidationRule,
  FormConfig,
  LifecycleConfig,
  LayoutConfig,
  ListConfig,
  ColumnConfig,
  ToolbarConfig,
  ButtonConfig,
  PaginationConfig,
  WorkbenchConfig,
  QueryConfig,
  TableConfig
} from './types'

// 导出工具函数
export * from './utils'

// 导出核心组件
export { default as CodeEditor } from './CodeEditor.vue'
export { default as SqlBuilder } from './SqlBuilder.vue'
export { default as WhereBuilder } from './WhereBuilder.vue'
export { default as OrderBuilder } from './OrderBuilder.vue'
export { default as GroupBuilder } from './GroupBuilder.vue'
export { default as JoinBuilder } from './JoinBuilder.vue'
export { default as ConfigTester } from './ConfigTester.vue'
export { default as VersionManager } from './VersionManager.vue'
export { default as FieldDesigner } from './FieldDesigner.vue'
