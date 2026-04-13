/**
 * 用户注册API
 * POST /api/auth/register
 */

import { NextRequest, NextResponse } from 'next/server'
import { findUserByName, createUser } from '@/app/lib/db'
import { hashPassword } from '@/app/lib/auth'

interface RegisterRequest {
  adminName: string
  newUser: {
    userName: string
    password: string
    role: '操作者' | '维护者' | '检测者' | '管理者'
    department: string
  }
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
    const body: RegisterRequest = await request.json()
    const { adminName, newUser } = body

    if (!adminName) {
      return NextResponse.json({
        success: false,
        error: '缺少管理员信息',
        code: 'MISSING_ADMIN'
      }, { status: 400 })
    }

    if (!newUser?.userName || !newUser?.password || !newUser?.role || !newUser?.department) {
      return NextResponse.json({
        success: false,
        error: '新用户信息不完整',
        code: 'MISSING_USER_INFO'
      }, { status: 400 })
    }

    const admin = findUserByName(adminName)
    if (!admin || admin.role !== '管理者') {
      return NextResponse.json({
        success: false,
        error: '未授权的操作',
        code: 'UNAUTHORIZED'
      }, { status: 403 })
    }

    const existingUser = findUserByName(newUser.userName)
    if (existingUser) {
      return NextResponse.json({
        success: false,
        error: '用户名已存在',
        code: 'USERNAME_EXISTS'
      }, { status: 409 })
    }

    const validRoles = ['操作者', '维护者', '检测者', '管理者']
    if (!validRoles.includes(newUser.role)) {
      return NextResponse.json({
        success: false,
        error: '无效的用户角色',
        code: 'INVALID_ROLE'
      }, { status: 400 })
    }

    const hashedPassword = await hashPassword(newUser.password)
    const createdUser = createUser({
      userName: newUser.userName,
      password: hashedPassword,
      role: newUser.role,
      department: newUser.department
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
