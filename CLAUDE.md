@AGENTS.md

# 机床感知调控系统 - 开发规范速查

> 项目全景文档（架构、模块状态、完整 API 清单、目录结构）请见 [docs/project-overview.md](./docs/project-overview.md)。

---

## 核心开发原则

- **模块化开发**：每个模块独立，包含对应的界面和后端 API 接口，逐步按模块开发
- **代码与注释统一使用中文**
- **前后端联合开发时需编写规范的接口文档**
- **每次开发测试完成后需要自动 git 提交**

## 技术栈

Next.js 16 + React 19 + TypeScript + Tailwind CSS v4 + SQLite(better-sqlite3) + JWT

## 初始管理员账号

- 用户名：`ROOT`
- 密码：`SUNRISE1`
- 角色：管理者 / 部门：系统内置

## 测试账号（自动创建）

> 以下账号用于 Playwright 端到端测试，密码统一为 `123456`

| 用户名 | 角色 | 部门 | 用途 |
| ------ | ------ | ------ | ------ |
| `operator01` | 操作者 | 测试部 | 测试操作者权限 |
| `inspector01` | 检测者 | 测试部 | 测试检测者权限 |
| `maintainer01` | 维护者 | 测试部 | 测试维护者权限 |
| `wjc` | 管理者 | 测试部 | 测试管理者权限 |

## 关键接口速查

| 方法 | 路径 | 鉴权 | 说明 |
| ------ | ------ | ------ | ------ |
| POST | `/api/auth/login` | 否 | 用户登录，返回 token |
| POST | `/api/auth/verify-admin` | 否 | 验证管理员身份（注册前置） |
| POST | `/api/auth/register` | 否 | 注册新用户（内部已验证管理员） |
| GET | `/api/auth/me` | 是 | 获取当前登录用户信息 |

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
