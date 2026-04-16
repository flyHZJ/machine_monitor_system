/**
 * 配置项目详情 API
 * PUT: 更新配置项目
 * DELETE: 删除配置项目
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  try {
    const payload = verifyToken(token)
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
    db.prepare(`
      UPDATE offline_config_items
      SET itemName = ?, dataType = ?, dataUnit = ?, initialValue = ?, remark = ?, operationRole = ?, updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(itemName, dataType, dataUnit, initialValue, remark, operationRole, Number(id))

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