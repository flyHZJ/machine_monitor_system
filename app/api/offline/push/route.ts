/**
 * 运维推送列表 API
 * GET: 获取当前用户应该推送的运维检测项
 * 根据运维策略和上次记录时间计算是否应该推送
 *
 * 权限控制逻辑：
 * - 通过 moduleId（如 push-operator）查 menu_permissions 表
 * - 验证当前用户角色是否在 requiredRoles 中
 * - 再根据 moduleId 映射到对应的 operationRole 来过滤配置项
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

type UserRole = '操作者' | '维护者' | '检测者' | '管理者'

// moduleId 到 operationRole 的映射
const MODULE_TO_OPERATION_ROLE: Record<string, string> = {
  'push-operator': '操作者',
  'push-maintainer': '维护者',
  'push-inspector': '检测者',
}

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  try {
    const payload = verifyToken(token)
    // 运维推送需要操作者、维护者、检测者、管理者之一
    const allowedRoles: UserRole[] = ['操作者', '维护者', '检测者', '管理者']
    if (!allowedRoles.includes(payload.role as UserRole)) {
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
    const moduleId = searchParams.get('moduleId')

    if (!moduleId) {
      return NextResponse.json({ success: false, error: '缺少moduleId参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    // 获取当前用户角色
    const userRole = (auth.payload as any).role as string

    // 1. 查 menu_permissions 验证当前用户角色是否有权限访问该模块
    const db = getDb()
    const menuPerm = db.prepare(`
      SELECT requiredRoles FROM menu_permissions WHERE moduleId = ?
    `).get(moduleId) as { requiredRoles: string } | undefined

    if (!menuPerm) {
      return NextResponse.json({ success: false, error: '模块不存在', code: 'MODULE_NOT_FOUND' }, { status: 404 })
    }

    // 解析 requiredRoles（JSON 数组字符串）
    let allowedRoles: string[] = []
    try {
      allowedRoles = JSON.parse(menuPerm.requiredRoles)
    } catch {
      return NextResponse.json({ success: false, error: '权限配置解析失败', code: 'PERMISSION_PARSE_ERROR' }, { status: 500 })
    }

    // 检查当前用户角色是否在允许列表中
    if (!allowedRoles.includes(userRole)) {
      return NextResponse.json({ success: false, error: '您没有权限访问该模块', code: 'FORBIDDEN' }, { status: 403 })
    }

    // 2. 根据 moduleId 映射到对应的 operationRole
    const operationRole = MODULE_TO_OPERATION_ROLE[moduleId]
    if (!operationRole) {
      return NextResponse.json({ success: false, error: '未知的推送类型', code: 'UNKNOWN_MODULE' }, { status: 400 })
    }

    // 3. 获取该 operationRole 对应的所有运维检测项
    const items = db.prepare(`
      SELECT ci.*, p.partName, p.id as partId
      FROM offline_config_items ci
      JOIN offline_parts p ON ci.partId = p.id
      WHERE ci.category = 'maintenance' AND ci.operationRole = ?
    `).all(operationRole) as any[]

    const pushList = []

    for (const item of items) {
      // 获取最新的记录（不限制 operationRole，任何人填的都算）
      const lastRecord = db.prepare(`
        SELECT recordValue, recordTime, remark, operationRole FROM offline_data_record
        WHERE itemId = ?
        ORDER BY recordTime DESC LIMIT 1
      `).get(item.id) as { recordValue: string, recordTime: string, remark: string, operationRole: string } | undefined

      // 获取策略
      const strategies = db.prepare(`
        SELECT * FROM offline_maintenance_strategy WHERE configItemId = ?
      `).all(item.id) as any[]

      let shouldPush = false
      let lastDays = 0
      let lastResult = ''
      let lastRemark = ''
      let lastOperationRole = ''

      if (lastRecord) {
        const lastTime = new Date(lastRecord.recordTime)
        const now = new Date()
        lastDays = Math.floor((now.getTime() - lastTime.getTime()) / (1000 * 60 * 60 * 24))
        lastResult = lastRecord.recordValue
        lastRemark = lastRecord.remark || ''
        lastOperationRole = lastRecord.operationRole || ''

        // 根据策略计算是否应该推送
        if (strategies.length > 0) {
          if (item.dataType === '数字量') {
            // 数字量：根据阈值策略判断
            const value = parseFloat(lastRecord.recordValue)
            for (const s of strategies) {
              if (value <= s.threshold) {
                if (lastDays >= s.frequencyDays) {
                  shouldPush = true
                }
                break
              }
            }
            // 如果超过最大阈值，使用"其余"规则（defaultFrequencyDays）
            const maxThreshold = Math.max(...strategies.map(s => s.threshold))
            if (value > maxThreshold && strategies.length > 0) {
              const maxStrategy = strategies.find(s => s.threshold === maxThreshold)
              const defaultDays = maxStrategy?.defaultFrequencyDays ?? 0
              if (defaultDays === 0 || lastDays >= defaultDays) {
                shouldPush = true
              }
            }
          } else if (item.dataType === '布尔量') {
            // 布尔量：根据true/false状态判断
            const boolValue = lastRecord.recordValue === 'true' || lastRecord.recordValue === '1'
            const strategy = strategies.find(s => s.strategyType === 'boolean')
            if (strategy) {
              const freqDays = boolValue ? strategy.trueFrequencyDays : strategy.falseFrequencyDays
              if (freqDays === 0 || lastDays >= freqDays) {
                shouldPush = true
              }
            }
          }
        }
      } else {
        // 没有记录过，直接推送
        shouldPush = true
        lastDays = -1 // 表示从未记录
      }

      if (shouldPush) {
        pushList.push({
          configItemId: item.id,
          partId: item.partId,
          partName: item.partName,
          itemName: item.itemName,
          dataType: item.dataType,
          dataUnit: item.dataUnit,
          lastDays,
          lastResult,
          lastRemark,
          lastOperationRole
        })
      }
    }

    return NextResponse.json({ success: true, data: pushList, message: '获取成功' })
  } catch (error) {
    console.error('获取推送列表失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}