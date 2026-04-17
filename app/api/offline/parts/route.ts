/**
 * 部件管理 API
 * GET: 获取部件列表
 * POST: 新增部件
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

type UserRole = '操作者' | '维护者' | '检测者' | '管理者'

// 部件管理需要的角色权限（维护者和管理者可以管理，操作者和检测者只能查看）
const VIEW_ROLES: UserRole[] = ['操作者', '维护者', '检测者', '管理者']
const MANAGE_ROLES: UserRole[] = ['维护者', '管理者']

async function verifyRequest(request: NextRequest, requireManage: boolean = false) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) {
    return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  }
  try {
    const payload = verifyToken(token)
    const allowedRoles = requireManage ? MANAGE_ROLES : VIEW_ROLES
    if (!allowedRoles.includes(payload.role as UserRole)) {
      return { success: false, error: '无权限访问', code: 'FORBIDDEN', status: 403 }
    }
    return { success: true, payload }
  } catch {
    return { success: false, error: 'Token无效', code: 'TOKEN_INVALID', status: 401 }
  }
}

export async function GET(request: NextRequest) {
  const auth = await verifyRequest(request, false) // GET 只需要查看权限
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const db = getDb()
    const parts = db.prepare('SELECT * FROM offline_parts ORDER BY id DESC').all()
    return NextResponse.json({ success: true, data: parts, message: '获取成功' })
  } catch (error) {
    console.error('获取部件列表失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyRequest(request, true) // POST 需要管理权限
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const { partName } = body
    if (!partName) {
      return NextResponse.json({ success: false, error: '部件名称不能为空', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()
    // 检查是否已存在
    const existing = db.prepare('SELECT id FROM offline_parts WHERE partName = ?').get(partName)
    if (existing) {
      return NextResponse.json({ success: false, error: '部件已存在', code: 'DUPLICATE' }, { status: 400 })
    }

    const d = new Date()
    const now = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`
    const result = db.prepare('INSERT INTO offline_parts (partName, createdAt, updatedAt) VALUES (?, ?, ?)').run(partName, now, now)
    return NextResponse.json({
      success: true,
      data: { id: result.lastInsertRowid, partName },
      message: '创建成功'
    }, { status: 201 })
  } catch (error) {
    console.error('创建部件失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}