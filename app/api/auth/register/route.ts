/**
 * 用户注册API
 * POST /api/auth/register
 */

import { NextRequest, NextResponse } from 'next/server'
import { findUserByName, createUser } from '@/app/lib/db'
import { hashPassword, verifyToken, extractTokenFromHeader } from '@/app/lib/auth'

interface RegisterRequest {
  userName: string
  password: string
  role: '操作者' | '维护者' | '检测者' | '管理者'
  department: string
}

interface RegisterResponse {
  success: boolean
  data?: { id: number; userName: string; role: string; department: string }
  message?: string
  error?: string
  code?: string
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // 从Authorization头中提取token
    const authHeader = request.headers.get('authorization')
    const token = extractTokenFromHeader(authHeader)

    if (!token) {
      return NextResponse.json({
        success: false,
        error: '未提供认证令牌',
        code: 'MISSING_TOKEN'
      }, { status: 401 })
    }

    // 验证token
    let adminPayload
    try {
      adminPayload = verifyToken(token)
    } catch {
      return NextResponse.json({
        success: false,
        error: '无效的认证令牌',
        code: 'INVALID_TOKEN'
      }, { status: 401 })
    }

    // 验证是否为管理员
    if (adminPayload.role !== '管理者') {
      return NextResponse.json({
        success: false,
        error: '只有管理员可以注册新用户',
        code: 'UNAUTHORIZED'
      }, { status: 403 })
    }

    const body: RegisterRequest = await request.json()
    const { userName, password, role, department } = body

    if (!userName || !password || !role || !department) {
      return NextResponse.json({
        success: false,
        error: '新用户信息不完整',
        code: 'MISSING_USER_INFO'
      }, { status: 400 })
    }

    // 密码强度验证：至少6位，包含字母和数字
    if (password.length < 6) {
      return NextResponse.json({
        success: false,
        error: '密码长度至少6位',
        code: 'WEAK_PASSWORD'
      }, { status: 400 })
    }
    if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
      return NextResponse.json({
        success: false,
        error: '密码必须包含字母和数字',
        code: 'WEAK_PASSWORD'
      }, { status: 400 })
    }

    const existingUser = findUserByName(userName)
    if (existingUser) {
      return NextResponse.json({
        success: false,
        error: '用户名已存在',
        code: 'USERNAME_EXISTS'
      }, { status: 409 })
    }

    const validRoles = ['操作者', '维护者', '检测者', '管理者']
    if (!validRoles.includes(role)) {
      return NextResponse.json({
        success: false,
        error: '无效的用户角色',
        code: 'INVALID_ROLE'
      }, { status: 400 })
    }

    const hashedPassword = await hashPassword(password)
    const createdUser = createUser({
      userName,
      password: hashedPassword,
      role,
      department
    })

    return NextResponse.json({
      success: true,
      data: {
        id: createdUser.id,
        userName: createdUser.userName,
        role: createdUser.role,
        department: createdUser.department
      },
      message: '用户注册成功'
    }, { status: 201 })

  } catch (error) {
    console.error('用户注册失败:', error)
    return NextResponse.json({
      success: false,
      error: '服务器内部错误',
      code: 'INTERNAL_ERROR'
    }, { status: 500 })
  }
}
