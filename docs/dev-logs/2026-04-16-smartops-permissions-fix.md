# 2026-04-16-智能运维菜单权限修复

## 日期时间
2026-04-16

## 开发模块
智能运维 - 菜单权限配置

## 实现功能
修复智能运维模块的菜单权限问题：

1. **运行权限初始化脚本**
   - 路径: `scripts/init-smartops-permissions.ts`
   - 结果: 成功将 ops-config、ops-push 及其子菜单添加到数据库

2. **修复权限API PUT处理程序**
   - 文件: `app/api/permissions/route.ts`
   - 问题: `PUT /api/permissions` 初始化默认权限时只有11个模块，缺少5个新的智能运维模块
   - 修复: 在 `defaultPermissions` 数组中添加:
     - ops-config (运维配置)
     - ops-push (运维推送)
     - push-operator (操作者推送)
     - push-maintainer (维护者推送)
     - push-inspector (检测者推送)

## 问题及解决方案
- **问题**: 侧边栏不显示"运维配置"和"运维推送"菜单项
- **原因**: 数据库中已有正确的INSERT OR IGNORE条目，但权限API的PUT处理程序缺少这些模块ID
- **解决**: 更新权限API的默认权限列表，确保角色权限页面能正确显示和配置这些模块

## 测试结果
- 数据库验证: 4个smartops子菜单项已存在于menu_permissions表
  - ops-full (运维全表)
  - spare-parts (备品备件)
  - ops-config (运维配置) ✅
  - ops-push (运维推送) ✅

## Git提交记录
- `bb2808d` fix(permissions): add missing smartops moduleIds to PUT default permissions
