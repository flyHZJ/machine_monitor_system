/**
 * 动态菜单 API
 * GET /api/menu
 * 返回当前登录用户的动态菜单树和可访问路径列表
 * 数据来源于数据库 menu_permissions 表，合并静态配置中的名称和图标
 */

import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'
import { menuPermissions } from '@/app/config/permissions'

export interface MenuItem {
  id: string
  label: string
  icon: string
  path?: string
  parentId?: string | null
  children?: MenuItem[]
}

// 从静态配置中查找模块的显示名称和图标
function findModuleMeta(moduleId: string): { moduleName: string; icon: string } | null {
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
  return null
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = extractTokenFromHeader(authHeader)

    if (!token) {
      return NextResponse.json(
        { success: false, error: '未登录', code: 'UNAUTHORIZED' },
        { status: 401 }
      )
    }

    let payload
    try {
      payload = verifyToken(token)
    } catch {
      return NextResponse.json(
        { success: false, error: 'Token无效或已过期', code: 'TOKEN_INVALID' },
        { status: 401 }
      )
    }

    const db = getDb()
    const rows = db.prepare(
      'SELECT moduleId, modulePath, menuType, parentId, requiredRoles FROM menu_permissions ORDER BY id'
    ).all() as Array<{
      moduleId: string
      modulePath: string | null
      menuType: 'top' | 'sidebar' | 'submenu'
      parentId: string | null
      requiredRoles: string
    }>

    // 过滤出当前角色有权限的项
    const accessibleRows = rows.filter((row) => {
      const roles = JSON.parse(row.requiredRoles) as string[]
      return roles.includes(payload.role)
    })

    // 收集所有可访问路径
    const accessiblePaths: string[] = []
    accessibleRows.forEach((row) => {
      if (row.modulePath) accessiblePaths.push(row.modulePath)
    })

    // 构建菜单树
    const itemMap = new Map<string, MenuItem>()
    const tree: MenuItem[] = []

    accessibleRows.forEach((row) => {
      const meta = findModuleMeta(row.moduleId)
      itemMap.set(row.moduleId, {
        id: row.moduleId,
        label: meta?.moduleName || row.moduleId,
        icon: meta?.icon || '📁',
        path: row.modulePath || undefined,
        parentId: row.parentId,
      })
    })

    accessibleRows.forEach((row) => {
      const item = itemMap.get(row.moduleId)!
      if (row.parentId && itemMap.has(row.parentId)) {
        const parent = itemMap.get(row.parentId)!
        if (!parent.children) parent.children = []
        parent.children.push(item)
      } else {
        tree.push(item)
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        menuTree: tree,
        accessiblePaths,
      },
    })
  } catch (error) {
    console.error('获取菜单失败:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误', code: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}
