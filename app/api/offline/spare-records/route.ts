/**
 * 备件领用记录 API
 * GET: 获取备件领用记录列表（支持分页、筛选）
 * POST: 新增领用记录（自动扣减库存）
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

type UserRole = '操作者' | '维护者' | '检测者' | '管理者'

// 备件领用记录需要的角色权限
const VIEW_ROLES: UserRole[] = ['维护者', '管理者']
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
    const partName = searchParams.get('partName') || ''
    const itemName = searchParams.get('itemName') || ''
    const recordUser = searchParams.get('recordUser') || ''
    const department = searchParams.get('department') || ''
    const startDate = searchParams.get('startDate') || ''
    const endDate = searchParams.get('endDate') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '14')

    const db = getDb()
    let whereClause = '1=1'
    const params: any[] = []

    if (partName) {
      whereClause += ' AND p.partName LIKE ?'
      params.push(`%${partName}%`)
    }
    if (itemName) {
      whereClause += ' AND sp.itemName LIKE ?'
      params.push(`%${itemName}%`)
    }
    if (recordUser) {
      whereClause += ' AND sr.recordUserName LIKE ?'
      params.push(`%${recordUser}%`)
    }
    if (department) {
      whereClause += ' AND sr.recordDepartment LIKE ?'
      params.push(`%${department}%`)
    }
    if (startDate) {
      whereClause += ' AND sr.recordTime >= ?'
      params.push(startDate)
    }
    if (endDate) {
      whereClause += ' AND sr.recordTime <= ?'
      params.push(endDate)
    }

    const countSql = `
      SELECT COUNT(*) as total FROM offline_spare_record sr
      JOIN offline_parts p ON sr.partId = p.id
      JOIN offline_spare_parts sp ON sr.spareId = sp.id
      WHERE ${whereClause}
    `
    const countResult = db.prepare(countSql).get(...params) as { total: number }
    const total = countResult.total

    const offset = (page - 1) * pageSize
    const dataSql = `
      SELECT sr.*, p.partName, sp.itemName, sp.model, sp.brand, sp.spec, sp.price, sp.cycleDays, sp.quantity as remainQuantity
      FROM offline_spare_record sr
      JOIN offline_parts p ON sr.partId = p.id
      JOIN offline_spare_parts sp ON sr.spareId = sp.id
      WHERE ${whereClause}
      ORDER BY sr.recordTime DESC
      LIMIT ? OFFSET ?
    `
    const records = db.prepare(dataSql).all(...params, pageSize, offset)

    return NextResponse.json({
      success: true,
      data: {
        list: records,
        pagination: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) }
      },
      message: '获取成功'
    })
  } catch (error) {
    console.error('获取备件领用记录失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyRequest(request, true)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) {
      return NextResponse.json({ success: false, error: '缺少id参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()
    // 获取领用记录以恢复库存
    const record = db.prepare('SELECT * FROM offline_spare_record WHERE id = ?').get(Number(id)) as any
    if (!record) {
      return NextResponse.json({ success: false, error: '记录不存在', code: 'NOT_FOUND' }, { status: 404 })
    }

    // 恢复库存
    const d = new Date()
    const now = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`
    db.prepare('UPDATE offline_spare_parts SET quantity = quantity + 1, updatedAt = ? WHERE id = ?').run(now, record.spareId)
    // 删除记录
    db.prepare('DELETE FROM offline_spare_record WHERE id = ?').run(Number(id))

    return NextResponse.json({ success: true, message: '删除成功' })
  } catch (error) {
    console.error('删除备件领用记录失败:', error)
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
    const { partId, spareId, recordUserId, recordUserName, recordDepartment } = body

    if (!partId || !spareId || !recordUserId) {
      return NextResponse.json({ success: false, error: '缺少必填参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()

    // 检查库存
    const spare = db.prepare('SELECT quantity FROM offline_spare_parts WHERE id = ?').get(spareId) as { quantity: number } | undefined
    if (!spare) {
      return NextResponse.json({ success: false, error: '备件不存在', code: 'NOT_FOUND' }, { status: 404 })
    }
    if (spare.quantity <= 0) {
      return NextResponse.json({ success: false, error: '库存为0，无法领用', code: 'OUT_OF_STOCK' }, { status: 400 })
    }

    // 扣减库存
    const d = new Date()
    const now = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`
    db.prepare('UPDATE offline_spare_parts SET quantity = quantity - 1, updatedAt = ? WHERE id = ?').run(now, spareId)

    // 记录领用
    const result = db.prepare(`
      INSERT INTO offline_spare_record (partId, spareId, recordUserId, recordUserName, recordDepartment, recordTime)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(partId, spareId, recordUserId, recordUserName, recordDepartment, now)

    return NextResponse.json({
      success: true,
      data: { id: result.lastInsertRowid, remainingQuantity: spare.quantity - 1 },
      message: '领用成功'
    }, { status: 201 })
  } catch (error) {
    console.error('创建备件领用记录失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}