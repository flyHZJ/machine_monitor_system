# 2026-04-17-运维配置表格操作列对齐修复

## 日期时间
2026-04-17

## 开发模块
智能运维 - 运维配置页

## 实现功能

### 修复操作列图标对齐问题
- **问题**: 基本信息、运维信息、备件信息三个表格的操作列中，图标靠右对齐（实际为居中），与表头"操作"文字未对齐，视觉上不美观
- **原因**: `TableCell` 使用了 `text-center` 且内部 `div` 使用了 `justify-center`，导致图标在单元格内居中，而 `TableHead` 默认左对齐
- **解决**: 移除三个表格操作列 `TableCell` 的 `text-center` 类名，同时移除内部 `div` 的 `justify-center`，使图标自然左对齐，与"操作"列名保持一致

### Playwright CLI 测试验证
- 使用有头模式登录并访问 `/home/smartops/config`
- 创建测试部件并分别添加基本信息、运维信息、备件信息数据
- 对三个 Tab 页分别截图保存:
  - `.playwright-cli/screenshots/smartops-config-basic-light.png`
  - `.playwright-cli/screenshots/smartops-config-maintenance-light.png`
  - `.playwright-cli/screenshots/smartops-config-spare-light.png`
- 截图验证确认图标已与"操作"列名左对齐

## Git 提交记录
- `91e48e0` 修复运维配置表格操作列图标对齐问题
