# 2026-04-17-运维配置表格操作列对齐修复

## 日期时间
2026-04-17

## 开发模块
智能运维 - 运维配置页 / 推送页 / 历史记录页 / 出入库记录页

## 实现功能

### 1. 修复操作列图标对齐问题（扩展至所有相关页面）
- **问题**: 运维配置、推送列表（操作者/维护者/检测者）、全表历史记录、出入库记录等页面的操作列中，表头"操作"与下方图标未居中对齐
- **解决**: 统一为所有相关页面的操作列 `TableHead` 和 `TableCell` 添加 `text-center`，内部操作按钮容器使用 `inline-flex justify-center`，确保"操作"文字始终在所有图标的正上方中间
- **涉及页面**:
  - `app/home/smartops/config/page.tsx`
  - `app/home/smartops/push/operator/page.tsx`
  - `app/home/smartops/push/maintainer/page.tsx`
  - `app/home/smartops/push/inspector/page.tsx`
  - `app/home/smartops/history/page.tsx`
  - `app/home/smartops/in-out/page.tsx`

### 2. 修复推送页面"记录"按钮无法提交 0/false 的问题
- **问题**: 数字量输入 0 或布尔量选择 false 时，前端 `!recordValue` 将合法值判定为无效，导致点击提交无反应；同时未处理 API 错误响应
- **解决**:
  - 前端校验改为 `recordValue === ""`
  - 提交后解析 API 响应，失败时 `alert` 错误信息
  - 同步修复三个推送角色页面

### 3. 修复 records API 参数校验
- **问题**: `app/api/offline/records/route.ts` 中使用 `!recordValue` 校验，导致合法的 `0` 和 `false` 被 400 拒绝
- **解决**: 将校验改为 `recordValue === undefined || recordValue === null || recordValue === ''`

### 4. CLAUDE.md 补充踩坑记录
- 新增 git 工作目录提示：若直接执行 git 命令报 `fatal: not a git repository`，说明 bash 可能位于父目录，需要先 `cd machine_monitor_system`

## Git 提交记录
- `bf2d9a8` 修复智能运维多个页面操作列居中及记录提交bug
