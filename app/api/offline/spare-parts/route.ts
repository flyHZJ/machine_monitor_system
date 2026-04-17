/**
 * 备件 API
 * GET: 获取备件列表（可选按partId筛选）
 * POST: 新增备件
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

type UserRole = '操作者' | '维护者' | '检测者' | '管理者'

// 备件管理需要的角色权限
const VIEW_ROLES: UserRole[] = ['操作者', '维护者', '检测者', '管理者']
const MANAGE_ROLES: UserRole[] = ['维护者', '管理者']

async function verifyRequest(request: NextRequest, requireManage: boolean = false) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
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
  const auth = await verifyRequest(request, false)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const { searchParams } = new URL(request.url)
    const partId = searchParams.get('partId')

    const db = getDb()
    if (partId) {
      const spareParts = db.prepare('SELECT * FROM offline_spare_parts WHERE partId = ?').all(Number(partId))
      return NextResponse.json({ success: true, data: spareParts, message: '获取成功' })
    }

    const spareParts = db.prepare('SELECT * FROM offline_spare_parts ORDER BY id DESC').all()
    return NextResponse.json({ success: true, data: spareParts, message: '获取成功' })
  } catch (error) {
    console.error('获取备件列表失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyRequest(request, true)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const { partId, itemName, model, spec, brand, quantity, price, cycleDays } = body

    if (!partId || !itemName) {
      return NextResponse.json({ success: false, error: '缺少必填参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()

    // 重名检查：同一部件下备件名称不能重复
    const existing = db.prepare(
      'SELECT id FROM offline_spare_parts WHERE partId = ? AND itemName = ?'
    ).get(partId, itemName)
    if (existing) {
      return NextResponse.json({ success: false, error: '该备件名称已存在', code: 'DUPLICATE_NAME' }, { status: 400 })
    }

    const d = new Date()
    const now = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`
    const result = db.prepare(`
      INSERT INTO offline_spare_parts (partId, itemName, model, spec, brand, quantity, price, cycleDays, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(partId, itemName, model || null, spec || null, brand || null, quantity || 0, price || 0, cycleDays || 0, now, now)

    return NextResponse.json({
      success: true,
      data: { id: result.lastInsertRowid },
      message: '创建成功'
    }, { status: 201 })
  } catch (error) {
    console.error('创建备件失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}