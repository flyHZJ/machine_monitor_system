/**
 * 用户登录API
 * POST /api/auth/login
 */

import { NextRequest, NextResponse } from 'next/server'
import { findUserByName } from '@/app/lib/db'
import { comparePassword, generateToken } from '@/app/lib/auth'

/**
 * 登录请求体类型
 */
interface LoginRequest {
  userName: string
  password: string
}

/**
 * 登录响应数据类型
 */
interface LoginResponse {
  success: boolean
  data?: {
    token: string
    user: {
      id: number
      userName: string
      role: string
      department: string
    }
  }
  message?: string
  error?: string
  code?: string
}

/**
 * 处理POST请求 - 用户登录
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // 解析请求体
    const body: LoginRequest = await request.json()
    const { userName, password } = body

    // 验证请求参数
    if (!userName || !password) {
      const response: LoginResponse = {
        success: false,
        error: '用户名和密码不能为空',
        code: 'MISSING_CREDENTIALS'
      }
      return NextResponse.json(response, { status: 400 })
    }

    // 查找用户
    const user = findUserByName(userName)
    if (!user) {
      const response: LoginResponse = {
        success: false,
        error: '用户名或密码错误',
        code: 'INVALID_CREDENTIALS'
      }
      return NextResponse.json(response, { status: 401 })
    }

    // 验证密码
    const isPasswordValid = await comparePassword(password, user.password)
    if (!isPasswordValid) {
      const response: LoginResponse = {
        success: false,
        error: '用户名或密码错误',
        code: 'INVALID_CREDENTIALS'
      }
      return NextResponse.json(response, { status: 401 })
    }

    // 生成JWT Token
    const token = generateToken(user.id, user.userName, user.role)

    // 返回成功响应
    const response: LoginResponse = {
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          userName: user.userName,
          role: user.role,
          department: user.department
        }
      },
      message: '登录成功'
    }

    return NextResponse.json(response, { status: 200 })

  } catch (error) {
    console.error('登录失败:', error)

    const response: LoginResponse = {
      success: false,
      error: '服务器内部错误',
      code: 'INTERNAL_ERROR'
    }

    return NextResponse.json(response, { status: 500 })
  }
}
