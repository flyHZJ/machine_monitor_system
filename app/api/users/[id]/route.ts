/**
 * 用户管理 API - 单个用户操作
 * GET: 获取用户详情
 * PUT: 更新用户信息
 * DELETE: 删除用户
 * 权限根据 menu_permissions 表动态判断
 */

import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'
import bcrypt from 'bcrypt'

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

// 验证管理员权限的通用函数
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

  if (!checkModulePermission(payload.role, 'user-mgmt')) {
    return { success: false, error: '无权限访问', code: 'FORBIDDEN', status: 403 }
  }

  return { success: true, payload }
}

// 获取用户详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyAdmin(request)
    if (!auth.success) {
      return NextResponse.json(
        { success: false, error: auth.error, code: auth.code },
        { status: auth.status }
      )
    }

    const { id } = await params
    const userId = parseInt(id, 10)
    if (isNaN(userId)) {
      return NextResponse.json(
        { success: false, error: '无效的用户ID', code: 'INVALID_ID' },
        { status: 400 }
      )
    }

    const db = getDb()
    const user = db.prepare(
      'SELECT id, userName, role, department, createdAt, updatedAt FROM user_info WHERE id = ?'
    ).get(userId)

    if (!user) {
      return NextResponse.json(
        { success: false, error: '用户不存在', code: 'USER_NOT_FOUND' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data: user })
  } catch (error) {
    console.error('获取用户详情失败:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误', code: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}

// 更新用户信息
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyAdmin(request)
    if (!auth.success) {
      return NextResponse.json(
        { success: false, error: auth.error, code: auth.code },
        { status: auth.status }
      )
    }

    const { id } = await params
    const userId = parseInt(id, 10)
    if (isNaN(userId)) {
      return NextResponse.json(
        { success: false, error: '无效的用户ID', code: 'INVALID_ID' },
        { status: 400 }
      )
    }

    const body = await request.json()
    const { userName, role, department, password } = body

    // 验证必填字段
    if (!userName || !role || !department) {
      return NextResponse.json(
        { success: false, error: '用户名、角色和部门不能为空', code: 'MISSING_FIELDS' },
        { status: 400 }
      )
    }

    // 验证角色有效性
    const validRoles = ['操作者', '维护者', '检测者', '管理者']
    if (!validRoles.includes(role)) {
      return NextResponse.json(
        { success: false, error: '无效的角色', code: 'INVALID_ROLE' },
        { status: 400 }
      )
    }

    const db = getDb()

    // 检查用户是否存在
    const existingUser = db.prepare('SELECT id, userName FROM user_info WHERE id = ?').get(userId) as { id: number, userName: string } | undefined
    if (!existingUser) {
      return NextResponse.json(
        { success: false, error: '用户不存在', code: 'USER_NOT_FOUND' },
        { status: 404 }
      )
    }

    // 不能修改内置ROOT管理员的任何信息
    if (existingUser.userName === 'ROOT') {
      return NextResponse.json(
        { success: false, error: '不能修改内置管理员ROOT的信息', code: 'CANNOT_MODIFY_ROOT' },
        { status: 400 }
      )
    }

    // 检查用户名是否被其他用户使用
    const duplicateUser = db.prepare('SELECT id FROM user_info WHERE userName = ? AND id != ?').get(userName, userId)
    if (duplicateUser) {
      return NextResponse.json(
        { success: false, error: '用户名已被使用', code: 'DUPLICATE_USERNAME' },
        { status: 400 }
      )
    }

    // 构建更新语句
    let updateSql: string
    let updateParams: (string | number)[]

    if (password && password.trim() !== '') {
      // 同时更新密码
      const hashedPassword = await bcrypt.hash(password, 10)
      updateSql = 'UPDATE user_info SET userName = ?, role = ?, department = ?, password = ? WHERE id = ?'
      updateParams = [userName, role, department, hashedPassword, userId]
    } else {
      // 不更新密码
      updateSql = 'UPDATE user_info SET userName = ?, role = ?, department = ? WHERE id = ?'
      updateParams = [userName, role, department, userId]
    }

    db.prepare(updateSql).run(...updateParams)

    // 获取更新后的用户信息
    const updatedUser = db.prepare(
      'SELECT id, userName, role, department, createdAt, updatedAt FROM user_info WHERE id = ?'
    ).get(userId)

    return NextResponse.json({
      success: true,
      data: updatedUser,
      message: '用户信息更新成功',
    })
  } catch (error) {
    console.error('更新用户失败:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误', code: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}

// 删除用户
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyAdmin(request)
    if (!auth.success) {
      return NextResponse.json(
        { success: false, error: auth.error, code: auth.code },
        { status: auth.status }
      )
    }

    const { id } = await params
    const userId = parseInt(id, 10)
    if (isNaN(userId)) {
      return NextResponse.json(
        { success: false, error: '无效的用户ID', code: 'INVALID_ID' },
        { status: 400 }
      )
    }

    const db = getDb()

    // 检查用户是否存在
    const existingUser = db.prepare('SELECT id, userName FROM user_info WHERE id = ?').get(userId) as { id: number, userName: string } | undefined
    if (!existingUser) {
      return NextResponse.json(
        { success: false, error: '用户不存在', code: 'USER_NOT_FOUND' },
        { status: 404 }
      )
    }

    // 不能删除内置ROOT管理员
    if (existingUser.userName === 'ROOT') {
      return NextResponse.json(
        { success: false, error: '不能删除内置管理员ROOT', code: 'CANNOT_DELETE_ROOT' },
        { status: 400 }
      )
    }

    // 不能删除自己
    if (auth.payload && (auth.payload as { userId?: number }).userId === userId) {
      return NextResponse.json(
        { success: false, error: '不能删除当前登录的用户', code: 'CANNOT_DELETE_SELF' },
        { status: 400 }
      )
    }

    // 不能删除最后一个管理员
    const adminCount = db.prepare("SELECT COUNT(*) as count FROM user_info WHERE role = '管理者'").get() as { count: number }
    const targetUser = db.prepare('SELECT role FROM user_info WHERE id = ?').get(userId) as { role: string } | undefined
    if (targetUser && targetUser.role === '管理者' && adminCount.count <= 1) {
      return NextResponse.json(
        { success: false, error: '不能删除最后一个管理员', code: 'LAST_ADMIN' },
        { status: 400 }
      )
    }

    // 执行删除
    db.prepare('DELETE FROM user_info WHERE id = ?').run(userId)

    return NextResponse.json({
      success: true,
      message: '用户删除成功',
      data: { id: userId, userName: (existingUser as { userName: string }).userName },
    })
  } catch (error) {
    console.error('删除用户失败:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误', code: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}
