# 角色权限模块开发日志

> 记录日期：2026-04-16
> 开发模块：角色权限管理 + 动态菜单系统

---

## 1. Bug 修复汇总

### Bug 1：模块视角保存后，角色视角 Tab 未刷新

**文件**：`app/home/system/roles/page.tsx`

**修复方式**：在 `<Tabs>` 组件添加 `onValueChange`，当切换到 `role` 值时调用 `fetchPermissions()` 重新加载最新权限数据。

```tsx
<Tabs
  defaultValue="module"
  className="w-full"
  onValueChange={(value) => {
    if (value === "role") {
      fetchPermissions()
    }
  }}
>
```

**状态**：已修复并验证

---

### Bug 2：取消所有子菜单权限后，父菜单未自动取消勾选

**文件**：`app/home/system/roles/page.tsx`

**修复方式**：在 `handleRoleToggle` 的 `!checked` 分支中，添加检查父链路的兄弟节点逻辑。当取消某个子菜单时，如果该父菜单下所有子菜单都不再有该角色权限，则联动取消父菜单的勾选。

```tsx
// 如果当前是子菜单，检查父菜单下是否还有该角色的子菜单
const parentChain = findParentChain(permissions, moduleId)
parentChain.forEach((parentId) => {
  const parent = findModuleById(permissions, parentId)
  if (parent && parent.children) {
    const hasSiblingChecked = parent.children.some((child) => {
      const childRoles = new Set(newStates.get(child.moduleId) || new Set())
      return childRoles.has(role)
    })
    if (!hasSiblingChecked) {
      const parentRoles = new Set(newStates.get(parentId) || [])
      parentRoles.delete(role)
      newStates.set(parentId, parentRoles)
    }
  }
})
```

**状态**：已修复并验证

---

## 2. 动态菜单权限系统重构

### 问题背景

角色权限配置页面虽然正确修改了数据库，但前端菜单渲染和路由拦截一直使用 `app/config/permissions.ts` 中的**静态配置**，导致：

1. 权限配置保存后，菜单未实时变化
2. 直接 URL 访问无权限页面时，拦截未生效

### 修复方案

#### 步骤 1：新增 `/api/menu` 动态 API

**文件**：`app/api/menu/route.ts`（新建）

从数据库 `menu_permissions` 表读取动态权限数据，合并静态配置的名称和图标，返回 `menuTree` 和 `accessiblePaths`。

#### 步骤 2：修改 `useAuth` Hook

**文件**：`app/hooks/useAuth.ts`

`getCurrentUser()` 在获取用户信息后，同时调用 `/api/menu` 获取该用户的动态菜单权限，注入到返回的 user 对象中。

```typescript
// 同时获取动态菜单权限
let menuTree: MenuItem[] = []
let accessiblePaths: string[] = []
try {
  const menuRes = await fetch(`${API_BASE_URL}/api/menu`, {
    headers: { 'Authorization': `Bearer ${token}` },
  })
  const menuData = await menuRes.json()
  if (menuData.success) {
    menuTree = menuData.data.menuTree
    accessiblePaths = menuData.data.accessiblePaths
  }
} catch (menuError) {
  console.error('获取菜单权限失败:', menuError)
}
```

#### 步骤 3：修改 `MainLayout`

**文件**：`app/components/main-layout.tsx`

- 移除静态 `menuPermissions` 引用
- 改用 `useAuth` 返回的 `user.menuTree` 渲染顶部导航和侧边栏菜单

#### 步骤 4：修改 `usePermissionCheck`

**文件**：`app/hooks/usePermission.ts`

- `hasPathPermission` 改用 `user.accessiblePaths`（来自 DB）判断权限
- 不再依赖静态 `menuPermissions`

#### 步骤 5：给所有子页面添加权限拦截

**文件**：
- `app/home/smartops/search-fill/page.tsx`
- `app/home/smartops/history/page.tsx`
- `app/home/smartops/inventory/page.tsx`
- `app/home/smartops/in-out/page.tsx`

这四个页面之前直接渲染 `<MainLayout>` 而没有任何权限检查。添加 `usePermissionCheck()` hook 进行路由守卫，无权限时重定向到 `/home`。

---

## 3. 数据修复

### 问题

`menu_permissions` 表中 `basic-settings` 的 `requiredRoles` 被错误初始化为 `["管理者"]`，与静态配置 `["管理者", "维护者"]` 不一致。

### 修复

```sql
UPDATE menu_permissions SET requiredRoles = '["管理者","维护者"]' WHERE moduleId = 'basic-settings'
```

---

## 4. 复测结果

| 测试项 | 结果 |
|--------|------|
| Bug 1：Tab 切换刷新 | 通过 |
| Bug 2：父子菜单联动取消勾选 | 通过 |
| operator01 访问 `/home/smartops/history` 拦截 | 通过（重定向到 /home） |
| maintainer01 访问 `/home/smartops/search-fill` | 通过（正常显示） |
| maintainer01 访问 `/home/system/settings/basic` | 通过（重定向到 /home，DB中仅管理者有权限） |
| maintainer01 访问 `/home/system/settings/advanced` | 通过（重定向到 /home） |

---

## 5. Git 提交记录

（本日志记录时分批次提交，此处待补全）
