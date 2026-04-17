/**
 * 运维记录详情 API
 * PUT: 更新记录时间（供测试用）
 * DELETE: 删除记录
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

type UserRole = '操作者' | '维护者' | '检测者' | '管理者'

// 运维记录详情需要的角色权限
const MANAGE_ROLES: UserRole[] = ['维护者', '检测者', '管理者']

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  try {
    const payload = verifyToken(token)
    if (!MANAGE_ROLES.includes(payload.role as UserRole)) {
      return { success: false, error: '无权限访问', code: 'FORBIDDEN', status: 403 }
    }
    return { success: true, payload }
  } catch {
    return { success: false, error: 'Token无效', code: 'TOKEN_INVALID', status: 401 }
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const { recordTime } = body

    if (!recordTime) {
      return NextResponse.json({ success: false, error: '缺少recordTime参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()
    db.prepare('UPDATE offline_data_record SET recordTime = ? WHERE id = ?').run(recordTime, Number(id))

    return NextResponse.json({ success: true, message: '更新成功' })
  } catch (error) {
    console.error('更新运维记录失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const db = getDb()
    db.prepare('DELETE FROM offline_data_record WHERE id = ?').run(Number(id))
    return NextResponse.json({ success: true, message: '删除成功' })
  } catch (error) {
    console.error('删除运维记录失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}
