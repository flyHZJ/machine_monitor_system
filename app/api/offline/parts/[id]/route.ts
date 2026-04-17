/**
 * 部件详情 API
 * GET: 获取部件详情（含配置项目和备件）
 * PUT: 更新部件
 * DELETE: 删除部件
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

type UserRole = '操作者' | '维护者' | '检测者' | '管理者'

// 部件详情需要的角色权限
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

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await verifyRequest(request, false) // GET 只需要查看权限
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const db = getDb()
    const part = db.prepare('SELECT * FROM offline_parts WHERE id = ?').get(Number(id))
    if (!part) {
      return NextResponse.json({ success: false, error: '部件不存在', code: 'NOT_FOUND' }, { status: 404 })
    }

    // 获取基本信息项目
    const basicItems = db.prepare('SELECT * FROM offline_config_items WHERE partId = ? AND category = ?').all(Number(id), 'basic')
    // 获取运维信息项目（先查所有配置项，再查关联的策略）
    const maintenanceConfigItems = db.prepare('SELECT * FROM offline_config_items WHERE partId = ? AND category = ?').all(Number(id), 'maintenance') as any[]
    const maintenanceStrategies = db.prepare(`
      SELECT * FROM offline_maintenance_strategy
      WHERE configItemId IN (SELECT id FROM offline_config_items WHERE partId = ? AND category = 'maintenance')
      ORDER BY threshold ASC
    `).all(Number(id)) as any[]
    // 将策略分组到对应的配置项（按阈值排序）
    const maintenanceItems = maintenanceConfigItems.map(item => ({
      ...item,
      strategies: maintenanceStrategies.filter(s => s.configItemId === item.id).sort((a, b) => a.threshold - b.threshold)
    }))
    // 获取备件信息
    const spareParts = db.prepare('SELECT * FROM offline_spare_parts WHERE partId = ?').all(Number(id))

    return NextResponse.json({
      success: true,
      data: { ...part, basicItems, maintenanceItems, spareParts },
      message: '获取成功'
    })
  } catch (error) {
    console.error('获取部件详情失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await verifyRequest(request, true) // PUT 需要管理权限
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
    const d = new Date()
    const now = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`
    db.prepare('UPDATE offline_parts SET partName = ?, updatedAt = ? WHERE id = ?').run(partName, now, Number(id))
    return NextResponse.json({ success: true, message: '更新成功' })
  } catch (error) {
    console.error('更新部件失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await verifyRequest(request, true) // DELETE 需要管理权限
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const db = getDb()
    db.prepare('DELETE FROM offline_parts WHERE id = ?').run(Number(id))
    return NextResponse.json({ success: true, message: '删除成功' })
  } catch (error) {
    console.error('删除部件失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}