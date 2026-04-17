/**
 * 配置项目详情 API
 * PUT: 更新配置项目
 * DELETE: 删除配置项目
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

type UserRole = '操作者' | '维护者' | '检测者' | '管理者'

// 配置项目详情需要的角色权限
const MANAGE_ROLES: UserRole[] = ['维护者', '管理者']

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
    const { itemName, dataType, dataUnit, initialValue, remark, operationRole } = body

    const db = getDb()

    // 重名检查：同一部件下同类目中项目名不能重复（排除自己）
    if (itemName) {
      // 先获取当前记录确定partId和category
      const current = db.prepare('SELECT partId, category FROM offline_config_items WHERE id = ?').get(Number(id)) as { partId: number, category: string } | undefined
      if (current) {
        const duplicate = db.prepare(
          'SELECT id FROM offline_config_items WHERE partId = ? AND category = ? AND itemName = ? AND id != ?'
        ).get(current.partId, current.category, itemName, Number(id))
        if (duplicate) {
          return NextResponse.json({ success: false, error: '该项目名称已存在', code: 'DUPLICATE_NAME' }, { status: 400 })
        }
      }
    }

    const d = new Date()
    const now = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`
    db.prepare(`
      UPDATE offline_config_items
      SET itemName = ?, dataType = ?, dataUnit = ?, initialValue = ?, remark = ?, operationRole = ?, updatedAt = ?
      WHERE id = ?
    `).run(itemName, dataType, dataUnit, initialValue, remark, operationRole, now, Number(id))

    return NextResponse.json({ success: true, message: '更新成功' })
  } catch (error) {
    console.error('更新配置项目失败:', error)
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
    db.prepare('DELETE FROM offline_config_items WHERE id = ?').run(Number(id))
    return NextResponse.json({ success: true, message: '删除成功' })
  } catch (error) {
    console.error('删除配置项目失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}