/**
 * 运维推送列表 API
 * GET: 获取当前用户应该推送的运维检测项
 * 根据运维策略和上次记录时间计算是否应该推送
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

export async function GET(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const { searchParams } = new URL(request.url)
    const role = searchParams.get('role')

    if (!role) {
      return NextResponse.json({ success: false, error: '缺少role参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()

    // 获取该角色的所有运维检测项
    const items = db.prepare(`
      SELECT ci.*, p.partName, p.id as partId
      FROM offline_config_items ci
      JOIN offline_parts p ON ci.partId = p.id
      WHERE ci.category = 'maintenance' AND ci.operationRole = ?
    `).all(role) as any[]

    const pushList = []

    for (const item of items) {
      // 获取最新的记录
      const lastRecord = db.prepare(`
        SELECT recordValue, recordTime FROM offline_data_record
        WHERE itemId = ? AND operationRole = ?
        ORDER BY recordTime DESC LIMIT 1
      `).get(item.id, role) as { recordValue: string, recordTime: string } | undefined

      // 获取策略
      const strategies = db.prepare(`
        SELECT * FROM offline_maintenance_strategy WHERE configItemId = ?
      `).all(item.id) as any[]

      let shouldPush = false
      let lastDays = 0
      let lastResult = ''

      if (lastRecord) {
        const lastTime = new Date(lastRecord.recordTime)
        const now = new Date()
        lastDays = Math.floor((now.getTime() - lastTime.getTime()) / (1000 * 60 * 60 * 24))
        lastResult = lastRecord.recordValue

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
            // 如果超过最大阈值且没有匹配到任何策略，设置为一直推送
            const maxThreshold = Math.max(...strategies.map(s => s.threshold))
            if (value > maxThreshold && strategies.length > 0) {
              // 获取最大阈值的策略天数，如果为0则一直推送
              const maxStrategy = strategies.find(s => s.threshold === maxThreshold)
              if (maxStrategy && maxStrategy.frequencyDays === 0) {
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
          lastResult
        })
      }
    }

    return NextResponse.json({ success: true, data: pushList, message: '获取成功' })
  } catch (error) {
    console.error('获取推送列表失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}