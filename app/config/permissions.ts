/**
 * 权限配置系统
 * 定义所有角色和权限的映射关系
 * 注意：此文件会被客户端和服务端同时导入，不能包含服务端特有代码（如 fs, better-sqlite3）
 */

// 角色类型
export type UserRole = "管理者" | "维护者" | "检测者" | "操作者"

// 所有角色列表
export const ALL_ROLES: UserRole[] = ["管理者", "维护者", "检测者", "操作者"]

// 权限点类型
export type Permission =
  | "user:view" // 查看用户列表
  | "user:create" // 创建用户
  | "user:edit" // 编辑用户
  | "user:delete" // 删除用户
  | "role:view" // 查看角色
  | "role:manage" // 管理角色
  | "settings:view" // 查看设置
  | "settings:edit" // 编辑设置

// 模块权限配置接口
export interface ModulePermission {
  moduleId: string // 模块ID
  moduleName: string // 模块显示名称
  modulePath?: string | null // 模块路径
  icon: string // 模块图标
  path?: string // 页面路径
  menuType: "top" | "sidebar" | "submenu"
  parentId?: string | null // 父模块ID
  children?: ModulePermission[] // 子模块
  requiredRoles: UserRole[] // 允许访问的角色列表
  permissions?: Permission[] // 所需权限点
}

// 获取默认权限配置（客户端使用静态配置）
export function getDefaultPermissions(): ModulePermission[] {
  return [
    {
      moduleId: "user-mgmt",
      moduleName: "用户管理",
      icon: "👤",
      path: "/home/system/users",
      menuType: "sidebar",
      parentId: "system",
      requiredRoles: ["管理者"],
      permissions: [
        "user:view",
        "user:create",
        "user:edit",
        "user:delete",
      ],
    },
    {
      moduleId: "role-mgmt",
      moduleName: "角色权限",
      icon: "🔐",
      path: "/home/system/roles",
      menuType: "sidebar",
      parentId: "system",
      requiredRoles: ["管理者"],
      permissions: ["role:view", "role:manage"],
    },
    {
      moduleId: "settings",
      moduleName: "系统设置",
      icon: "⚙️",
      menuType: "sidebar",
      parentId: "system",
      requiredRoles: ["管理者", "维护者"],
      children: [
        {
          moduleId: "basic-settings",
          moduleName: "基础设置",
          icon: "📄",
          path: "/home/system/settings/basic",
          menuType: "submenu",
          parentId: "settings",
          requiredRoles: ["管理者", "维护者"],
          permissions: ["settings:view"],
        },
        {
          moduleId: "advanced-settings",
          moduleName: "高级设置",
          icon: "🔧",
          path: "/home/system/settings/advanced",
          menuType: "submenu",
          parentId: "settings",
          requiredRoles: ["管理者"],
          permissions: ["settings:view", "settings:edit"],
        },
      ],
    },
  ]
}

// 智能运维菜单权限配置
export const smartopsPermissions: ModulePermission[] = [
  {
    moduleId: "ops-config",
    moduleName: "运维配置",
    icon: "⚙️",
    path: "/home/smartops/config",
    menuType: "sidebar",
    parentId: "smartops",
    requiredRoles: ["管理者", "维护者"],
  },
  {
    moduleId: "ops-push",
    moduleName: "运维推送",
    icon: "📢",
    menuType: "sidebar",
    parentId: "smartops",
    requiredRoles: ["操作者", "维护者", "检测者", "管理者"],
    children: [
      {
        moduleId: "push-operator",
        moduleName: "操作者推送",
        icon: "👷",
        path: "/home/smartops/push/operator",
        menuType: "submenu",
        parentId: "ops-push",
        requiredRoles: ["操作者", "维护者", "检测者", "管理者"],
      },
      {
        moduleId: "push-maintainer",
        moduleName: "维护者推送",
        icon: "🔧",
        path: "/home/smartops/push/maintainer",
        menuType: "submenu",
        parentId: "ops-push",
        requiredRoles: ["维护者", "检测者", "管理者"],
      },
      {
        moduleId: "push-inspector",
        moduleName: "检测者推送",
        icon: "🔍",
        path: "/home/smartops/push/inspector",
        menuType: "submenu",
        parentId: "ops-push",
        requiredRoles: ["检测者", "管理者"],
      },
    ],
  },
  {
    moduleId: "ops-full",
    moduleName: "运维全表",
    icon: "📋",
    menuType: "sidebar",
    parentId: "smartops",
    requiredRoles: ["操作者", "维护者", "检测者", "管理者"],
    children: [
      {
        moduleId: "search-fill",
        moduleName: "全表搜索填写",
        icon: "🔍",
        path: "/home/smartops/search-fill",
        menuType: "submenu",
        parentId: "ops-full",
        requiredRoles: ["操作者", "维护者", "检测者", "管理者"],
      },
      {
        moduleId: "history",
        moduleName: "全表历史记录",
        icon: "📜",
        path: "/home/smartops/history",
        menuType: "submenu",
        parentId: "ops-full",
        requiredRoles: ["维护者", "检测者", "管理者"],
      },
    ],
  },
  {
    moduleId: "spare-parts",
    moduleName: "备品备件",
    icon: "🔧",
    menuType: "sidebar",
    parentId: "smartops",
    requiredRoles: ["维护者", "管理者"],
    children: [
      {
        moduleId: "inventory",
        moduleName: "库存管理",
        icon: "📦",
        path: "/home/smartops/inventory",
        menuType: "submenu",
        parentId: "spare-parts",
        requiredRoles: ["维护者", "管理者"],
      },
      {
        moduleId: "in-out",
        moduleName: "出入库记录",
        icon: "📝",
        path: "/home/smartops/in-out",
        menuType: "submenu",
        parentId: "spare-parts",
        requiredRoles: ["维护者", "管理者"],
      },
    ],
  },
]

// 设备管理菜单权限配置
export const equipmentPermissions: ModulePermission[] = [
  {
    moduleId: "equipment-ledger",
    moduleName: "设备台账",
    icon: "📋",
    path: "/home/equipment/ledger",
    menuType: "sidebar",
    parentId: "equipment",
    requiredRoles: ["操作者", "维护者", "检测者", "管理者"],
  },
  {
    moduleId: "equipment-inspection",
    moduleName: "设备巡检",
    icon: "🔍",
    menuType: "sidebar",
    parentId: "equipment",
    requiredRoles: ["维护者", "检测者", "管理者"],
    children: [
      {
        moduleId: "inspection-records",
        moduleName: "巡检记录",
        icon: "📝",
        path: "/home/equipment/inspection/records",
        menuType: "submenu",
        parentId: "equipment-inspection",
        requiredRoles: ["维护者", "检测者", "管理者"],
      },
      {
        moduleId: "inspection-plan",
        moduleName: "巡检计划",
        icon: "📅",
        path: "/home/equipment/inspection/plan",
        menuType: "submenu",
        parentId: "equipment-inspection",
        requiredRoles: ["维护者", "管理者"],
      },
    ],
  },
]

// 静态权限配置（客户端使用）
export const modulePermissions: ModulePermission[] = getDefaultPermissions()

// 按一级菜单分组的权限配置
export const menuPermissions: Record<string, ModulePermission[]> = {
  smartops: smartopsPermissions,
  equipment: equipmentPermissions,
  system: modulePermissions,
}

/**
 * 检查用户是否有权限访问某个模块
 * @param userRole 用户角色
 * @param requiredRoles 所需角色列表
 * @returns 是否有权限
 */
export function hasPermission(
  userRole: UserRole | string | undefined,
  requiredRoles: UserRole[]
): boolean {
  if (!userRole) return false
  return requiredRoles.includes(userRole as UserRole)
}

/**
 * 根据角色过滤菜单
 * @param menus 菜单列表
 * @param userRole 用户角色
 * @returns 过滤后的菜单
 */
export function filterMenusByRole(
  menus: ModulePermission[],
  userRole: UserRole | string | undefined
): ModulePermission[] {
  if (!userRole) return []

  return menus
    .filter((menu) => menu.requiredRoles.includes(userRole as UserRole))
    .map((menu) => {
      // 如果有子菜单，递归过滤
      if (menu.children) {
        return {
          ...menu,
          children: filterMenusByRole(menu.children, userRole),
        }
      }
      return menu
    })
    // 过滤掉没有子菜单的父菜单（如果父菜单本身没有path）
    .filter(
      (menu) => menu.path || (menu.children && menu.children.length > 0)
    )
}

/**
 * 获取用户可以访问的所有模块路径
 * @param userRole 用户角色
 * @returns 路径列表
 */
export function getAccessiblePaths(
  userRole: UserRole | string | undefined
): string[] {
  if (!userRole) return []

  const paths: string[] = []

  function collectPaths(menus: ModulePermission[]) {
    menus.forEach((menu) => {
      if (menu.requiredRoles.includes(userRole as UserRole)) {
        if (menu.path) {
          paths.push(menu.path)
        }
        if (menu.children) {
          collectPaths(menu.children)
        }
      }
    })
  }

  Object.values(menuPermissions).forEach((menus) => collectPaths(menus))
  return paths
}

/**
 * 检查用户是否拥有特定权限点
 * @param userRole 用户角色
 * @param permission 权限点
 * @returns 是否有该权限
 */
export function hasSpecificPermission(
  userRole: UserRole | string | undefined,
  permission: Permission
): boolean {
  if (!userRole) return false

  // 管理者拥有所有权限
  if (userRole === "管理者") return true

  // 权限映射表
  const rolePermissions: Record<UserRole, Permission[]> = {
    管理者: [
      "user:view",
      "user:create",
      "user:edit",
      "user:delete",
      "role:view",
      "role:manage",
      "settings:view",
      "settings:edit",
    ],
    维护者: ["settings:view"],
    检测者: [],
    操作者: [],
  }

  return (
    rolePermissions[userRole as UserRole]?.includes(permission) || false
  )
}

// 权限互转函数：从模块视角转换为角色视角
export function convertToRoleView(
  modules: ModulePermission[]
): Record<UserRole, ModulePermission[]> {
  const result: Record<UserRole, ModulePermission[]> = {
    管理者: [],
    维护者: [],
    检测者: [],
    操作者: [],
  }

  function collectByRole(items: ModulePermission[]) {
    items.forEach((item) => {
      item.requiredRoles.forEach((role) => {
        result[role].push(item)
      })
      if (item.children) {
        collectByRole(item.children)
      }
    })
  }

  collectByRole(modules)
  return result
}

// 权限互转函数：从角色视角转换为模块视角
export function convertToModuleView(
  roleModules: Record<UserRole, string[]>
): Map<string, Set<UserRole>> {
  const result = new Map<string, Set<UserRole>>()

  Object.entries(roleModules).forEach(([role, moduleIds]) => {
    moduleIds.forEach((moduleId) => {
      if (!result.has(moduleId)) {
        result.set(moduleId, new Set())
      }
      result.get(moduleId)!.add(role as UserRole)
    })
  })

  // 确保每个模块都包含管理者
  result.forEach((roles) => {
    roles.add("管理者")
  })

  return result
}
