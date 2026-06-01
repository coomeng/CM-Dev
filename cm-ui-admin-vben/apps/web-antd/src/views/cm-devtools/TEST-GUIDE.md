# CME 组件迁移测试文档

> 本文档用于指导 MG-A → CME 迁移组件的功能测试
> 迁移内容：从 Naive UI → Ant Design Vue，从 Magic-API → 标准 Java

---

## 📋 测试概览

| 模块 | 组件数量 | 优先级 | 状态 |
|------|---------|--------|------|
| CodeEditor | 1 | 高 | 待测试 |
| SQL Builder | 5 | 高 | 待测试 |
| Config Tester | 1 | 中 | 待测试 |
| Version Manager | 1 | 中 | 待测试 |
| Field Designer | 1 | 中 | 待测试 |
| 动态页面组件 | 3 | 高 | 待测试 |

---

## 1️⃣ CodeEditor 组件测试

### 测试入口
`/cm-devtools/code-editor`

### 测试项

#### 1.1 基础编辑功能
- [ ✅ ] Monaco Editor 正常加载
- [ ✅ ] 代码高亮显示正常 (JavaScript/SQL)
- [ ✅ ] 代码折叠功能
- [ ✅ ] 行号显示
- [ ✅ ] 代码缩进

#### 1.2 钩子代码编辑
- [ ] beforeLoad 钩子编辑
- [ ] afterLoad 钩子编辑  
- [ ] beforeSave 钩子编辑
- [ ] afterSave 钩子编辑
- [ ] fieldChange 钩子编辑

#### 1.3 智能提示功能
- [ ] 输入 `db.` 后显示数据库相关提示
- [ ] 输入 `row.` 后显示行数据提示
- [ ] 输入 `this.` 后显示上下文提示
- [ ] 输入 `console.` 后显示日志方法提示
- [ ] 通用 JavaScript 关键字提示

#### 1.4 代码片段
- [ ] 快速插入 try-catch 代码块
- [ ] 快速插入 if-else 代码块
- [ ] 快速插入 for 循环
- [ ] 快速插入 async/await 代码

---

## 2️⃣ SQL Builder 组件测试

### 测试入口
`/cm-devtools/sql-builder`

### 测试项

#### 2.1 主表配置
- [ ] 选择主表
- [ ] 设置表别名
- [ ] 表名自动补全

#### 2.2 字段选择
- [ ] 添加字段
- [ ] 删除字段
- [ ] 拖拽排序字段
- [ ] 设置字段别名
- [ ] 聚合函数 (COUNT, SUM, AVG, MAX, MIN)

#### 2.3 WHERE 条件构建器
- [ ] 添加条件
- [ ] 选择字段
- [ ] 选择操作符 (=, !=, >, <, LIKE, IN, BETWEEN 等)
- [ ] 设置条件值
- [ ] 条件逻辑 (AND/OR)
- [ ] 条件分组
- [ ] 删除条件

#### 2.4 ORDER BY 排序构建器
- [ ] 添加排序字段
- [ ] 选择升序/降序
- [ ] 拖拽调整排序优先级
- [ ] 删除排序字段

#### 2.5 GROUP BY 分组构建器
- [ ] 添加分组字段
- [ ] 设置 HAVING 条件
- [ ] 删除分组字段

#### 2.6 JOIN 连接构建器
- [ ] 添加 JOIN 表
- [ ] 选择 JOIN 类型 (INNER, LEFT, RIGHT, FULL)
- [ ] 设置 ON 条件
- [ ] 删除 JOIN

#### 2.7 SQL 预览
- [ ] 实时生成 SQL 语句
- [ ] SQL 格式化显示
- [ ] 复制 SQL 功能

---

## 3️⃣ Config Tester 组件测试

### 测试入口
`/cm-devtools/config-tester`

### 测试项

#### 3.1 配置加载
- [ ] 加载演示配置
- [ ] 手动输入配置 JSON
- [ ] 配置验证

#### 3.2 测试执行
- [ ] 单步执行测试
- [ ] 一键执行所有测试
- [ ] 查看执行日志
- [ ] 查看执行耗时

#### 3.3 测试步骤
- [ ] beforeLoad 钩子测试
- [ ] 数据加载测试
- [ ] afterLoad 钩子测试
- [ ] 数据渲染测试
- [ ] beforeSave 钩子测试
- [ ] 数据保存测试
- [ ] afterSave 钩子测试

#### 3.4 结果展示
- [ ] 成功/失败状态显示
- [ ] 错误信息展示
- [ ] 测试报告生成

---

## 4️⃣ Version Manager 组件测试

### 测试入口
`/cm-devtools/version-manager`

### 测试项

#### 4.1 版本创建
- [ ] 创建新版本
- [ ] 设置版本号 (语义化版本)
- [ ] 添加版本描述
- [ ] 版本号格式验证

#### 4.2 版本列表
- [ ] 版本列表显示
- [ ] 版本排序 (时间/版本号)
- [ ] 版本搜索/筛选

#### 4.3 版本操作
- [ ] 查看版本详情
- [ ] 版本回滚
- [ ] 版本对比 (Diff)
- [ ] 删除版本

#### 4.4 变更记录
- [ ] 字段变更追踪
- [ ] 配置变更追踪
- [ ] 变更日志展示

---

## 5️⃣ Field Designer 组件测试

### 测试项

#### 5.1 字段库
- [ ] 基础字段类型显示
  - [ ] 单行文本 (Input)
  - [ ] 多行文本 (Textarea)
  - [ ] 数字输入 (InputNumber)
  - [ ] 下拉选择 (Select)
  - [ ] 日期选择 (DatePicker)
  - [ ] 时间选择 (TimePicker)
  - [ ] 开关 (Switch)
  - [ ] 复选框 (Checkbox)
  - [ ] 单选框 (Radio)

#### 5.2 设计画布
- [ ] 拖拽添加字段
- [ ] 点击添加字段
- [ ] 字段排序
- [ ] 字段删除
- [ ] 字段选中高亮

#### 5.3 属性面板
- [ ] 字段名设置
- [ ] 标签设置
- [ ] 栅格宽度设置
- [ ] 必填项设置
- [ ] 只读设置
- [ ] 隐藏设置
- [ ] 组件属性配置

#### 5.4 导入导出
- [ ] 导出字段配置 JSON
- [ ] 导入字段配置 JSON
- [ ] 配置格式验证

#### 5.5 预览功能
- [ ] 预览模式切换
- [ ] 字段渲染预览
- [ ] 表单布局预览

---

## 6️⃣ 动态页面组件测试

### 6.1 DynamicListPage 列表页

#### 测试项
- [ ] 配置加载
- [ ] 查询表单渲染
- [ ] 查询条件提交
- [ ] 重置查询条件
- [ ] 表格列渲染
- [ ] 数据加载
- [ ] 分页功能
- [ ] 行选择功能
- [ ] 工具栏按钮
- [ ] 新增操作
- [ ] 编辑操作
- [ ] 删除操作
- [ ] 批量操作

### 6.2 DynamicFormPage 表单页

#### 测试项
- [ ] 配置加载
- [ ] 表单项渲染
- [ ] 数据回显
- [ ] 表单验证
- [ ] 保存功能
- [ ] 取消功能
- [ ] 重置功能
- [ ] 加载状态显示

### 6.3 DynamicWorkbenchPage 工作台页

#### 测试项
- [ ] 配置加载
- [ ] 列表区域渲染
- [ ] 表单区域渲染
- [ ] 列表-表单联动
- [ ] 新增记录
- [ ] 编辑记录
- [ ] 删除记录
- [ ] 抽屉/弹窗表单

---

## 7️⃣ 后端 Java API 测试 (Magic-API → 标准 Java)

> **重要**: 此部分是将原 Magic-API 实现迁移为标准 Java Spring Boot 实现
> 模块路径: `cm-vue-pro/cm-module-lowcode/`

### 7.1 配置管理 API (`LowcodeConfigController`)

**接口基础路径**: `/cm-lowcode/config`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| POST | `/page` | 分页查询配置列表 | `lowcode:config:query` |
| GET | `/get?id={id}` | 获取配置详情 | `lowcode:config:query` |
| POST | `/save` | 创建/更新配置 | `lowcode:config:create` |
| DELETE | `/delete?id={id}` | 删除配置 | `lowcode:config:delete` |
| POST | `/publish` | 发布配置 | `lowcode:config:update` |
| POST | `/disable` | 停用配置 | `lowcode:config:update` |
| GET | `/version/list?configId={id}` | 获取版本列表 | `lowcode:config:query` |
| POST | `/version/rollback` | 回滚版本 | `lowcode:config:update` |
| POST | `/copy` | 复制配置 | `lowcode:config:create` |

#### 测试项
- [ ] 配置分页查询
- [ ] 配置详情获取
- [ ] 创建新配置
- [ ] 更新现有配置
- [ ] 删除配置
- [ ] 发布配置 (状态变更)
- [ ] 停用配置
- [ ] 版本列表查询
- [ ] 版本回滚
- [ ] 配置复制

### 7.2 动态 API (`LowcodeDynamicApiController`)

**接口基础路径**: `/lowcode/api/{configCode}`

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/{configCode}/page` | 分页查询数据 |
| GET | `/{configCode}/get/{id}` | 获取单条数据 |
| POST | `/{configCode}/save` | 保存数据 (新增/更新) |
| DELETE | `/{configCode}/delete/{id}` | 删除单条数据 |
| DELETE | `/{configCode}/delete` | 批量删除数据 |

#### 测试项
- [ ] 动态分页查询
  - [ ] 无条件查询
  - [ ] 带查询条件
  - [ ] 分页参数 (pageNo, pageSize)
  - [ ] 排序参数
- [ ] 获取单条数据详情
- [ ] 新增数据
- [ ] 更新数据 (带ID)
- [ ] 删除单条数据
- [ ] 批量删除数据

### 7.3 Schema 解析引擎测试

**核心类**: `SchemaParser`, `DynamicSqlExecutor`

#### 测试项
- [ ] PageSchema 解析
  - [ ] masterTable 解析
  - [ ] table 配置解析
  - [ ] form 配置解析
  - [ ] query 配置解析
- [ ] SQL 动态生成
  - [ ] SELECT 语句生成
  - [ ] INSERT 语句生成
  - [ ] UPDATE 语句生成
  - [ ] DELETE 语句生成
- [ ] 条件构建
  - [ ] WHERE 条件拼接
  - [ ] ORDER BY 排序
  - [ ] 分页 LIMIT

### 7.4 数据库表结构

```sql
-- 低代码配置表
CREATE TABLE lowcode_config (
  id BIGINT PRIMARY KEY,
  code VARCHAR(100) UNIQUE,    -- 配置编码
  name VARCHAR(200),           -- 配置名称
  type TINYINT,                -- 配置类型
  schema_json TEXT,            -- Schema JSON
  status TINYINT DEFAULT 0,    -- 状态 (0草稿 1已发布)
  version INT DEFAULT 1,       -- 当前版本
  remark VARCHAR(500),
  creator VARCHAR(64),
  create_time DATETIME,
  updater VARCHAR(64),
  update_time DATETIME,
  deleted BIT DEFAULT 0
);

-- 低代码配置版本表
CREATE TABLE lowcode_config_version (
  id BIGINT PRIMARY KEY,
  config_id BIGINT,            -- 关联配置ID
  version INT,                 -- 版本号
  schema_json TEXT,            -- Schema 快照
  remark VARCHAR(500),
  creator VARCHAR(64),
  create_time DATETIME
);
```

#### 数据库测试项
- [ ] 表结构正确创建
- [ ] 配置 CRUD 操作
- [ ] 版本记录自动创建
- [ ] 软删除功能
- [ ] 唯一性约束 (code)

### 7.5 与 Magic-API 对比验证

| 功能点 | Magic-API 实现 | Java 实现 | 验证状态 |
|--------|---------------|-----------|---------|
| 配置分页查询 | `/cm-lowcode/config/page` | `/cm-lowcode/config/page` | [ ] |
| 配置详情 | `/cm-lowcode/config/get` | `/cm-lowcode/config/get` | [ ] |
| 配置保存 | `/cm-lowcode/config/save` | `/cm-lowcode/config/save` | [ ] |
| 配置删除 | `/cm-lowcode/config/delete` | `/cm-lowcode/config/delete` | [ ] |
| 动态分页 | `/lowcode/api/{code}/page` | `/lowcode/api/{code}/page` | [ ] |
| 动态获取 | `/lowcode/api/{code}/get/{id}` | `/lowcode/api/{code}/get/{id}` | [ ] |
| 动态保存 | `/lowcode/api/{code}/save` | `/lowcode/api/{code}/save` | [ ] |
| 动态删除 | `/lowcode/api/{code}/delete/{id}` | `/lowcode/api/{code}/delete/{id}` | [ ] |

### 7.6 后端代码结构

```
cm-module-lowcode/
├── controller/admin/
│   ├── LowcodeConfigController.java      -- 配置管理
│   ├── LowcodeDynamicApiController.java  -- 动态API
│   └── vo/                               -- 请求/响应VO
├── dal/
│   ├── dataobject/
│   │   ├── LowcodeConfigDO.java
│   │   └── LowcodeConfigVersionDO.java
│   └── mysql/
│       ├── LowcodeConfigMapper.java
│       └── LowcodeConfigVersionMapper.java
├── engine/
│   ├── executor/
│   │   └── DynamicSqlExecutor.java       -- SQL执行器
│   └── schema/
│       ├── SchemaParser.java             -- Schema解析
│       └── model/                        -- Schema模型
│           ├── PageSchema.java
│           ├── TableSchema.java
│           ├── FormSchema.java
│           └── QuerySchema.java
├── enums/
│   └── ErrorCodeConstants.java
└── service/
    ├── LowcodeConfigService.java
    └── impl/LowcodeConfigServiceImpl.java
```

---

## 8️⃣ 通用测试检查项

### 8.1 UI 一致性
- [ ] 组件风格统一 (Ant Design Vue)
- [ ] 按钮间距一致 (8px)
- [ ] 表单标签对齐
- [ ] 响应式布局

### 8.2 交互体验
- [ ] 加载状态显示
- [ ] 操作成功提示
- [ ] 错误信息提示
- [ ] 确认弹窗

### 8.3 数据处理
- [ ] 表单数据双向绑定
- [ ] 数据验证
- [ ] 空数据处理
- [ ] 异常数据处理

### 8.4 性能
- [ ] 首次加载时间
- [ ] 数据渲染性能
- [ ] 大数据量处理

---

## 📝 测试记录模板

### 测试信息
- **测试人员**: 
- **测试日期**: 
- **测试环境**: 

### 问题记录

| 序号 | 模块 | 问题描述 | 严重程度 | 状态 |
|------|------|---------|---------|------|
| 1 | | | | |
| 2 | | | | |

### 测试结论
- [ ] 全部通过
- [ ] 存在问题待修复
- [ ] 需要重新测试

---

## 🔗 相关资源

- **MG-A 源代码**: `/Users/apple/Documents/Dev-ing/MG-A/magic-boot-naive/src/components/enhanced-config/`
- **CME 迁移代码**: `/Users/apple/Documents/Dev-ing/CME/cm-ui-admin-vben/apps/web-antd/src/components/enhanced-config/`
- **动态页面组件**: `/Users/apple/Documents/Dev-ing/CME/cm-ui-admin-vben/apps/web-antd/src/components/bill/`
- **开发工具页面**: `/Users/apple/Documents/Dev-ing/CME/cm-ui-admin-vben/apps/web-antd/src/views/cm-devtools/`
