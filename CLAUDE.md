# 机床感知调控系统 - 开发规范速查

> 项目全景文档（架构、模块状态、完整 API 清单、目录结构）请见 [docs/project-overview.md](./docs/project-overview.md)。
>
> **新模块开发指南**：开发新模块时，请参考 [docs/module-development-guide.md](./docs/module-development-guide.md)，包含完整的开发流程、代码模板和示例（设备管理模块）。
> **父目录规范速查**：父目录 [../../CLAUDE.md](../../CLAUDE.md) 是本文件的精简版，包含最常用的开发规范速查。详细内容请参考本文档及 docs/ 下的各专项文档。

---

## 核心开发原则

- **模块化开发**：每个模块独立，包含对应的界面和后端 API 接口，逐步按模块开发
- **代码与注释统一使用中文**
- **前后端联合开发时需编写规范的接口文档**
- **每次开发测试完成后需要自动 git 提交**

## 技术栈

| 项 | 内容 |
|----|------|
| 框架 | Next.js 16.2.3 + React 19.2.4 |
| 语言 | TypeScript 5 |
| 样式 | Tailwind CSS v4 (CSS-first 配置，通过 `@theme` 指令) |
| UI 组件 | shadcn/ui (Radix UI + Tailwind) |
| 数据库 | SQLite + better-sqlite3 |
| 认证 | JWT (jsonwebtoken) + bcrypt |
| 测试 | Playwright |
| 包管理 | npm |

## 初始管理员账号

- 用户名：`ROOT`
- 密码：`Abc1234567`（密码必须包含字母和数字，至少6位）
- 角色：管理者 / 部门：系统内置

## 认证机制

- **纯后端状态模式**：前端 `localStorage` 仅存储 JWT token，用户信息通过 `GET /api/auth/me` 实时获取
- **Token 有效期**：24 小时
- **菜单权限**：登录时通过 `GET /api/menu` 获取动态菜单树

## 完整接口清单

| 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|
| POST | `/api/auth/login` | 否 | 用户登录，返回 token |
| POST | `/api/auth/verify-admin` | 否 | 管理员验证（注册前置） |
| POST | `/api/auth/register` | 是 | 注册新用户 |
| GET | `/api/auth/me` | 是 | 获取当前用户信息 |
| GET | `/api/menu` | 是 | 获取动态菜单树和可访问路径 |
| GET | `/api/users` | 是 | 用户列表（分页/搜索） |
| GET/PUT/DELETE | `/api/users/[id]` | 是 | 用户详情/更新/删除 |
| GET/POST/PUT | `/api/permissions` | 是 | 权限配置读取/保存/初始化 |

鉴权头格式：`Authorization: Bearer <token>`

通用响应格式：

```typescript
// 成功
{ success: true, data: { ... }, message: "操作成功" }
// 错误
{ success: false, error: "错误信息", code: "ERROR_CODE" }
```

## 开发日志规范（必读）

- **日志目录**：所有开发日志必须存放于 `machine_monitor_system/docs/dev-logs/` 目录下
- **弃用目录**：外层 `E:\machineMonitorSoft\temp\20260413\docs` 目录已弃用，禁止在此存放新日志
- **年份规范**：日志文件名和内容中的年份统一使用 `2026`，不得使用 `2025`
- **命名格式**：`{YYYY-MM-DD}-{功能简述}.md`，例如 `2026-04-16-role-display.md`
- **记录要求**：每次开发需包含日期时间、开发模块、实现功能、问题及解决方案、测试结果、Git 提交记录

## 浏览器测试规范（重要）

- **由用户启动项目**（`npm run dev`），确认服务已运行在 `http://localhost:3000`
- 使用 **Playwright** 进行端到端测试，**必须使用有头模式**（`--headed`）
- 所有测试截图保存到 `.playwright-cli/screenshots/` 目录
- 截图命名格式：`{功能}-{主题/状态}.png`

## 项目目录结构

```
machine_monitor_system/
├── app/
│   ├── page.tsx                  # 根页（重定向 /login）
│   ├── layout.tsx                # 根布局（含 ThemeProvider）
│   ├── globals.css               # Tailwind v4 全局样式（CSS-first 配置）
│   ├── login/page.tsx            # 登录页
│   ├── register/page.tsx         # 注册页（两阶段：管理员验证 → 用户注册）
│   ├── home/page.tsx             # 首页仪表盘
│   ├── home/system/users/        # 用户管理页
│   ├── home/system/roles/        # 角色权限配置页
│   ├── home/system/settings/     # 系统设置页（基础/高级）
│   ├── home/smartops/            # 智能运维占位页
│   ├── api/auth/...              # 认证 API
│   ├── api/users/...             # 用户管理 API
│   ├── api/permissions/          # 权限配置 API
│   ├── api/menu/                 # 动态菜单 API
│   ├── components/
│   │   ├── main-layout.tsx       # 主布局（顶部导航+可折叠侧边栏）
│   │   └── theme-provider.tsx     # 主题提供者
│   ├── hooks/
│   │   ├── useAuth.ts             # 认证相关 hooks（login/logout/getCurrentUser）
│   │   └── usePermission.ts       # 权限检查 hook
│   ├── lib/
│   │   ├── db.ts                 # better-sqlite3 封装
│   │   └── auth.ts               # JWT + bcrypt 工具
│   └── config/
│       └── permissions.ts         # 静态权限配置系统
├── components/ui/                # shadcn/ui 组件
├── docs/
│   ├── dev-logs/                 # 开发日志
│   ├── api/                      # 接口文档
│   ├── project-overview.md       # 项目全景文档
│   └── module-development-guide.md # 新模块开发指南
├── scripts/
│   ├── consolidate-schema.ts     # Schema 合并脚本
│   └── init-equipment-permissions.ts # 设备模块权限初始化
├── schema.sql                    # 基础 Schema（含 user_info、menu_permissions）
├── schema-equipment.sql          # 设备管理模块建表（增量）
├── schema-all.sql                # 合并后的完整 Schema（自动生成）
└── package.json
```

## Git 工作目录说明

- **项目根目录**为 `machine_monitor_system/`，所有 git 命令应在此目录下直接执行。
- 若不确定当前路径，先执行 `pwd` 确认是否位于 `.../machine_monitor_system` 下。
- ⚠️ **踩坑记录**：Claude Code 的默认 shell 工作目录有时位于父目录 `e:\machineMonitorSoft\temp\20260413`，直接执行 `git` 命令会出现 `fatal: not a git repository`。此时务必先执行 `cd machine_monitor_system` 再运行 git 命令，不要轻信"当前目录已经是项目根目录"的静态描述，以 `pwd` 实际输出为准。

## 数据库 Schema 管理规范

### 增量建表原则
新模块涉及数据库表时，每个模块在项目根目录创建一个独立的 `schema-{模块名}.sql` 文件（如 `schema-equipment.sql`），使用 `CREATE TABLE IF NOT EXISTS` 语法。**不要直接修改 `schema.sql`**，保持其为基础 Schema。

### 自动合并机制
- `scripts/consolidate-schema.ts` 会将所有 `schema-*.sql`（`schema-all.sql` 除外）按文件名排序合并，生成 `schema-all.sql`。
- `npm run dev` 和 `npm run build` **自动先执行合并**，再启动构建，确保始终使用最新的完整 Schema。
- `db.ts` 启动时优先加载 `schema-all.sql`；若不存在则回退到增量加载模式（`schema.sql` + 各 `schema-*.sql`）。
- 最终交付前运行 `npm run consolidate` 生成干净的 `schema-all.sql`。

### 建表文件命名
| 文件 | 说明 |
|------|------|
| `schema.sql` | 基础 Schema（user_info、menu_permissions 等核心表） |
| `schema-{模块}.sql` | 各模块增量建表（如 equipment、production） |
| `schema-all.sql` | 自动合并生成的完整 Schema（不手动编辑） |
