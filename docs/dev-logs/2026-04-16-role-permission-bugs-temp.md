# 角色权限模块测试 - 问题跟踪文档

> 文档状态：已完成测试汇总，进入修复阶段
> 记录日期：2026-04-16
> 测试覆盖：用例1（视角联动）+ 用例2（父子联动）+ 用例3（4角色实际页面权限验证）

---

## 测试结论总览

| 测试项 | 结果 | 备注 |
| ------ | ------ | ------ |
| 用例1：角色视角与模块视角联动 | 部分通过 | 发现 Bug 1 |
| 用例2：三级菜单与二级菜单的父子联动逻辑 | 部分通过 | 发现 Bug 2 |
| operator01 实际页面权限验证 | 部分通过 | 发现 Bug 3、Bug 4 |
| inspector01 实际页面权限验证 | 部分通过 | 发现 Bug 3、Bug 4 |
| maintainer01 实际页面权限验证 | 部分通过 | 发现 Bug 3、Bug 4（父子联动本身正常） |
| wjc 管理者权限验证 | 通过 | — |

---

## Bug 1：模块视角保存后，角色视角未同步刷新

### 现象
在「模块视角」下取消某个模块的某角色权限，点击「保存配置」成功后，切换到「角色视角」Tab，该角色的卡片中仍然显示已移除的模块。

### 复现步骤
1. 用管理者账号进入「角色权限配置」页面
2. 确保在「模块视角」Tab
3. 找到「ops-full」→「history（全表历史记录）」，取消「检测者」勾选
4. 点击「保存配置」，等待成功提示
5. 切换到「角色视角」Tab
6. 查看「检测者」卡片，「history」模块仍然存在

### 期望行为
切换 Tab 时应重新加载最新权限数据，角色视角应正确反映模块视角的变更。

### 根因分析
`fetchPermissions` 只在组件挂载时执行一次。切换 Tab 时没有重新拉取数据，导致 `roleStates` 和 `permissions` 状态停留在旧数据。

### 修复方案
在 `Tabs` 的 `onValueChange` 事件中，如果切换到「角色视角」，触发 `fetchPermissions()` 重新拉取最新数据。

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

---

## Bug 2：取消所有子菜单权限后，父菜单未自动取消勾选

### 现象
在「模块视角」下，当二级菜单下的所有三级菜单对某角色的权限都被取消后，该二级菜单本身的勾选状态没有自动取消。

### 复现步骤
1. 用管理者账号进入「角色权限配置」页面，确保在「模块视角」
2. 找到「ops-full」组
3. 确保「ops-full」的「检测者」已勾选
4. 取消「history」的「检测者」勾选
5. 取消「search-fill」的「检测者」勾选
6. 观察「ops-full」的「检测者」勾选状态——仍然为 checked

### 期望行为
当父菜单下所有子菜单都没有某角色权限时，父菜单对该角色的勾选应自动取消。

### 根因分析
`handleRoleToggle` 函数中，联动逻辑只处理了两种情况：
1. 勾选子菜单 → 自动勾选所有父菜单（已实现）
2. 取消父菜单 → 自动取消所有子菜单（已实现）

但缺少第三种情况：取消子菜单时，检查该父菜单下是否还有其他子菜单被该角色勾选，如果没有，则联动取消父菜单。

### 修复方案
在 `handleRoleToggle` 的 `!checked` 分支中，补充「子菜单取消时检查兄弟子菜单并联动取消父菜单」的逻辑。

```tsx
if (!checked) {
  // 现有逻辑：如果当前是父菜单，取消所有子菜单
  const module = findModuleById(permissions, moduleId)
  if (module) {
    const childrenIds = findAllChildrenIds(module)
    childrenIds.forEach((childId) => {
      const childRoles = new Set(newStates.get(childId) || [])
      childRoles.delete(role)
      newStates.set(childId, childRoles)
    })
  }

  // 新增逻辑：如果当前是子菜单，检查父菜单下是否还有该角色的子菜单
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
}
```

---

## Bug 3：权限配置保存后，前端菜单未实时隐藏

### 现象
在「角色权限配置」中取消某角色的模块权限并保存后，使用该角色重新登录，侧边栏菜单项仍然可见，与权限修改前完全一致。

### 影响角色
operator01、inspector01、maintainer01（所有非管理者角色）

### 截图证据
- `case3-operator01-after-remove.png`
- `case3-inspector01-after-remove.png`
- `case3-maintainer01-after-remove.png`

### 根因分析
前端菜单渲染和路由拦截使用的是 `app/config/permissions.ts` 中的**静态权限配置**（`menuPermissions`），而不是数据库中动态维护的 `menu_permissions` 表数据。

具体而言：
- `app/components/main-layout.tsx` 中 `sidebarMenus` 通过 `menuPermissions` 静态变量 + `filterMenusByRole` 计算得出
- `app/hooks/usePermission.ts` 中 `hasPathPermission` 同样依赖静态 `menuPermissions`

即：角色权限配置页面虽然正确修改了数据库，但菜单系统根本没有读取数据库中的权限数据。

### 修复方案
**核心思路**：让菜单渲染和路由拦截都使用数据库中的动态权限数据，而非静态配置。

#### 步骤 1：新增 API `app/api/menu/route.ts`
返回当前登录用户的动态菜单树（从数据库读取，合并静态配置中的名称和图标）。

#### 步骤 2：修改 `app/hooks/useAuth.ts`
在获取当前用户信息后，调用 `/api/menu` 获取该用户的动态菜单权限，一并缓存。

#### 步骤 3：修改 `app/components/main-layout.tsx`
使用 `useAuth` 返回的动态菜单树渲染侧边栏和顶部导航，替代静态 `menuPermissions`。

#### 步骤 4：修改 `app/hooks/usePermission.ts`
使用 `useAuth` 返回的动态可访问路径列表进行路由拦截，替代静态 `menuPermissions`。

---

## Bug 4：无权限页面的路由拦截未生效

### 现象
当角色失去某模块权限后，直接通过 URL 访问该模块路径，系统未进行重定向拦截，页面正常加载。

### 影响角色
operator01、inspector01、maintainer01

### 截图证据
- `case3-operator01-redirect.png`
- `case3-inspector01-redirect.png`
- `case3-maintainer01-redirect.png`

### 根因分析
与 Bug 3 同源：`usePermissionCheck` 依赖静态 `menuPermissions` 计算可访问路径，没有读取数据库中的实际权限配置，因此无法正确拦截无权限页面的直接访问。

### 修复方案
与 Bug 3 一起修复：修改 `usePermissionCheck`，让它使用 `/api/menu` 返回的动态路径列表进行拦截。

---

## 修复执行计划

| 序号 | 修复内容 | 涉及文件 |
| ------ | ------ | ------ |
| 1 | 修复 Bug 2：父子联动逻辑 | `app/home/system/roles/page.tsx` |
| 2 | 修复 Bug 1：Tab 切换刷新 | `app/home/system/roles/page.tsx` |
| 3 | 新增 `/api/menu` 动态菜单 API | `app/api/menu/route.ts`（新建） |
| 4 | 修改 `useAuth` 缓存动态菜单 | `app/hooks/useAuth.ts` |
| 5 | 修改 `MainLayout` 使用动态菜单 | `app/components/main-layout.tsx` |
| 6 | 修改 `usePermissionCheck` 使用动态路径 | `app/hooks/usePermission.ts` |

---

## 复测计划

1. 修复完成后，重新执行用例 1（验证 Tab 切换联动）
2. 重新执行用例 2（验证父子菜单联动）
3. 重新执行用例 3（串行验证 4 个角色的实际页面权限）
4. 全部通过后，整理最终测试报告并写入开发日志
