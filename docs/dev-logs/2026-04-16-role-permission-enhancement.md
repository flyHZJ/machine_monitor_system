# 角色权限模块增强与修复

> 记录日期：2026-04-16
> 开发模块：角色权限管理 + 动态菜单系统

---

## 1. 问题修复

### 问题 1：用户管理/角色管理模块始终只有管理者能访问

**根因**：三个 API 文件硬编码了 `if (payload.role !== '管理者')` 检查，完全没有查询 `menu_permissions` 表。

**涉及文件**：
- `app/api/users/route.ts` — `user-mgmt` 模块
- `app/api/users/[id]/route.ts` — `user-mgmt` 模块
- `app/api/permissions/route.ts` — `role-mgmt` 模块

**修复方案**：将硬编码的角色检查改为动态查询 `menu_permissions` 表的权限函数。

```typescript
function checkModulePermission(role: string, moduleId: string): boolean {
  if (role === '管理者') return true
  const db = getDb()
  const row = db.prepare(
    'SELECT requiredRoles FROM menu_permissions WHERE moduleId = ?'
  ).get(moduleId) as { requiredRoles: string } | undefined
  if (!row) return false
  const roles = JSON.parse(row.requiredRoles) as string[]
  return roles.includes(role)
}
```

原有硬编码：
```typescript
if (payload.role !== '管理者') { /* FORBIDDEN */ }
```

改为：
```typescript
if (!checkModulePermission(payload.role, 'user-mgmt')) { /* FORBIDDEN */ }
```

---

### 问题 2：勾选二级菜单后，子模块未自动勾选

**涉及文件**：`app/home/system/roles/page.tsx`

**修复方案**：在 `handleRoleToggle` 中增加步骤 3：当选中父菜单时，自动勾选所有子模块。

```typescript
// 3. 如果选中父菜单（本身有子模块），自动选中所有子模块
if (checked) {
  const module = findModuleById(permissions, moduleId)
  if (module) {
    const childrenIds = findAllChildrenIds(module)
    childrenIds.forEach((childId) => {
      const childRoles = new Set(newStates.get(childId) || [])
      childRoles.add(role)
      newStates.set(childId, childRoles)
    })
  }
}
```

父子联动逻辑现已完整（四种情况）：
1. 勾选子菜单 → 自动勾选所有父菜单
2. 勾选父菜单 → 自动勾选所有子菜单（新增）
3. 取消父菜单 → 自动取消所有子菜单
4. 取消子菜单 → 若兄弟也无该角色权限，则联动取消父菜单

---

### 问题 3：权限配置保存后菜单和路由拦截未实时生效

**根因**：前端菜单渲染和路由拦截使用静态配置，不读取数据库。

**涉及文件**：
- `app/api/menu/route.ts`（新建）— 动态菜单 API
- `app/hooks/useAuth.ts` — 获取用户时同时获取动态菜单
- `app/components/main-layout.tsx` — 使用动态菜单树
- `app/hooks/usePermission.ts` — 使用 DB 中的 accessiblePaths
- `app/home/smartops/search-fill/page.tsx` — 添加 usePermissionCheck
- `app/home/smartops/history/page.tsx` — 添加 usePermissionCheck
- `app/home/smartops/inventory/page.tsx` — 添加 usePermissionCheck
- `app/home/smartops/in-out/page.tsx` — 添加 usePermissionCheck

**修复方案**：
1. 新建 `/api/menu` 接口，从 `menu_permissions` 表读取动态数据
2. `useAuth` 在获取用户信息后调用 `/api/menu`，将动态菜单树和可访问路径注入 user 对象
3. `MainLayout` 改用 `user.menuTree` 渲染，不再依赖静态 `menuPermissions`
4. `usePermissionCheck` 改用 `user.accessiblePaths` 进行路由拦截
5. 四个 smartops 子页面添加 `usePermissionCheck()` 权限拦截

---

## 2. 功能增强

### 增强：用户管理和角色权限管理模块仅限管理者

**需求**：这两个敏感模块不允许分配给非管理者。

**涉及文件**：`app/home/system/roles/page.tsx`

**实现**：
```typescript
const MANAGER_ONLY_MODULES = ["user-mgmt", "role-mgmt"]
```

- **模块视角**：`Checkbox` 增加 disabled 条件 `MANAGER_ONLY_MODULES.includes(item.moduleId)`，对所有非管理者的勾选框均禁用
- **角色视角**：`accessibleModules` 和 `unavailableModules` 过滤掉非管理者可见的 `user-mgmt` 和 `role-mgmt`

---

## 3. 数据修复

**问题**：`menu_permissions` 表中 `basic-settings` 的 `requiredRoles` 被错误初始化为 `["管理者"]`，与静态配置 `["管理者", "维护者"]` 不一致。

**修复**：将 DB 中该记录更新为 `["管理者","维护者"]`。

---

## 4. Git 提交记录

```
commit xxx

feat: 角色权限模块增强与修复
- 将用户管理/角色管理API硬编码检查改为动态menu_permissions查询
- 新增动态菜单API（/api/menu）及前端链路改造
- 修复模块视角勾选父菜单时子模块联动的bug
- 为smartops子页面添加usePermissionCheck权限拦截
- 用户管理和角色管理模块设为仅管理者可分配（MANAGER_ONLY_MODULES）
- 修复basic-settings数据库权限数据
```

---

## 5. 复测结果

| 测试项 | 结果 |
|--------|------|
| 用户管理API动态权限检查 | 通过 |
| 角色权限管理API动态权限检查 | 通过 |
| 模块视角：勾选父菜单自动勾选子模块 | 通过 |
| 模块视角：禁用 user-mgmt/role-mgmt 的非管理者勾选 | 通过 |
| 角色视角：非管理者无法添加 user-mgmt/role-mgmt | 通过 |
| maintainer01 访问 /home/smartops/history（无权限）→ 重定向 | 通过 |
| maintainer01 访问 /home/smartops/search-fill（有权限）→ 正常显示 | 通过 |
| maintainer01 访问 /home/system/settings/basic → 重定向（DB仅管理者） | 通过 |
