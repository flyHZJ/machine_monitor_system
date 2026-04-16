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
- 顶部一级菜单：智能运维 / 系统管理（根据用户权限动态显示）
- 侧边栏二级/三级菜单根据角色动态过滤，支持展开/折叠
- 右侧显示部门、角色信息及退出按钮

### 模块 3：用户管理模块
- **页面**：`/home/system/users`（仅管理者可访问）
- **功能**：用户列表（分页）、按用户名/角色搜索、新增、编辑（含密码修改）、删除
- **权限控制**：`usePermissionCheck` hook 检查用户是否有权访问该路径

### 模块 4：角色权限配置模块
- **页面**：`/home/system/roles`（仅管理者可访问）
- **功能**：
  - **模块视角**：树形结构展示，按模块勾选允许的角色，支持父子联动（勾选子→选父，勾选父→选所有子，取消父→取消所有子）
  - **角色视角**：卡片形式展示每个角色可访问的模块，支持添加/移除模块权限
  - 数据持久化到 `menu_permissions` 表

### 模块 5：智能运维占位页面
已创建路由但内容为占位：
- `/home/smartops/search-fill` — 全表搜索填写
- `/home/smartops/history` — 全表历史记录
- `/home/smartops/inventory` — 库存管理
- `/home/smartops/in-out` — 出入库记录

### 模块 6：系统设置占位页面
- `/home/system/settings/basic` — 基础设置
- `/home/system/settings/advanced` — 高级设置

---

## 3. API 接口清单

| 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|
| POST | `/api/auth/login` | 否 | 用户登录，返回 token |
| POST | `/api/auth/verify-admin` | 否 | 管理员验证（注册前置） |
| POST | `/api/auth/register` | 是 | 注册新用户 |
| GET | `/api/auth/me` | 是 | 获取当前用户信息 |
| GET | `/api/menu` | 是 | 获取当前用户动态菜单树和可访问路径 |
| GET | `/api/users` | 是 | 用户列表（分页/搜索，仅管理者） |
| GET/PUT/DELETE | `/api/users/[id]` | 是 | 用户详情/更新/删除（仅管理者） |
| GET/POST | `/api/permissions` | 是 | 权限配置读取/保存（仅管理者） |
| PUT | `/api/permissions` | 是 | 权限配置初始化（仅管理者） |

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

### 增量 Schema 管理

自引入自动合并机制后，数据库 Schema 采用**增量开发 + 自动合并**模式：

1. **基础 Schema**：`schema.sql` 存放核心表（`user_info`、`menu_permissions` 等），**禁止直接修改**
2. **增量 Schema**：每个新模块在项目根目录创建独立的 `schema-{模块名}.sql` 文件（如 `schema-equipment.sql`），使用 `CREATE TABLE IF NOT EXISTS` 语法
3. **自动合并**：`scripts/consolidate-schema.ts` 会按文件名排序合并所有 `schema-*.sql`（`schema-all.sql` 除外），生成 `schema-all.sql`
4. **自动加载**：`npm run dev` / `npm run build` 启动前自动执行合并；`db.ts` 启动时优先加载 `schema-all.sql`，不存在时回退到增量加载模式

### 初始数据

- **超级管理员**：用户名 `ROOT`，密码 `SUNRISE1`，角色 `管理者`，部门 `系统内置`
- **默认权限配置**：由 `api/permissions` PUT 接口初始化，包含系统管理和智能运维所有模块的默认角色映射

---

## 5. 认证与权限机制

### 认证流程
1. 用户登录 → `POST /api/auth/login` → 返回 JWT token
2. 前端将 token 存入 `localStorage`
3. 后续请求通过 `Authorization: Bearer <token>` 头携带 token
4. 用户信息通过 `GET /api/auth/me` 实时获取（不缓存）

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
│   ├── page.tsx                  # 根页（重定向到 /login）
│   ├── layout.tsx                # 根布局（含 ThemeProvider + Geist 字体）
│   ├── globals.css               # Tailwind v4 全局样式（CSS-first 配置）
│   ├── login/page.tsx            # 登录页
│   ├── register/page.tsx         # 注册页（两阶段验证）
│   ├── home/page.tsx             # 仪表盘首页
│   ├── home/system/users/        # 用户管理页
│   ├── home/system/roles/       # 角色权限配置页
│   ├── home/system/settings/     # 系统设置页（基础/高级）
│   ├── home/smartops/            # 智能运维占位页
│   ├── api/auth/                # 认证 API
│   │   ├── login/route.ts
│   │   ├── verify-admin/route.ts
│   │   ├── register/route.ts
│   │   └── me/route.ts
│   ├── api/users/                # 用户管理 API
│   │   ├── route.ts
│   │   └── [id]/route.ts
│   ├── api/permissions/route.ts  # 权限配置 API（GET/POST/PUT）
│   ├── api/menu/route.ts         # 动态菜单 API
│   ├── components/
│   │   ├── main-layout.tsx       # 主布局
│   │   └── theme-provider.tsx    # 主题提供者
│   ├── hooks/
│   │   ├── useAuth.ts            # 认证 hooks（login/logout/getCurrentUser/useAuth）
│   │   └── usePermission.ts       # 权限检查 hook
│   ├── lib/
│   │   ├── db.ts                # better-sqlite3 封装
│   │   └── auth.ts              # JWT + bcrypt 工具函数
│   └── config/
│       └── permissions.ts         # 静态权限配置系统
├── components/ui/                # shadcn/ui 组件（button/card/input/table/dialog/tabs/checkbox/badge/alert/switch/label/select）
├── docs/
│   ├── dev-logs/                 # 开发日志
│   ├── api/                      # 接口文档
│   └── project-overview.md        # 本文档
├── schema.sql                    # 基础数据库 Schema
├── schema-equipment.sql          # 设备管理模块增量 Schema（示例）
├── schema-all.sql                # 自动合并的完整 Schema（由 consolidate-schema.ts 生成）
├── tailwind.config.ts           # （无，Tailwind v4 使用 CSS-first 配置）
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

---

## 9. 快速参考

### 常用命令

```bash
npm run dev        # 启动开发服务器
npm run build      # 构建生产版本
npm run lint       # ESLint 检查
npm run test:e2e  # 运行 Playwright E2E 测试
```

### 测试浏览器（Playwright）

```bash
# 截图示例
playwright-cli open http://localhost:3000/login --browser=chrome --headed
playwright-cli screenshot --filename=.playwright-cli/screenshots/login-light.png
```
