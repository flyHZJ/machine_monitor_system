/**
 * 权限配置 API
 * GET: 获取权限配置列表（树形结构）
 * POST: 保存权限配置
 * 只有管理者可以访问
 */

import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'
import { UserRole, ModulePermission, menuPermissions } from '@/app/config/permissions'

// 权限配置项接口
interface PermissionItem {
  id: number
  moduleId: string
  moduleName: string
  icon: string
  modulePath: string | null
  menuType: 'top' | 'sidebar' | 'submenu'
  parentId: string | null
  requiredRoles: UserRole[]
  children?: PermissionItem[]
}

// 从静态配置中查找模块的名称和图标
function findModuleMeta(moduleId: string): { moduleName: string; icon: string } {
  // 尝试从已加载的静态配置中查找
  for (const menus of Object.values(menuPermissions)) {
    for (const menu of menus) {
      if (menu.moduleId === moduleId) {
        return { moduleName: menu.moduleName, icon: menu.icon }
      }
      if (menu.children) {
        for (const child of menu.children) {
          if (child.moduleId === moduleId) {
            return { moduleName: child.moduleName, icon: child.icon }
          }
        }
      }
    }
  }
  // 未找到时返回 moduleId 作为名称
  return { moduleName: moduleId, icon: '📁' }
}

// 检查用户角色是否有权限访问指定模块
function checkModulePermission(role: string, moduleId: string): boolean {
  // 管理者拥有所有权限
  if (role === '管理者') return true
  const db = getDb()
  const row = db.prepare('SELECT requiredRoles FROM menu_permissions WHERE moduleId = ?').get(moduleId) as { requiredRoles: string } | undefined
  if (!row) return false
  const roles = JSON.parse(row.requiredRoles) as string[]
  return roles.includes(role)
}

// 验证管理员权限（动态检查 menu_permissions 表）
async function verifyAdmin(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  }

  const token = authHeader.split(' ')[1]
  let payload
  try {
    payload = verifyToken(token)
  } catch {
    return { success: false, error: 'Token无效或已过期', code: 'TOKEN_INVALID', status: 401 }
  }

  if (!checkModulePermission(payload.role, 'role-mgmt')) {
    return { success: false, error: '无权限访问', code: 'FORBIDDEN', status: 403 }
  }

  return { success: true, payload }
}

// 从数据库加载权限配置
function loadPermissionsFromDB(): PermissionItem[] {
  const db = getDb()

  // 获取所有权限配置
  const rows = db.prepare(
    'SELECT id, moduleId, modulePath, menuType, parentId, requiredRoles FROM menu_permissions ORDER BY id'
  ).all() as Array<{
    id: number
    moduleId: string
    modulePath: string | null
    menuType: 'top' | 'sidebar' | 'submenu'
    parentId: string | null
    requiredRoles: string
  }>

  if (rows.length === 0) {
    return []
  }

  // 解析JSON并构建树形结构，同时从静态配置合并 moduleName 和 icon
  const items: PermissionItem[] = rows.map(p => {
    const meta = findModuleMeta(p.moduleId)
    return {
      ...p,
      moduleName: meta.moduleName,
      icon: meta.icon,
      requiredRoles: JSON.parse(p.requiredRoles) as UserRole[],
      children: [],
    }
  })

  // 构建树形结构
  const tree: PermissionItem[] = []
  const map = new Map<string, PermissionItem>()

  items.forEach(item => {
    map.set(item.moduleId, item)
  })

  items.forEach(item => {
    if (item.parentId && map.has(item.parentId)) {
      const parent = map.get(item.parentId)!
      if (!parent.children) parent.children = []
      parent.children.push(item)
    } else {
      tree.push(item)
    }
  })

  return tree
}

// 获取权限配置列表
export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAdmin(request)
    if (!auth.success) {
      return NextResponse.json(
        { success: false, error: auth.error, code: auth.code },
        { status: auth.status }
      )
    }

    const tree = loadPermissionsFromDB()

    return NextResponse.json({
      success: true,
      data: tree,
    })
  } catch (error) {
    console.error('获取权限配置失败:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误', code: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}

// 保存权限配置（更新角色的模块访问权限）
export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAdmin(request)
    if (!auth.success) {
      return NextResponse.json(
        { success: false, error: auth.error, code: auth.code },
        { status: auth.status }
      )
    }

    const body = await request.json()
    const { updates } = body as { updates: Array<{ moduleId: string; requiredRoles: UserRole[] }> }

    if (!Array.isArray(updates) || updates.length === 0) {
      return NextResponse.json(
        { success: false, error: '缺少更新数据', code: 'MISSING_DATA' },
        { status: 400 }
      )
    }

    const db = getDb()

    // 获取所有模块的父子关系
    const allModules = db.prepare('SELECT moduleId, parentId FROM menu_permissions').all() as Array<{ moduleId: string; parentId: string | null }>
    const moduleParentMap = new Map<string, string | null>()
    allModules.forEach(m => moduleParentMap.set(m.moduleId, m.parentId))

    // 构建更新后的角色映射
    const updateRoleMap = new Map<string, Set<string>>()
    updates.forEach(u => {
      updateRoleMap.set(u.moduleId, new Set(u.requiredRoles))
    })

    // 验证：如果子菜单允许某角色访问，父菜单也必须允许
    for (const [moduleId, roles] of updateRoleMap) {
      const parentId = moduleParentMap.get(moduleId)
      if (parentId) {
        const parentRoles = updateRoleMap.get(parentId)
        if (parentRoles) {
          for (const role of roles) {
            if (!parentRoles.has(role)) {
              // 找到父模块名称
              const parentModule = allModules.find(m => m.moduleId === parentId)
              const childModule = allModules.find(m => m.moduleId === moduleId)
              return NextResponse.json({
                success: false,
                error: `权限配置错误：模块"${childModule?.moduleId}"允许角色"${role}"访问，但其父菜单"${parentModule?.moduleId}"未允许该角色`,
                code: 'INVALID_PERMISSION_HIERARCHY'
              }, { status: 400 })
            }
          }
        }
      }
    }

    // 开启事务
    const updateStmt = db.prepare(
      'UPDATE menu_permissions SET requiredRoles = ?, updatedAt = CURRENT_TIMESTAMP WHERE moduleId = ?'
    )

    db.transaction(() => {
      for (const update of updates) {
        updateStmt.run(JSON.stringify(update.requiredRoles), update.moduleId)
      }
    })()

    return NextResponse.json({
      success: true,
      message: '权限配置保存成功',
    })
  } catch (error) {
    console.error('保存权限配置失败:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误', code: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}

// 初始化权限配置（如果数据库为空，则从默认配置导入）
export async function PUT(request: NextRequest) {
  try {
    const auth = await verifyAdmin(request)
    if (!auth.success) {
      return NextResponse.json(
        { success: false, error: auth.error, code: auth.code },
        { status: auth.status }
      )
    }

    const db = getDb()

    // 检查是否已有数据
    const count = db.prepare('SELECT COUNT(*) as count FROM menu_permissions').get() as { count: number }

    if (count.count > 0) {
      return NextResponse.json({
        success: false,
        error: '权限配置已存在，如需重置请先清空表',
        code: 'ALREADY_EXISTS',
      }, { status: 400 })
    }

    // 默认权限配置
    const defaultPermissions = [
      // 系统管理模块
      { moduleId: 'user-mgmt', modulePath: '/home/system/users', menuType: 'sidebar' as const, parentId: 'system', requiredRoles: JSON.stringify(['管理者']) },
      { moduleId: 'role-mgmt', modulePath: '/home/system/roles', menuType: 'sidebar' as const, parentId: 'system', requiredRoles: JSON.stringify(['管理者']) },
      { moduleId: 'settings', modulePath: null, menuType: 'sidebar' as const, parentId: 'system', requiredRoles: JSON.stringify(['管理者', '维护者']) },
      { moduleId: 'basic-settings', modulePath: '/home/system/settings/basic', menuType: 'submenu' as const, parentId: 'settings', requiredRoles: JSON.stringify(['管理者', '维护者']) },
      { moduleId: 'advanced-settings', modulePath: '/home/system/settings/advanced', menuType: 'submenu' as const, parentId: 'settings', requiredRoles: JSON.stringify(['管理者']) },
      // 智能运维模块
      { moduleId: 'ops-full', modulePath: null, menuType: 'sidebar' as const, parentId: 'smartops', requiredRoles: JSON.stringify(['操作者', '维护者', '检测者', '管理者']) },
      { moduleId: 'search-fill', modulePath: '/home/smartops/search-fill', menuType: 'submenu' as const, parentId: 'ops-full', requiredRoles: JSON.stringify(['操作者', '维护者', '检测者', '管理者']) },
      { moduleId: 'history', modulePath: '/home/smartops/history', menuType: 'submenu' as const, parentId: 'ops-full', requiredRoles: JSON.stringify(['维护者', '检测者', '管理者']) },
      { moduleId: 'spare-parts', modulePath: null, menuType: 'sidebar' as const, parentId: 'smartops', requiredRoles: JSON.stringify(['维护者', '管理者']) },
      { moduleId: 'inventory', modulePath: '/home/smartops/inventory', menuType: 'submenu' as const, parentId: 'spare-parts', requiredRoles: JSON.stringify(['维护者', '管理者']) },
      { moduleId: 'in-out', modulePath: '/home/smartops/in-out', menuType: 'submenu' as const, parentId: 'spare-parts', requiredRoles: JSON.stringify(['维护者', '管理者']) },
      // 运维配置与推送
      { moduleId: 'ops-config', modulePath: '/home/smartops/config', menuType: 'sidebar' as const, parentId: 'smartops', requiredRoles: JSON.stringify(['管理者', '维护者']) },
      { moduleId: 'ops-push', modulePath: null, menuType: 'sidebar' as const, parentId: 'smartops', requiredRoles: JSON.stringify(['操作者', '维护者', '检测者', '管理者']) },
      { moduleId: 'push-operator', modulePath: '/home/smartops/push/operator', menuType: 'submenu' as const, parentId: 'ops-push', requiredRoles: JSON.stringify(['操作者', '维护者', '检测者', '管理者']) },
      { moduleId: 'push-maintainer', modulePath: '/home/smartops/push/maintainer', menuType: 'submenu' as const, parentId: 'ops-push', requiredRoles: JSON.stringify(['维护者', '检测者', '管理者']) },
      { moduleId: 'push-inspector', modulePath: '/home/smartops/push/inspector', menuType: 'submenu' as const, parentId: 'ops-push', requiredRoles: JSON.stringify(['检测者', '管理者']) },
    ]

    const insertStmt = db.prepare(
      'INSERT INTO menu_permissions (moduleId, modulePath, menuType, parentId, requiredRoles) VALUES (?, ?, ?, ?, ?)'
    )

    db.transaction(() => {
      for (const perm of defaultPermissions) {
        insertStmt.run(perm.moduleId, perm.modulePath, perm.menuType, perm.parentId, perm.requiredRoles)
      }
    })()

    return NextResponse.json({
      success: true,
      message: '权限配置初始化成功',
      data: { count: defaultPermissions.length },
    })
  } catch (error) {
    console.error('初始化权限配置失败:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误', code: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}
