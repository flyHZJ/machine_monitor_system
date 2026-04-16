# 机床感知调控系统 - 项目全景文档

> 本文档记录项目的完整技术架构、模块状态、API 清单及目录结构。开发前请先阅读本文件和根目录的 `CLAUDE.md`。

---

## 1. 项目基本信息

| 项 | 内容 |
|----|------|
| 项目名称 | machine_monitor_system |
| 技术栈 | Next.js 16 + React 19 + TypeScript + Tailwind CSS v4 |
| 渲染模式 | 客户端渲染 (CSR)，暂不涉及 SSR |
| 数据库 | SQLite + better-sqlite3 |
| 认证方式 | JWT (jsonwebtoken) + bcrypt |
| 测试框架 | Playwright |

---

## 2. 已完成模块

### 模块 1：用户认证模块
- **登录页** (`/login`)：现代化毛玻璃卡片设计，支持主题切换
- **注册页** (`/register`)：管理员预验证流程，验证通过后方可注册
- **首页/仪表盘** (`/home`)：登录后欢迎页，展示用户信息与系统状态

### 模块 2：主布局系统
- **MainLayout** (`app/components/main-layout.tsx`)：顶部导航栏 + 可折叠侧边栏 + 工作区
- 顶部一级菜单：智能运维 / 系统管理
- 侧边栏二级/三级菜单根据角色动态过滤

### 模块 3：用户管理模块
- **页面**：`/home/system/users`（仅管理者可访问）
- **功能**：用户列表（分页）、按用户名/角色搜索、新增、编辑、删除用户
- **API**：
  - `GET /api/users`
  - `GET/PUT/DELETE /api/users/[id]`

### 模块 4：角色权限配置模块
- **页面**：`/home/system/roles`（仅管理者可访问）
- **功能**：双视角配置（模块视角树形勾选 + 角色视角卡片管理），父子联动，数据持久化
- **API**：`GET/POST/PUT /api/permissions`

### 模块 5：智能运维占位页面
已创建路由但内容为占位：
- `/home/smartops/search-fill`
- `/home/smartops/history`
- `/home/smartops/inventory`
- `/home/smartops/in-out`
- `/home/system/settings/basic`
- `/home/system/settings/advanced`

---

## 3. API 接口清单

| 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|
| POST | `/api/auth/login` | 否 | 用户登录 |
| POST | `/api/auth/verify-admin` | 否 | 管理员验证（注册前置） |
| POST | `/api/auth/register` | 是 | 注册新用户 |
| GET | `/api/auth/me` | 是 | 获取当前用户信息 |
| GET | `/api/users` | 是 | 用户列表（分页/搜索） |
| GET/PUT/DELETE | `/api/users/[id]` | 是 | 用户详情/更新/删除 |
| GET/POST/PUT | `/api/permissions` | 是 | 权限配置读取/保存/初始化 |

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
| 字段 | 说明 |
|------|------|
| id | 主键 |
| userName | 唯一用户名 |
| password | bcrypt 加密密码 |
| role | 角色（操作者/维护者/检测者/管理者）|
| department | 部门 |
| createdAt / updatedAt | 时间戳 |

**`menu_permissions`** — 菜单权限配置
| 字段 | 说明 |
|------|------|
| moduleId | 模块 ID |
| modulePath | 模块路径 |
| menuType | 菜单类型（top/sidebar/submenu）|
| parentId | 父菜单 ID |
| requiredRoles | 允许角色（JSON 数组）|

### 初始数据
- **超级管理员**：用户名 `ROOT`，密码 `SUNRISE1`，角色 `管理者`，部门 `系统内置`

---

## 5. 认证与权限机制

- **纯后端状态模式**：前端 `localStorage` 仅存储 JWT token，不缓存用户信息
- **Token 有效期**：24 小时（`.env.local` 配置）
- **用户信息获取**：每次通过 `GET /api/auth/me` 获取
- **权限检查**：`usePermissionCheck` hook 根据 `app/config/permissions.ts` 中的静态配置进行页面级拦截
- **角色**：管理者拥有所有权限；其余角色按 `menu_permissions` 过滤

---

## 6. 测试与开发日志

- **E2E 测试**：`e2e/auth.spec.ts`，覆盖登录、错误密码、注册流程、退出登录
- **Playwright 配置**：`playwright.config.ts`，测试前由用户手动启动 `npm run dev`（`http://localhost:3000`）
- **开发日志**：存放于 `docs/dev-logs/`，命名格式 `YYYY-MM-DD-{功能简述}.md`

---

## 7. 项目目录结构

```
machine_monitor_system/
├── app/
│   ├── page.tsx                 # 根页（重定向到 /login）
│   ├── layout.tsx               # 根布局（含 ThemeProvider）
│   ├── globals.css              # Tailwind v4 全局样式
│   ├── login/page.tsx
│   ├── register/page.tsx
│   ├── home/page.tsx            # 仪表盘
│   ├── home/system/users/page.tsx
│   ├── home/system/roles/page.tsx
│   ├── home/smartops/...        # 智能运维占位页
│   ├── api/auth/...             # 认证 API
│   ├── api/users/...            # 用户管理 API
│   ├── api/permissions/route.ts # 权限配置 API
│   ├── components/
│   │   ├── main-layout.tsx
│   │   └── theme-provider.tsx
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   └── usePermission.ts
│   ├── lib/
│   │   ├── db.ts                # better-sqlite3 封装
│   │   └── auth.ts              # JWT + bcrypt 工具
│   └── config/
│       └── permissions.ts       # 权限配置系统
├── components/ui/               # shadcn/ui 组件
├── e2e/                         # Playwright 测试
├── docs/
│   ├── dev-logs/                # 开发日志
│   └── api/                     # 接口文档
├── schema.sql                   # 数据库 Schema
├── .env.local                   # 环境变量
└── package.json
```

---

## 8. 快速参考

### 常用命令
```bash
npm run dev        # 启动开发服务器
npm run build      # 构建
npm run test:e2e   # 运行 Playwright 测试
npm run init-admin # 初始化管理员账号
```

### 关键环境变量（.env.local）
```bash
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=24h
DATABASE_URL=./data/database.sqlite
BCRYPT_SALT_ROUNDS=10
```
