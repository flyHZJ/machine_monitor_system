/**
 * 获取当前用户信息API
 * GET /api/auth/me
 */

import { NextRequest, NextResponse } from 'next/server'
import { findUserById } from '@/app/lib/db'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'

interface MeResponse {
  success: boolean
  data?: { id: number; userName: string; role: string; department: string }
  message?: string
  error?: string
  code?: string
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const authHeader = request.headers.get('authorization')
    const token = extractTokenFromHeader(authHeader)

    if (!token) {
      return NextResponse.json({
        success: false,
        error: '缺少认证令牌',
        code: 'MISSING_TOKEN'
      }, { status: 401 })
    }

    let payload
    try {
      payload = verifyToken(token)
    } catch (error) {
      return NextResponse.json({
        success: false,
        error: '令牌无效或已过期',
        code: 'INVALID_TOKEN'
      }, { status: 401 })
    }

    const user = findUserById(payload.userId)
    if (!user) {
      return NextResponse.json({
        success: false,
        error: '用户不存在',
        code: 'USER_NOT_FOUND'
      }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      data: {
        id: user.id,
        userName: user.userName,
        role: user.role,
        department: user.department
      },
      message: '获取成功'
    }, { status: 200 })

  } catch (error) {
    console.error('获取用户信息失败:', error)
    return NextResponse.json({
      success: false,
      error: '服务器内部错误',
      code: 'INTERNAL_ERROR'
    }, { status: 500 })
  }
}
