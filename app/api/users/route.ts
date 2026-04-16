/**
 * 用户管理 API - 获取用户列表
 * 支持分页、搜索、角色筛选
 * 只有管理者可以访问
 */

import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

// 每页默认数量
const DEFAULT_PAGE_SIZE = 10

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

export async function GET(request: NextRequest) {
  try {
    // 验证登录
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: '未登录', code: 'UNAUTHORIZED' },
        { status: 401 }
      )
    }

    const token = authHeader.split(' ')[1]
    let payload
    try {
      payload = verifyToken(token)
    } catch {
      return NextResponse.json(
        { success: false, error: 'Token无效或已过期', code: 'TOKEN_INVALID' },
        { status: 401 }
      )
    }

    // 验证权限 - 根据 menu_permissions 表动态判断
    if (!checkModulePermission(payload.role, 'user-mgmt')) {
      return NextResponse.json(
        { success: false, error: '无权限访问', code: 'FORBIDDEN' },
        { status: 403 }
      )
    }

    // 获取查询参数
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const pageSize = parseInt(searchParams.get('pageSize') || String(DEFAULT_PAGE_SIZE), 10)
    const userName = searchParams.get('userName') || ''
    const role = searchParams.get('role') || ''

    const db = getDb()

    // 构建查询条件
    const conditions: string[] = []
    const params: (string | number)[] = []

    if (userName) {
      conditions.push('userName LIKE ?')
      params.push(`%${userName}%`)
    }

    if (role) {
      conditions.push('role = ?')
      params.push(role)
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

    // 查询总数
    const countSql = `SELECT COUNT(*) as total FROM user_info ${whereClause}`
    const countResult = db.prepare(countSql).get(...params) as { total: number }
    const total = countResult.total

    // 查询数据（不包含密码字段）
    const offset = (page - 1) * pageSize
    const dataSql = `
      SELECT id, userName, role, department, createdAt, updatedAt
      FROM user_info
      ${whereClause}
      ORDER BY createdAt DESC
      LIMIT ? OFFSET ?
    `
    const users = db.prepare(dataSql).all(...params, pageSize, offset)

    return NextResponse.json({
      success: true,
      data: {
        list: users,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      },
    })
  } catch (error) {
    console.error('获取用户列表失败:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误', code: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}
