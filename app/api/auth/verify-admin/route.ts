/**
 * 管理员身份验证API
 * POST /api/auth/verify-admin
 */

import { NextRequest, NextResponse } from 'next/server'
import { findUserByName } from '@/app/lib/db'
import { comparePassword, generateToken } from '@/app/lib/auth'

interface VerifyAdminRequest {
  userName: string
  password: string
}

interface VerifyAdminResponse {
  success: boolean
  data?: { verified: boolean; adminName: string; adminRole: string; token: string }
  message?: string
  error?: string
  code?: string
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body: VerifyAdminRequest = await request.json()
    const { userName, password } = body

    if (!userName || !password) {
      return NextResponse.json({
        success: false,
        error: '用户名和密码不能为空',
        code: 'MISSING_CREDENTIALS'
      }, { status: 400 })
    }

    const user = findUserByName(userName)
    if (!user) {
      return NextResponse.json({
        success: false,
        error: '管理员验证失败',
        code: 'INVALID_ADMIN'
      }, { status: 401 })
    }

    const isPasswordValid = await comparePassword(password, user.password)
    if (!isPasswordValid) {
      return NextResponse.json({
        success: false,
        error: '管理员验证失败',
        code: 'INVALID_ADMIN'
      }, { status: 401 })
    }

    if (user.role !== '管理者') {
      return NextResponse.json({
        success: false,
        error: '只有管理者可以注册新用户',
        code: 'NOT_ADMIN'
      }, { status: 403 })
    }

    // 生成JWT Token
    const token = generateToken(user.id, user.userName, user.role)

    return NextResponse.json({
      success: true,
      data: { verified: true, adminName: user.userName, adminRole: user.role, token },
      message: '管理员验证成功'
    }, { status: 200 })

  } catch (error) {
    console.error('管理员验证失败:', error)
    return NextResponse.json({
      success: false,
      error: '服务器内部错误',
      code: 'INTERNAL_ERROR'
    }, { status: 500 })
  }
}
