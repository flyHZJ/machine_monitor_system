/**
 * 运维记录 API
 * GET: 获取运维记录列表（支持分页、筛选）
 * POST: 新增运维记录
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

type UserRole = '操作者' | '维护者' | '检测者' | '管理者'

// 运维记录需要的角色权限（所有登录用户都可以提交记录）
const VIEW_ROLES: UserRole[] = ['操作者', '维护者', '检测者', '管理者']
const MANAGE_ROLES: UserRole[] = ['操作者', '维护者', '检测者', '管理者']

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
  const auth = await verifyRequest(request, false) // GET 只需要查看权限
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
    const itemId = searchParams.get('itemId')
    const partId = searchParams.get('partId')
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '14')

    const db = getDb()
    let whereClause = '1=1'
    const params: any[] = []

    if (itemId) {
      whereClause += ' AND r.itemId = ?'
      params.push(Number(itemId))
    }
    if (partId) {
      whereClause += ' AND r.partId = ?'
      params.push(Number(partId))
    }
    if (partName) {
      whereClause += ' AND p.partName LIKE ?'
      params.push(`%${partName}%`)
    }
    if (itemName) {
      whereClause += ' AND ci.itemName LIKE ?'
      params.push(`%${itemName}%`)
    }
    if (recordUser) {
      whereClause += ' AND r.recordUserName LIKE ?'
      params.push(`%${recordUser}%`)
    }
    if (department) {
      whereClause += ' AND r.recordDepartment LIKE ?'
      params.push(`%${department}%`)
    }
    if (startDate) {
      whereClause += ' AND r.recordTime >= ?'
      params.push(startDate)
    }
    if (endDate) {
      whereClause += ' AND r.recordTime <= ?'
      params.push(endDate)
    }

    // 获取总数
    const countSql = `
      SELECT COUNT(*) as total FROM offline_data_record r
      JOIN offline_parts p ON r.partId = p.id
      JOIN offline_config_items ci ON r.itemId = ci.id
      WHERE ${whereClause}
    `
    const countResult = db.prepare(countSql).get(...params) as { total: number }
    const total = countResult.total

    // 获取分页数据
    const offset = (page - 1) * pageSize
    const dataSql = `
      SELECT r.*, p.partName, ci.itemName, ci.dataUnit, ci.dataType
      FROM offline_data_record r
      JOIN offline_parts p ON r.partId = p.id
      JOIN offline_config_items ci ON r.itemId = ci.id
      WHERE ${whereClause}
      ORDER BY r.recordTime DESC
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
    console.error('获取运维记录失败:', error)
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
    const { partId, itemId, recordValue, recordUserId, recordUserName, recordDepartment, operationRole, remark } = body

    if (!partId || !itemId || recordValue === undefined || recordValue === null || recordValue === '' || !recordUserId) {
      return NextResponse.json({ success: false, error: '缺少必填参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    // 使用本地时间（避免UTC与本地时区差异）
    const d = new Date()
    const recordTime = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`

    const db = getDb()
    const result = db.prepare(`
      INSERT INTO offline_data_record (partId, itemId, recordValue, recordUserId, recordUserName, recordDepartment, operationRole, remark, recordTime)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(partId, itemId, recordValue, recordUserId, recordUserName, recordDepartment, operationRole, remark || null, recordTime)

    return NextResponse.json({
      success: true,
      data: { id: result.lastInsertRowid },
      message: '记录成功'
    }, { status: 201 })
  } catch (error) {
    console.error('创建运维记录失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}