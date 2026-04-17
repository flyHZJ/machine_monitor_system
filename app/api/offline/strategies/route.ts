/**
 * 运维策略 API
 * GET: 获取策略列表（按configItemId筛选）
 * POST: 新增策略
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

type UserRole = '操作者' | '维护者' | '检测者' | '管理者'

// 运维策略需要的角色权限
const ALLOWED_ROLES: UserRole[] = ['操作者', '维护者', '检测者', '管理者']

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  try {
    const payload = verifyToken(token)
    // 检查角色权限
    if (!ALLOWED_ROLES.includes(payload.role as UserRole)) {
      return { success: false, error: '无权限访问', code: 'FORBIDDEN', status: 403 }
    }
    return { success: true, payload }
  } catch {
    return { success: false, error: 'Token无效', code: 'TOKEN_INVALID', status: 401 }
  }
}

export async function GET(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const { searchParams } = new URL(request.url)
    const configItemId = searchParams.get('configItemId')

    const db = getDb()
    if (configItemId) {
      const strategies = db.prepare('SELECT * FROM offline_maintenance_strategy WHERE configItemId = ?').all(Number(configItemId))
      return NextResponse.json({ success: true, data: strategies, message: '获取成功' })
    }

    return NextResponse.json({ success: false, error: '缺少configItemId参数', code: 'MISSING_PARAMS' }, { status: 400 })
  } catch (error) {
    console.error('获取运维策略失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const { configItemId, strategyType, threshold, frequencyDays, defaultFrequencyDays, trueFrequencyDays, falseFrequencyDays } = body

    if (!configItemId || !strategyType) {
      return NextResponse.json({ success: false, error: '缺少必填参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()
    const result = db.prepare(`
      INSERT INTO offline_maintenance_strategy (configItemId, strategyType, threshold, frequencyDays, defaultFrequencyDays, trueFrequencyDays, falseFrequencyDays)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(configItemId, strategyType, threshold || null, frequencyDays || null, defaultFrequencyDays || null, trueFrequencyDays || null, falseFrequencyDays || null)

    return NextResponse.json({
      success: true,
      data: { id: result.lastInsertRowid },
      message: '创建成功'
    }, { status: 201 })
  } catch (error) {
    console.error('创建运维策略失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}