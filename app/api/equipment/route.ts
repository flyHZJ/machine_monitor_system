/**
 * 设备管理 API
 * GET: 获取设备列表
 * POST: 新增设备
 *
 * 本API演示新模块的后端标准写法
 * 包含完整的权限检查流程
 */

import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

// ============================================================
// 工具函数：检查用户是否有权限访问指定模块
// ============================================================
function checkModulePermission(role: string, moduleId: string): boolean {
  // 管理者拥有所有权限
  if (role === '管理者') return true

  const db = getDb()
  const row = db.prepare(
    'SELECT requiredRoles FROM menu_permissions WHERE moduleId = ?'
  ).get(moduleId) as { requiredRoles: string } | undefined

  if (!row) return false
  const roles = JSON.parse(row.requiredRoles) as string[]
  return roles.includes(role)
}

// ============================================================
// 工具函数：验证请求是否合法
// ============================================================
interface AuthResult {
  success: false
  error: string
  code: string
  status: number
}

interface AuthSuccess {
  success: true
  payload: {
    userId: number
    userName: string
    role: string
  }
}

type AuthCheckResult = AuthResult | AuthSuccess

async function verifyRequest(request: NextRequest): Promise<AuthCheckResult> {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)

  if (!token) {
    return {
      success: false,
      error: '未登录',
      code: 'UNAUTHORIZED',
      status: 401
    }
  }

  try {
    const payload = verifyToken(token)
    return {
      success: true,
      payload: {
        userId: payload.userId,
        userName: payload.userName,
        role: payload.role
      }
    }
  } catch {
    return {
      success: false,
      error: 'Token无效或已过期',
      code: 'TOKEN_INVALID',
      status: 401
    }
  }
}

// ============================================================
// GET: 获取设备列表
// ============================================================
export async function GET(request: NextRequest) {
  try {
    // 1. 验证请求
    const auth = await verifyRequest(request)
    if (!auth.success) {
      return NextResponse.json(
        { success: false, error: auth.error, code: auth.code },
        { status: auth.status }
      )
    }

    // 2. 检查模块权限
    if (!checkModulePermission(auth.payload.role, 'equipment-ledger')) {
      return NextResponse.json(
        { success: false, error: '无权限访问', code: 'FORBIDDEN' },
        { status: 403 }
      )
    }

    // 3. 获取查询参数
    const { searchParams } = new URL(request.url)
    const deviceName = searchParams.get('name') || ''
    const deviceNo = searchParams.get('deviceNo') || ''

    // 4. 查询数据（这里使用内存数据演示，实际应查询数据库）
    // 注意：如果需要新表，应该在 schema-xxx.sql 中定义并在此查询
    const mockData = [
      { id: 1, name: '数控机床 A1', deviceNo: 'MC-001', model: 'VMC-850', status: '正常', location: '车间A' },
      { id: 2, name: '数控机床 A2', deviceNo: 'MC-002', model: 'VMC-850', status: '正常', location: '车间A' },
      { id: 3, name: '铣床 B1', deviceNo: 'ML-001', model: 'XK-5032', status: '维修中', location: '车间B' },
    ]

    // 简单过滤
    let result = mockData
    if (deviceName) {
      result = result.filter(d => d.name.includes(deviceName))
    }
    if (deviceNo) {
      result = result.filter(d => d.deviceNo.includes(deviceNo))
    }

    return NextResponse.json({
      success: true,
      data: {
        list: result,
        total: result.length
      },
      message: '获取成功'
    })

  } catch (error) {
    console.error('获取设备列表失败:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误', code: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}

// ============================================================
// POST: 新增设备
// ============================================================
export async function POST(request: NextRequest) {
  try {
    // 1. 验证请求
    const auth = await verifyRequest(request)
    if (!auth.success) {
      return NextResponse.json(
        { success: false, error: auth.error, code: auth.code },
        { status: auth.status }
      )
    }

    // 2. 检查模块权限
    if (!checkModulePermission(auth.payload.role, 'equipment-ledger')) {
      return NextResponse.json(
        { success: false, error: '无权限访问', code: 'FORBIDDEN' },
        { status: 403 }
      )
    }

    // 3. 解析请求体
    const body = await request.json()
    const { name, deviceNo, model, status, location } = body

    // 4. 验证必填参数
    if (!name || !deviceNo) {
      return NextResponse.json(
        { success: false, error: '设备名称和编号不能为空', code: 'MISSING_PARAMS' },
        { status: 400 }
      )
    }

    // 5. 保存数据（这里演示，实际应写入数据库）
    // 如果需要新表，应该：
    // 1. 在 schema-xxx.sql 中定义表结构
    // 2. 在 app/lib/db.ts 的 initializeSchema() 中加载
    // 3. 使用 db.prepare('INSERT INTO ...').run(...) 插入数据

    const newDevice = {
      id: Date.now(), // 模拟自增ID
      name,
      deviceNo,
      model: model || '',
      status: status || '正常',
      location: location || ''
    }

    console.log('新增设备:', newDevice)

    return NextResponse.json({
      success: true,
      data: newDevice,
      message: '设备添加成功'
    }, { status: 201 })

  } catch (error) {
    console.error('新增设备失败:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误', code: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}
