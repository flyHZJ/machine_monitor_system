/**
 * 配置项目 API
 * GET: 获取配置项目列表（可选按partId筛选）
 * POST: 新增配置项目
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

type UserRole = '操作者' | '维护者' | '检测者' | '管理者'

// 配置项目需要的角色权限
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
    const category = searchParams.get('category')

    const db = getDb()
    let sql = 'SELECT * FROM offline_config_items WHERE 1=1'
    const params: any[] = []

    if (partId) {
      sql += ' AND partId = ?'
      params.push(Number(partId))
    }
    if (category) {
      sql += ' AND category = ?'
      params.push(category)
    }

    sql += ' ORDER BY id DESC'
    const items = db.prepare(sql).all(...params)
    return NextResponse.json({ success: true, data: items, message: '获取成功' })
  } catch (error) {
    console.error('获取配置项目失败:', error)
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
    const { partId, itemName, dataType, dataUnit, initialValue, remark, category, operationRole } = body

    if (!partId || !itemName || !dataType || !category) {
      return NextResponse.json({ success: false, error: '缺少必填参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()

    // 重名检查：同一部件下同类目中项目名不能重复
    const existing = db.prepare(
      'SELECT id FROM offline_config_items WHERE partId = ? AND category = ? AND itemName = ?'
    ).get(partId, category, itemName)
    if (existing) {
      return NextResponse.json({ success: false, error: '该项目名称已存在', code: 'DUPLICATE_NAME' }, { status: 400 })
    }

    const d = new Date()
    const now = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`
    const result = db.prepare(`
      INSERT INTO offline_config_items (partId, itemName, dataType, dataUnit, initialValue, remark, category, operationRole, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(partId, itemName, dataType, dataUnit || null, initialValue || null, remark || null, category, operationRole || null, now, now)

    return NextResponse.json({
      success: true,
      data: { id: result.lastInsertRowid },
      message: '创建成功'
    }, { status: 201 })
  } catch (error) {
    console.error('创建配置项目失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}