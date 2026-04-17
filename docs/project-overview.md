# 机床感知调控系统 - 项目全景文档

> 本文档记录项目的完整技术架构、模块状态、API 清单及目录结构。开发前请先阅读本文件和根目录的 `CLAUDE.md`。

---

## 1. 项目基本信息

| 项 | 内容 |
|----|------|
| 项目名称 | machine_monitor_system |
| 技术栈 | Next.js 16.2.3 + React 19.2.4 + TypeScript 5 |
| 渲染模式 | 客户端渲染 (CSR)，暂不涉及 SSR |
| 数据库 | SQLite + better-sqlite3 |
| 认证方式 | JWT (jsonwebtoken) + bcrypt |
| 测试框架 | Playwright |

---

## 2. 已完成模块

### 模块 1：用户认证模块
- **登录页** (`/login`)：现代化毛玻璃卡片设计，支持主题切换
- **注册页** (`/register`)：管理员预验证流程（两阶段：验证管理员身份 → 填写新用户信息）
- **首页/仪表盘** (`/home`)：登录后欢迎页，展示用户信息卡片与系统状态

### 模块 2：主布局系统
- **MainLayout** (`app/components/main-layout.tsx`)：顶部导航栏 + 可折叠侧边栏 + 工作区
- 顶部一级菜单：智能运维 / 设备管理 / 系统管理（根据用户权限动态显示）
- 侧边栏二级/三级菜单根据角色动态过滤，支持展开/折叠
- 右侧显示部门、角色信息及退出按钮

### 模块 3：用户管理模块
- **页面**：`/home/system/users`（仅管理者可访问）
- **功能**：用户列表（分页）、按用户名/角色搜索、新增、编辑（含密码修改）、删除
- **权限控制**：`usePermissionCheck` hook 检查用户是否有权访问该路径

### 模块 4：角色权限配置模块
- **页面**：`/home/system/roles`（仅管理者可访问）
- **功能**：
  - **模块视角**：树形结构展示，按模块勾选允许的角色，支持父子联动
  - **角色视角**：卡片形式展示每个角色可访问的模块，支持添加/移除模块权限
  - 数据持久化到 `menu_permissions` 表

### 模块 5：智能运维模块（完整功能）

#### 5.1 运维配置 (`/home/smartops/config`)
- **功能**：配置部件的运维参数，包含三个子模块：
  - **基本信息**：部件的数据项配置（名称、数据类型、单位、初始值、备注）
  - **运维信息**：运维策略配置，支持数字量（阈值区间）和布尔量两种类型
  - **备件信息**：备件清单管理（名称、型号、指标、品牌、数量、价格、周期）
- **特性**：
  - 支持部件的新建、删除、导出、导入
  - 支持配置项的增删改查
  - 支持运维策略的多阈值区间配置
  - ROOT用户可使用调试功能（重置记录时间）

#### 5.2 运维推送 (`/home/smartops/push/*`)
- **页面**：
  - `/home/smartops/push/operator` — 操作者推送表单
  - `/home/smartops/push/maintainer` — 维护者推送表单
  - `/home/smartops/push/inspector` — 检测者推送表单
- **功能**：根据运维策略和上次记录时间，自动计算需要推送的检测项
- **推送逻辑**：
  - 数字量：根据阈值区间判断，超过阈值按设定间隔推送
  - 布尔量：根据 true/false 状态按各自周期推送
  - 从未记录过的项目直接推送

#### 5.3 运维全表
- **页面**：
  - `/home/smartops/search-fill` — 全表搜索填写
  - `/home/smartops/history` — 全表历史记录

#### 5.4 备品备件
- **页面**：
  - `/home/smartops/inventory` — 库存管理
  - `/home/smartops/in-out` — 出入库记录

### 模块 6：设备管理模块
- **页面**：
  - `/home/equipment/ledger` — 设备台账
  - `/home/equipment/inspection/records` — 巡检记录
  - `/home/equipment/inspection/plan` — 巡检计划

### 模块 7：系统设置模块
- **页面**：
  - `/home/system/settings/basic` — 基础设置
  - `/home/system/settings/advanced` — 高级设置

---

## 3. API 接口清单

### 认证相关
| 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|
| POST | `/api/auth/login` | 否 | 用户登录，返回 token（带防暴力破解） |
| POST | `/api/auth/verify-admin` | 否 | 管理员验证（注册前置） |
| POST | `/api/auth/register` | 是 | 注册新用户（带密码强度验证） |
| GET | `/api/auth/me` | 是 | 获取当前用户信息 |

### 菜单与权限
| 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|
| GET | `/api/menu` | 是 | 获取动态菜单树和可访问路径 |
| GET | `/api/permissions` | 是 | 获取权限配置列表 |
| POST | `/api/permissions` | 是 | 保存权限配置（带父子关系验证） |
| PUT | `/api/permissions` | 是 | 初始化权限配置 |

### 用户管理
| 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|
| GET | `/api/users` | 是 | 用户列表（分页/搜索） |
| GET | `/api/users/[id]` | 是 | 用户详情 |
| PUT | `/api/users/[id]` | 是 | 更新用户（含密码修改） |
| DELETE | `/api/users/[id]` | 是 | 删除用户（防自删/防删最后管理员） |

### 设备管理
| 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|
| GET | `/api/equipment` | 是 | 设备列表 |

### 离线运维（智能运维核心）
| 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|
| GET | `/api/offline/parts` | 是 | 部件列表 |
| POST | `/api/offline/parts` | 是 | 创建部件 |
| GET | `/api/offline/parts/[id]` | 是 | 部件详情（含基本信息/运维信息/备件） |
| DELETE | `/api/offline/parts/[id]` | 是 | 删除部件（级联删除关联数据） |
| GET | `/api/offline/config-items` | 是 | 配置项列表 |
| POST | `/api/offline/config-items` | 是 | 创建配置项 |
| PUT | `/api/offline/config-items/[id]` | 是 | 更新配置项 |
| DELETE | `/api/offline/config-items/[id]` | 是 | 删除配置项 |
| GET | `/api/offline/strategies` | 是 | 运维策略列表 |
| POST | `/api/offline/strategies` | 是 | 创建运维策略 |
| PUT | `/api/offline/strategies/[id]` | 是 | 更新运维策略 |
| DELETE | `/api/offline/strategies/[id]` | 是 | 删除运维策略 |
| GET | `/api/offline/spare-parts` | 是 | 备件列表 |
| POST | `/api/offline/spare-parts` | 是 | 创建备件 |
| PUT | `/api/offline/spare-parts/[id]` | 是 | 更新备件 |
| DELETE | `/api/offline/spare-parts/[id]` | 是 | 删除备件 |
| GET | `/api/offline/records` | 是 | 运维记录列表 |
| POST | `/api/offline/records` | 是 | 创建运维记录 |
| PUT | `/api/offline/records/[id]` | 是 | 更新运维记录 |
| GET | `/api/offline/push` | 是 | 获取推送列表（按角色筛选） |
| GET | `/api/offline/spare-records` | 是 | 备件出入库记录 |

通用响应格式：

```typescript
// 成功
{ success: true, data: { ... }, message: "操作成功" }
// 失败
{ success: false, error: "错误信息", code: "ERROR_CODE" }
```

---

## 4. 数据库 Schema

### 核心表

**`user_info`** — 用户信息

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| userName | TEXT | 唯一用户名 |
| password | TEXT | bcrypt 加密密码 |
| role | TEXT | 角色（操作者/维护者/检测者/管理者） |
| department | TEXT | 部门 |
| createdAt | DATETIME | 创建时间 |
| updatedAt | DATETIME | 更新时间 |

**`menu_permissions`** — 菜单权限配置

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| moduleId | TEXT | 模块 ID |
| modulePath | TEXT | 模块路径（可选） |
| menuType | TEXT | 菜单类型（top/sidebar/submenu） |
| parentId | TEXT | 父菜单 ID |
| requiredRoles | TEXT | 允许角色（JSON 数组格式） |
| createdAt | DATETIME | 创建时间 |
| updatedAt | DATETIME | 更新时间 |

**`login_attempts`** — 登录尝试记录（防暴力破解）

| 字段 | 类型 | 说明 |
|------|------|------|
| userName | TEXT | 用户名（主键） |
| attempts | INTEGER | 失败尝试次数 |
| lastAttempt | DATETIME | 最后尝试时间 |
| lockedUntil | DATETIME | 锁定截止时间 |

### 运维模块表

**`offline_parts`** — 部件表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| partName | TEXT | 部件名称 |
| createdAt | DATETIME | 创建时间 |

**`offline_config_items`** — 配置项表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| partId | INTEGER | 关联部件 ID |
| itemName | TEXT | 项目名称 |
| dataType | TEXT | 数据类型（数字量/字符串/布尔量） |
| dataUnit | TEXT | 数据单位 |
| initialValue | TEXT | 初始值 |
| remark | TEXT | 备注 |
| category | TEXT | 类别（basic/maintenance） |
| operationRole | TEXT | 操作角色（操作者/维护者/检测者） |
| createdAt | DATETIME | 创建时间 |

**`offline_maintenance_strategy`** — 运维策略表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| configItemId | INTEGER | 关联配置项 ID |
| strategyType | TEXT | 策略类型（threshold/boolean） |
| threshold | REAL | 阈值（数字量用） |
| frequencyDays | INTEGER | 对应阈值的推送间隔 |
| defaultFrequencyDays | INTEGER | 默认间隔（超过最大阈值时用） |
| trueFrequencyDays | INTEGER | true状态间隔（布尔量用） |
| falseFrequencyDays | INTEGER | false状态间隔（布尔量用） |

**`offline_data_record`** — 运维记录表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| itemId | INTEGER | 关联配置项 ID |
| recordValue | TEXT | 记录值 |
| recordTime | DATETIME | 记录时间 |
| remark | TEXT | 备注 |
| createdBy | INTEGER | 记录人 ID |

**`offline_spare_parts`** — 备件表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| partId | INTEGER | 关联部件 ID |
| itemName | TEXT | 备件名称 |
| model | TEXT | 型号 |
| spec | TEXT | 规格 |
| brand | TEXT | 品牌 |
| quantity | INTEGER | 数量 |
| price | REAL | 价格 |
| cycleDays | INTEGER | 更换周期（天） |

**`offline_spare_record`** — 备件出入库记录

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| sparePartId | INTEGER | 关联备件 ID |
| type | TEXT | 类型（in/out） |
| quantity | INTEGER | 数量 |
| recordTime | DATETIME | 记录时间 |
| operator | TEXT | 操作人 |

### 增量 Schema 管理

自引入自动合并机制后，数据库 Schema 采用**增量开发 + 自动合并**模式：

1. **基础 Schema**：`schema.sql` 存放核心表（`user_info`、`menu_permissions`、`login_attempts` 等）
2. **增量 Schema**：每个新模块在项目根目录创建独立的 `schema-{模块名}.sql` 文件
3. **自动合并**：`scripts/consolidate-schema.ts` 会按文件名排序合并所有 `schema-*.sql`
4. **自动加载**：`npm run dev` / `npm run build` 启动前自动执行合并

### 初始数据

- **超级管理员**：用户名 `ROOT`，密码 `Abc1234567`，角色 `管理者`，部门 `系统内置`
- **默认权限配置**：由 `api/permissions` PUT 接口初始化

---

## 5. 认证与权限机制

### 认证流程
1. 用户登录 → `POST /api/auth/login` → 返回 JWT token
2. 前端将 token 存入 `localStorage`
3. 后续请求通过 `Authorization: Bearer <token>` 头携带 token
4. 用户信息通过 `GET /api/auth/me` 实时获取（不缓存）

### 安全机制
- **密码强度验证**：注册和修改密码时验证（至少6位，必须包含字母和数字）
- **防暴力破解**：连续5次登录失败后锁定账户30分钟
- **JWT Secret 检查**：启动时验证环境变量 `JWT_SECRET` 是否设置

### 权限控制
- **页面级**：`usePermissionCheck` hook 根据用户 `accessiblePaths` 检查当前路径是否有权访问
- **API 级**：每个需要鉴权的 API 通过 `verifyToken` 验证 token，并通过 `menu_permissions` 表动态检查角色权限
- **管理者**：拥有所有权限，不可修改

### 动态菜单
- 登录后通过 `GET /api/menu` 获取当前用户可访问的菜单树
- 菜单数据来源于 `menu_permissions` 表，模块名称和图标从静态配置合并

---

## 6. 主题系统

- 使用 `next-themes` 的 `ThemeProvider`
- 支持 light（默认）和 dark 两种主题
- 亮色主题：白色背景 + 灰色色调
- 暗色主题：`#0a0a1a` 深色背景 + 高对比度文字
- 主题切换按钮位于登录/注册页面右上角，以及主布局顶部导航栏

---

## 7. 项目目录结构

```
machine_monitor_system/
├── app/
│   ├── page.tsx                  # 根页（重定向 /login）
│   ├── layout.tsx                # 根布局（含 ThemeProvider + Geist 字体）
│   ├── globals.css               # Tailwind v4 全局样式（CSS-first 配置）
│   ├── login/page.tsx            # 登录页
│   ├── register/page.tsx         # 注册页（两阶段验证）
│   ├── home/page.tsx             # 仪表盘首页
│   ├── home/system/users/        # 用户管理页
│   ├── home/system/roles/       # 角色权限配置页
│   ├── home/system/settings/     # 系统设置页（基础/高级）
│   ├── home/smartops/            # 智能运维模块
│   │   ├── config/              # 运维配置（完整功能）
│   │   ├── push/               # 运维推送（operator/maintainer/inspector）
│   │   ├── search-fill/         # 全表搜索填写
│   │   ├── history/             # 全表历史记录
│   │   ├── inventory/           # 库存管理
│   │   └── in-out/             # 出入库记录
│   ├── home/equipment/          # 设备管理模块
│   │   ├── ledger/             # 设备台账
│   │   └── inspection/         # 设备巡检
│   │       ├── records/        # 巡检记录
│   │       └── plan/           # 巡检计划
│   ├── api/auth/                # 认证 API
│   │   ├── login/route.ts
│   │   ├── verify-admin/route.ts
│   │   ├── register/route.ts
│   │   └── me/route.ts
│   ├── api/users/               # 用户管理 API
│   │   ├── route.ts
│   │   └── [id]/route.ts
│   ├── api/permissions/route.ts  # 权限配置 API（GET/POST/PUT）
│   ├── api/menu/route.ts        # 动态菜单 API
│   ├── api/equipment/route.ts   # 设备管理 API
│   └── api/offline/            # 离线运维 API
│       ├── parts/route.ts      # 部件管理
│       ├── parts/[id]/route.ts
│       ├── config-items/route.ts # 配置项管理
│       ├── config-items/[id]/route.ts
│       ├── strategies/route.ts  # 运维策略管理
│       ├── strategies/[id]/route.ts
│       ├── spare-parts/route.ts # 备件管理
│       ├── spare-parts/[id]/route.ts
│       ├── records/route.ts    # 运维记录管理
│       ├── records/[id]/route.ts
│       ├── spare-records/route.ts # 备件出入库记录
│       └── push/route.ts        # 推送列表 API
│   ├── components/
│   │   ├── main-layout.tsx     # 主布局
│   │   └── theme-provider.tsx   # 主题提供者
│   ├── hooks/
│   │   ├── useAuth.ts           # 认证 hooks（login/logout/getCurrentUser/useAuth）
│   │   └── usePermission.ts     # 权限检查 hook
│   ├── lib/
│   │   ├── db.ts               # better-sqlite3 封装
│   │   └── auth.ts             # JWT + bcrypt 工具
│   └── config/
│       └── permissions.ts       # 静态权限配置系统
├── components/ui/               # shadcn/ui 组件
├── docs/
│   ├── dev-logs/               # 开发日志
│   ├── api/                    # 接口文档
│   ├── project-overview.md     # 本文档
│   └── module-development-guide.md # 新模块开发指南
├── scripts/
│   ├── consolidate-schema.ts  # Schema 合并脚本
│   ├── init-admin.ts          # 初始化管理员脚本
│   ├── init-test-users.ts     # 初始化测试用户脚本
│   ├── init-equipment-permissions.ts # 设备模块权限初始化
│   └── init-smartops-permissions.ts  # 智能运维权限初始化
├── schema.sql                  # 基础数据库 Schema
├── schema-equipment.sql        # 设备管理模块增量 Schema
├── schema-all.sql              # 合并后的完整 Schema（自动生成）
├── tailwind.config.ts
└── package.json
```

---

## 8. 环境变量

```bash
# .env.local
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=24h
DATABASE_URL=./data/database.sqlite
BCRYPT_SALT_ROUNDS=10
```

**重要**：`JWT_SECRET` 是必填环境变量，启动时会检查，未设置会导致应用无法启动。

---

## 9. 快速参考

### 常用命令

```bash
npm run dev        # 启动开发服务器
npm run build      # 构建生产版本
npm run lint       # ESLint 检查
npm run test:e2e   # 运行 Playwright E2E 测试
npm run consolidate # 手动合并 Schema
```

### 测试浏览器（Playwright）

```bash
# 截图示例
playwright-cli open http://localhost:3000/login --browser=chrome --headed
playwright-cli screenshot --filename=.playwright-cli/screenshots/login-light.png
```

---

## 10. 安全机制说明

| 机制 | 位置 | 说明 |
|------|------|------|
| 密码强度验证 | `api/auth/register` | 至少6位，必须包含字母和数字 |
| 防暴力破解 | `api/auth/login` + `login_attempts` 表 | 5次失败锁定30分钟 |
| JWT Secret 检查 | `lib/auth.ts` | 启动时验证环境变量 |
| 防自删除 | `api/users/[id] DELETE` | 不能删除自己 |
| 防删最后管理员 | `api/users/[id] DELETE` | 保留系统可管理性 |
| 后端权限验证 | `api/permissions POST` | 父子菜单权限一致性验证 |
