# 智能运维模块设计方案

## 1. 背景与目标

基于原项目《智能运维模块使用手册》，使用新框架（Next.js 16.2.3 + React 19.2.4 + TypeScript 5 + Tailwind CSS v4 + shadcn/ui）重新实现智能运维模块，包含前端界面和后端 API。

## 2. 路由结构

| 原手册模块 | 新路由 | 说明 |
|-----------|--------|------|
| 运维配置 | `/home/smartops/config` | 新增，4个Tab完整实现 |
| 运维推送-操作者 | `/home/smartops/push/operator` | 作为 push 子路由 |
| 运维推送-维护者 | `/home/smartops/push/maintainer` | 作为 push 子路由 |
| 运维推送-检测者 | `/home/smartops/push/inspector` | 作为 push 子路由 |
| 全表搜索填写 | `/home/smartops/search-fill` | 已有占位，完整实现 |
| 全表历史记录 | `/home/smartops/history` | 已有占位，完整实现 |
| 备件领用 | `/home/smartops/inventory` | 已有占位，完整实现 |
| 领用记录 | `/home/smartops/in-out` | 已有占位，完整实现 |

## 3. 数据库设计

### 3.1 新建 schema-offline.sql

```sql
-- 部件信息表
CREATE TABLE IF NOT EXISTS offline_parts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partName TEXT NOT NULL UNIQUE,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 配置项目表（基本信息 + 运维信息）
CREATE TABLE IF NOT EXISTS offline_config_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partId INTEGER NOT NULL,
  itemName TEXT NOT NULL,
  dataType TEXT NOT NULL, -- 数字量/字符串/布尔量
  dataUnit TEXT,
  initialValue TEXT,
  remark TEXT,
  category TEXT NOT NULL, -- basic/maintenance
  operationRole TEXT, -- 操作者/维护者/检测者/管理者（运维信息）
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (partId) REFERENCES offline_parts(id)
);

-- 运维策略表（数字量阈值区间策略）
CREATE TABLE IF NOT EXISTS offline_maintenance_strategy (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  configItemId INTEGER NOT NULL,
  threshold REAL NOT NULL, -- 阈值
  frequencyDays INTEGER NOT NULL, -- 检查频次(天)
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (configItemId) REFERENCES offline_config_items(id)
);

-- 备件信息表
CREATE TABLE IF NOT EXISTS offline_spare_parts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partId INTEGER NOT NULL,
  itemName TEXT NOT NULL, -- 备件名称
  model TEXT,
  spec TEXT, -- 指标
  brand TEXT,
  quantity INTEGER DEFAULT 0,
  price REAL DEFAULT 0,
  cycleDays INTEGER DEFAULT 0,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (partId) REFERENCES offline_parts(id)
);

-- 运维数据记录表
CREATE TABLE IF NOT EXISTS offline_data_record (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partId INTEGER NOT NULL,
  itemId INTEGER NOT NULL,
  recordValue TEXT NOT NULL,
  recordTime DATETIME DEFAULT CURRENT_TIMESTAMP,
  recordUserId INTEGER NOT NULL,
  recordUserName TEXT NOT NULL,
  recordDepartment TEXT NOT NULL,
  operationRole TEXT NOT NULL,
  remark TEXT,
  FOREIGN KEY (partId) REFERENCES offline_parts(id),
  FOREIGN KEY (itemId) REFERENCES offline_config_items(id),
  FOREIGN KEY (recordUserId) REFERENCES user_info(id)
);

-- 备件领用记录表
CREATE TABLE IF NOT EXISTS offline_spare_record (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partId INTEGER NOT NULL,
  spareId INTEGER NOT NULL,
  recordTime DATETIME DEFAULT CURRENT_TIMESTAMP,
  recordUserId INTEGER NOT NULL,
  recordUserName TEXT NOT NULL,
  recordDepartment TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  FOREIGN KEY (partId) REFERENCES offline_parts(id),
  FOREIGN KEY (spareId) REFERENCES offline_spare_parts(id),
  FOREIGN KEY (recordUserId) REFERENCES user_info(id)
);
```

## 4. API 设计

| 方法 | 路径 | 说明 |
|------|------|------|
| GET/POST | `/api/offline/parts` | 部件列表/新增 |
| GET/PUT/DELETE | `/api/offline/parts/[id]` | 部件详情/更新/删除 |
| GET/POST | `/api/offline/config-items` | 配置项目列表/新增 |
| PUT | `/api/offline/config-items/[id]` | 更新配置项目 |
| DELETE | `/api/offline/config-items/[id]` | 删除配置项目 |
| GET/POST | `/api/offline/strategies` | 运维策略列表/新增 |
| DELETE | `/api/offline/strategies/[id]` | 删除策略 |
| GET/POST | `/api/offline/spare-parts` | 备件列表/新增 |
| PUT | `/api/offline/spare-parts/[id]` | 更新备件信息 |
| DELETE | `/api/offline/spare-parts/[id]` | 删除备件 |
| GET/POST | `/api/offline/records` | 运维记录列表/新增 |
| GET | `/api/offline/spare-records` | 备件领用记录列表 |
| POST | `/api/offline/spare-records` | 新增领用记录（扣减库存） |
| GET | `/api/offline/push` | 获取推送列表（按角色） |

## 5. 页面详细设计

### 5.1 运维配置 `/home/smartops/config`

**功能**：配置部件的基础信息、运维检测项和备件信息

**结构**：
- 顶部：部件名称选择器（下拉选择已有部件或输入新部件名称创建）
- 4个Tab：基本信息 / 运维信息 / 备件信息 / 导入导出

**Tab1 基本信息**：
| 字段 | 说明 |
|------|------|
| 项目名称 | 数据项的名称 |
| 数据类别 | 数字量 / 字符串 / 布尔量 |
| 数据单位 | 可选单位 |
| 初始值 | 默认值 |
| 备注信息 | 额外说明 |

**Tab2 运维信息**：
| 字段 | 说明 |
|------|------|
| 项目名称 | 检测项名称 |
| 数据类别 | 数字量 / 布尔量 |
| 数据单位 | 数据单位 |
| 操作角色 | 操作者 / 维护者 / 检测者 / 管理者 |
| 初始值 | 默认值 |
| 运维策略配置 | 阈值区间配置（仅数字量） |

**运维策略配置**（数字量）：
- 多个阈值区间：`≤阈值` → `检查频次(天)`
- 布尔量：true时频次 / false时频次

**Tab3 备件信息**：
| 字段 | 说明 |
|------|------|
| 项目名称 | 备件名称 |
| 型号 | 备件型号 |
| 指标 | 规格指标 |
| 品牌 | 备件品牌 |
| 数量(件) | 库存数量 |
| 价格(元) | 单价 |
| 周期(天) | 更换周期 |

**Tab4 导入导出**：
- 导出：将当前部件配置导出为 JSON
- 导入：将 JSON 配置导入覆盖

### 5.2 运维推送 `/home/smartops/push/[role]`

**功能**：按角色推送待填写的运维检测项

**逻辑**：
1. 进入页面自动获取该角色待填写列表
2. 根据运维策略计算是否应该推送（超过策略天数则推送）
3. 点击"记录"弹出对话框填写
4. 提交后从推送列表移除

**列表信息**：部件名称、项目名称、展开行显示数据类型/单位/用户/部门/距上次记录天数/上次结果

### 5.3 全表搜索填写 `/home/smartops/search-fill`

**功能**：手动选择部件和项目后填写检测数据

**逻辑**：
1. 级联选择器：部件名称 → 项目名称（仅运维信息Tab中的检测项）
2. 自动填充：记录人、记录者类别、记录部门、记录时间
3. 根据数据类型显示：数字量输入框 / 布尔量开关
4. 填写备注后提交

### 5.4 全表历史记录 `/home/smartops/history`

**功能**：查询历史运维/检测记录

**筛选条件**：部件名称、项目名称、记录人、记录部门、记录日期范围（默认近1年）

**表格列**：部件名称、项目名称、记录时间、记录人、记录部门、记录结果、数据单位、备注

**分页**：每页 14/28/50/100 条

### 5.5 备件领用 `/home/smartops/inventory`

**功能**：申请领用备品备件

**逻辑**：
1. 级联选择器：部件名称 → 备件名称（仅运维配置中配置过的备件）
2. 显示备件详细信息
3. 库存 > 0 时"领用"按钮可用
4. 点击领用：库存自动-1，记录领用日志
5. 库存为0时提示"请尽快补充备件"

### 5.6 领用记录 `/home/smartops/in-out`

**功能**：查询备件领用历史

**筛选条件**：部件名称、项目名称、记录人、记录部门、记录日期

**表格列**：部件名称、备件名称、记录时间、记录人、记录部门、型号、品牌、指标、数量、价格、周期

## 6. 开发顺序

1. **schema-offline.sql** — 创建数据库表
2. **后端 API** — 实现所有接口
3. **运维配置页面** — `/home/smartops/config`
4. **全表搜索填写/历史记录** — `/home/smartops/search-fill`, `/home/smartops/history`
5. **运维推送** — `/home/smartops/push/operator|maintainer|inspector`
6. **备件领用/记录** — `/home/smartops/inventory`, `/home/smartops/in-out`

## 7. 技术要点

- 使用现有 shadcn/ui 组件（Card, Table, Dialog, Tabs, Select, Input, Button, Switch）
- 支持 light/dark 主题切换
- 运维推送根据策略自动计算推送条件
- 部件名称选择使用级联选择器逻辑
- 遵循项目代码规范（中文注释、模块化开发）