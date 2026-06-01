# MG-A 系统配置编辑器功能梳理

> 本文档整理自 MG-A 系统（magic-boot-naive）的表单配置模块，供 CM-Lowcode 平台参考。

---

## 一、配置类型概览

MG-A 系统支持三种配置类型：

| 配置类型 | 说明 | 核心组件 |
|---------|------|---------|
| **列表（list）** | 数据列表页面配置 | `ListConfigDesigner` |
| **表单（form）** | 表单页面配置（主从表） | `ModuleFieldDesigner` + `DetailTabDesigner` |
| **工作台（workbench）** | 工作台/仪表盘配置 | `WorkbenchDesigner` |

---

## 二、配置编辑器 Tab 结构

### 2.1 表单类型配置

| Tab | 功能 | 核心组件 |
|-----|------|---------|
| 主表字段 | 主表字段设计、Tab分组管理 | `MasterTabManager` + `ModuleFieldDesigner` |
| 明细表字段 | 多明细表字段设计 | `DetailTabDesigner` |
| 联动规则 | 字段联动配置 | `LinkageRuleDesigner` |
| SQL 构建 | 可视化SQL配置 | `SqlBuilder` |
| 生命周期钩子 | 前后端钩子代码 | `CodeEditor` |
| 布局配置 | 表单布局参数 | 原生表单 |

### 2.2 列表类型配置

| Tab | 功能 | 核心组件 |
|-----|------|---------|
| 列表配置 | 列表列、搜索条件、按钮配置 | `ListConfigDesigner` |
| SQL 构建 | 可视化SQL配置 | `SqlBuilder` |
| 生命周期钩子 | 前后端钩子代码 | `CodeEditor` |
| 布局配置 | 表单布局参数 | 原生表单 |

### 2.3 工作台类型配置

| Tab | 功能 | 核心组件 |
|-----|------|---------|
| 工作台配置 | 仪表盘组件配置 | `WorkbenchDesigner` |
| SQL 构建 | 可视化SQL配置 | `SqlBuilder` |
| 生命周期钩子 | 前后端钩子代码 | `CodeEditor` |

---

## 三、字段属性配置详解（FieldProperties）

MG-A 系统的字段属性配置分为以下几个分组：

### 3.1 基本属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `label` | String | 字段标签 |
| `field` | String | 字段名称（支持从数据库加载） |
| `component` | String | 组件类型（只读） |
| `required` | Boolean | 必填 |
| `readonly` | Boolean | 只读 |
| `hidden` | Boolean | 隐藏 |
| `span` | Number | 字段宽度（栅格 1-24） |
| `widthPercent` | Number | 自定义百分比宽度 |
| `minWidth` | Number | 最小宽度（响应式保护） |
| `width` | Number | 组件宽度（px） |

### 3.2 默认值配置

| 属性 | 类型 | 说明 |
|------|------|------|
| `defaultValueType` | Enum | 默认值类型：fixed/dynamic/expression |
| `defaultValue` | String | 默认值内容 |

**动态值选项：**
- `{today}` - 当前日期
- `{now}` - 当前时间
- `{uuid}` - UUID
- `$currentUserName` - 当前用户名
- `$currentUserId` - 当前用户ID
- `$currentDeptId` - 当前部门ID

### 3.3 组件属性（动态渲染）

根据不同组件类型动态显示对应属性配置。

### 3.4 验证规则

| 属性 | 类型 | 说明 |
|------|------|------|
| `pattern` | String | 正则表达式 |
| `message` | String | 验证失败提示信息 |

### 3.5 标题注解

| 属性 | 类型 | 说明 |
|------|------|------|
| `headerTooltip` | String | 鼠标悬停提示（表头显示?图标） |

### 3.6 样式设置

| 属性 | 类型 | 说明 |
|------|------|------|
| `headerAlign` | Enum | 表头对齐：left/center/right |
| `textAlign` | Enum | 内容对齐：left/center/right |
| `textColor` | Color | 文字颜色 |
| `backgroundColor` | Color | 背景颜色 |
| `headerStyle` | CSS | 表头自定义样式 |
| `cellStyle` | CSS | 内容自定义样式 |

### 3.7 公式与合计

| 属性 | 类型 | 说明 |
|------|------|------|
| `summaryFormula` | Enum | 合计公式：SUM/AVG/COUNT/MAX/MIN |
| `formula` | String | 计算公式，如 `{price} * {quantity}` |

### 3.8 明细汇总（列表页）

| 属性 | 类型 | 说明 |
|------|------|------|
| `detailTable` | String | 明细表名 |
| `detailField` | String | 汇总字段 |
| `detailFormula` | Enum | 汇总方式：SUM/AVG/COUNT/MAX/MIN |
| `detailJoinField` | String | 关联字段（默认 bill_id） |

### 3.9 列表功能

| 属性 | 类型 | 说明 |
|------|------|------|
| `searchable` | Boolean | 可搜索（显示在搜索条件） |
| `searchComponent` | String | 搜索组件类型 |
| `sortable` | Boolean | 可排序（表头点击排序） |
| `useSlot` | Boolean | 使用Slot自定义渲染 |

### 3.10 高级选项

| 属性 | 类型 | 说明 |
|------|------|------|
| `editable` | Boolean | 可编辑（表格行内编辑） |
| `checkbox` | Boolean | 复选框 |
| `autoFocus` | Boolean | 自动聚焦 |
| `keepHistory` | Boolean | 保留历史 |
| `hideTitle` | Boolean | 隐藏标题 |
| `enableFilter` | Boolean | 启用筛选 |
| `autoCopyMode` | Enum | 自动复制模式 |
| `dragCopy` | Boolean | 拖拽复制（同Excel下拉） |
| `decimalPlaces` | Number | 小数位数 |

### 3.11 字段联动

| 属性 | 类型 | 说明 |
|------|------|------|
| `linkTarget` | String | 联动目标字段 |
| `linkProperty` | String | 联动属性（从选项数据取值） |
| `linkUrl` | String | 联动URL（额外查询接口） |

---

## 四、字段类型清单（20种）

### 4.1 基础类

| 类型 | 组件 | 说明 |
|------|------|------|
| input | n-input | 单行文本 |
| textarea | n-input[type=textarea] | 多行文本 |
| number | n-input-number | 数字输入 |

### 4.2 选择类

| 类型 | 组件 | 说明 |
|------|------|------|
| select | n-select | 下拉选择 |
| dict | mb-dict-select | 数据字典 |
| checkbox | n-checkbox-group | 复选框组 |
| radio | n-radio-group | 单选框组 |
| switch | n-switch | 开关 |

### 4.3 日期类

| 类型 | 组件 | 说明 |
|------|------|------|
| date | n-date-picker | 日期 |
| datetime | n-date-picker[type=datetime] | 日期时间 |
| dateRange | n-date-picker[type=daterange] | 日期范围 |
| time | n-time-picker | 时间 |

### 4.4 高级类

| 类型 | 组件 | 说明 |
|------|------|------|
| upload | n-upload | 文件上传 |
| uploadImage | mb-image-upload | 图片上传 |
| cascader | n-cascader | 级联选择 |
| treeSelect | n-tree-select | 树形选择 |
| colorPicker | n-color-picker | 颜色选择 |
| slider | n-slider | 滑块 |
| rate | n-rate | 评分 |
| editor | 富文本 | 富文本编辑器 |

---

## 五、列表配置设计器（ListConfigDesigner）

### 5.1 列表列配置

| 字段 | 说明 |
|------|------|
| field | 字段名 |
| label | 标题 |
| width | 宽度 |
| align | 对齐方式 |
| showInList | 是否显示 |
| showInSearch | 是否可搜索 |
| sortable | 是否可排序 |

**特性：**
- 支持"从表加载"功能，自动读取数据库字段
- 可独立配置搜索字段（不在列表中显示的搜索条件）

### 5.2 搜索条件配置

- 从列表列中标记 `showInSearch` 的字段自动生成
- 支持添加独立搜索字段（不显示在列表中）
- 可配置搜索组件类型

### 5.3 操作按钮配置

| 按钮 | 说明 |
|------|------|
| create | 新建 |
| open | 打开 |
| copy | 复制 |
| delete | 删除 |
| cancelEffective | 申请撤销 |

每个按钮可配置：
- `visible` - 是否显示
- `permission` - 权限标识

---

## 六、SQL 可视化构建器（SqlBuilder）

### 6.1 核心功能

| 功能 | 组件 | 说明 |
|------|------|------|
| WHERE 条件 | WhereBuilder | 13种操作符 |
| ORDER BY | OrderBuilder | 支持拖拽排序 |
| GROUP BY | GroupBuilder | 含HAVING子句 |
| JOIN 关联 | JoinBuilder | 4种JOIN类型 |

### 6.2 WHERE 操作符

| 操作符 | 说明 |
|--------|------|
| `=` | 等于 |
| `!=` | 不等于 |
| `>` | 大于 |
| `>=` | 大于等于 |
| `<` | 小于 |
| `<=` | 小于等于 |
| `LIKE` | 模糊匹配 |
| `NOT LIKE` | 不匹配 |
| `IN` | 在列表中 |
| `NOT IN` | 不在列表中 |
| `BETWEEN` | 范围 |
| `IS NULL` | 为空 |
| `IS NOT NULL` | 不为空 |

### 6.3 JOIN 类型

- INNER JOIN
- LEFT JOIN
- RIGHT JOIN
- FULL JOIN

---

## 七、生命周期钩子（CodeEditor）

### 7.1 钩子类型

| 钩子 | 触发时机 | 参数 |
|------|---------|------|
| beforeLoad | 加载前 | params（查询参数） |
| afterLoad | 加载后 | data（返回数据） |
| beforeSave | 保存前 | formData（表单数据） |
| afterSave | 保存后 | result（保存结果） |
| fieldChange | 字段变化 | field, value, formData |

### 7.2 代码编辑器功能

- **语法高亮**：JavaScript/SQL/JSON
- **智能补全**：40+ 个提示
- **代码片段**：20+ 个片段
- **实时校验**
- **代码格式化**
- **主题切换**

---

## 八、布局配置

### 8.1 表单布局

| 参数 | 说明 | 选项 |
|------|------|------|
| columns | 表单列数 | 1/2/3/4 |
| labelPlacement | 标签位置 | left/top |
| labelWidth | 标签宽度 | 60-200px |
| gutter | 字段间距 | 8-48px |

---

## 九、版本管理（VersionManager）

### 9.1 核心功能

| 功能 | 说明 |
|------|------|
| 自动版本号 | 自动生成版本号 |
| 版本历史 | 时间轴展示 |
| 版本对比 | 智能差异对比 |
| 一键回滚 | 恢复到历史版本 |
| 搜索过滤 | 版本搜索 |
| 导入导出 | Markdown报告 |

---

## 十、配置测试工具（ConfigTester）

### 10.1 核心功能

| 功能 | 说明 |
|------|------|
| 智能数据生成 | 自动生成测试数据 |
| 步骤执行 | 可视化步骤执行 |
| 日志收集 | 实时日志 |
| 错误分析 | 智能错误分析 |
| 修复建议 | 提供修复示例 |
| 测试报告 | Markdown导出 |

---

## 十一、组件库统计

| 模块 | 组件数 | 代码行数 |
|------|--------|---------|
| CodeEditor | 1 | 1350+ |
| SqlBuilder | 4 | 2480+ |
| FieldDesigner | 3 | 1900+ |
| ConfigTester | 3 | 2030+ |
| VersionManager | 2 | 1530+ |
| **总计** | **27** | **9290+** |

---

## 十二、CM-Lowcode 待增强功能

基于 MG-A 系统的功能，建议 CM-Lowcode 增强以下功能：

### 12.1 字段属性增强（FieldProperties）

| 优先级 | 功能 | 说明 |
|--------|------|------|
| **高** | 默认值类型 | fixed/dynamic/expression 三种模式 |
| **高** | 字段联动 | linkTarget/linkProperty/linkUrl |
| **高** | 公式计算 | formula 字段间计算 |
| **中** | 合计公式 | summaryFormula (SUM/AVG/COUNT/MAX/MIN) |
| **中** | 样式设置 | 对齐、颜色、自定义CSS |
| **中** | 标题提示 | headerTooltip 悬浮提示 |
| **中** | 明细汇总 | detailTable/detailField 列表页汇总 |
| **低** | 高级选项 | autoCopyMode/dragCopy/keepHistory |
| **低** | 小数位数 | decimalPlaces 数字格式化 |

### 12.2 联动规则设计器（LinkageRuleDesigner）

| 规则类型 | 说明 |
|----------|------|
| **visibility** | 显隐控制：根据条件显示/隐藏目标字段 |
| **value** | 值联动：从选项属性/API/固定值 赋值目标字段 |
| **formula** | 计算公式：字段间计算并赋值 |
| **cascade** | 级联选择：联动加载下级选项 |
| **disabled** | 禁用控制：根据条件禁用/启用目标字段 |

### 12.3 主表Tab管理（MasterTabManager）

- [ ] 启用多Tab布局开关
- [ ] Tab拖拽排序
- [ ] Tab属性配置（name/key）
- [ ] Tab与模块关联

### 12.4 明细表Tab设计（DetailTabDesigner）

- [ ] 多明细表Tab支持
- [ ] 每个Tab独立字段设计器
- [ ] Tab关联的表名配置
- [ ] Tab的API路径配置

### 12.5 工作台设计器（WorkbenchDesigner）

| Tab | 功能 |
|-----|------|
| 基本信息 | 提示语、布局配置 |
| 数据源 | SQL配置、分页大小 |
| 查询条件 | 查询字段、展开收起 |
| 表格列 | 列配置、合计行 |
| 操作按钮 | 批量操作、权限、确认弹窗 |
| JSON预览 | 实时配置预览 |

### 12.6 高级表单组件

| 组件 | 说明 |
|------|------|
| **RichTextEditor** | 富文本编辑器 |
| **SignaturePad** | 电子签名 |
| **LocationPicker** | 地理位置选择 |
| **UserSelector** | 人员选择器 |
| **SubTable** | 子表/明细嵌套 |
| **FormulaField** | 公式计算字段 |
| **DataReference** | 数据引用 |

### 12.7 功能组件增强

| 优先级 | 功能 | 说明 |
|--------|------|------|
| **高** | SQL可视化构建器 | WHERE/ORDER/GROUP/JOIN |
| **高** | 智能代码编辑器 | Monaco + 代码片段 + 补全 |
| **中** | 版本管理与对比 | 历史、对比、回滚 |
| **中** | 配置测试工具 | 数据生成、步骤执行、错误分析 |
| **低** | 字段模板库 | 预设字段配置模板 |

### 12.8 体验优化

| 优先级 | 功能 | 说明 |
|--------|------|------|
| **高** | 自动保存 | 定时自动保存草稿 |
| **高** | 从数据库加载字段 | 自动读取表结构 |
| **高** | 字段同步到数据库 | 自动创建数据库字段 |
| **中** | 导入/导出配置 | JSON导入导出 |
| **中** | 实时预览 | 表单/列表预览 |
| **低** | 拼音自动生成 | 中文标签自动生成字段名 |

### 12.9 按钮配置增强

| 功能 | 说明 |
|------|------|
| 预设按钮 | 快速添加常用按钮模板 |
| 内置操作 | 预定义的操作类型 |
| 选择限制 | minSelection/maxSelection |
| 确认弹窗 | confirm.title/content |
| 显示数量 | showCount 显示选中数量 |
| 操作后刷新 | refreshAfterSuccess |

---

## 十三、实施建议

### 第一阶段（基础增强）
1. 字段属性增强（默认值、联动、公式）
2. 从数据库加载字段
3. 自动保存功能

### 第二阶段（核心功能）
1. 联动规则设计器
2. SQL可视化构建器
3. 主表/明细表Tab管理

### 第三阶段（高级功能）
1. 智能代码编辑器
2. 版本管理与对比
3. 工作台设计器

### 第四阶段（体验优化）
1. 配置测试工具
2. 高级表单组件
3. 字段模板库

---

*文档生成时间：2025-01-19*
*参考来源：MG-A (magic-boot-naive) v1.0.0*
