/**
 * 初始化设备管理模块权限数据
 *
 * 使用方式：
 * npx tsx scripts/init-equipment-permissions.ts
 *
 * 或在数据库中直接执行 schema-equipment.sql 中的 INSERT 语句
 */

import { getDb } from '../app/lib/db'

function initEquipmentPermissions() {
  const db = getDb()

  const permissions = [
    // 设备台账 - 直接可点击的二级菜单
    {
      moduleId: 'equipment-ledger',
      modulePath: '/home/equipment/ledger',
      menuType: 'sidebar',
      parentId: 'equipment',
      requiredRoles: JSON.stringify(['操作者', '维护者', '检测者', '管理者']),
    },
    // 设备巡检 - 分组标题（无路径）
    {
      moduleId: 'equipment-inspection',
      modulePath: null,
      menuType: 'sidebar',
      parentId: 'equipment',
      requiredRoles: JSON.stringify(['维护者', '检测者', '管理者']),
    },
    // 巡检记录 - 三级菜单
    {
      moduleId: 'inspection-records',
      modulePath: '/home/equipment/inspection/records',
      menuType: 'submenu',
      parentId: 'equipment-inspection',
      requiredRoles: JSON.stringify(['维护者', '检测者', '管理者']),
    },
    // 巡检计划 - 三级菜单
    {
      moduleId: 'inspection-plan',
      modulePath: '/home/equipment/inspection/plan',
      menuType: 'submenu',
      parentId: 'equipment-inspection',
      requiredRoles: JSON.stringify(['维护者', '管理者']),
    },
  ]

  const stmt = db.prepare(`
    INSERT OR IGNORE INTO menu_permissions
    (moduleId, modulePath, menuType, parentId, requiredRoles)
    VALUES (?, ?, ?, ?, ?)
  `)

  for (const perm of permissions) {
    try {
      stmt.run(perm.moduleId, perm.modulePath, perm.menuType, perm.parentId, perm.requiredRoles)
      console.log(`✓ 已添加/跳过: ${perm.moduleId}`)
    } catch (error) {
      console.error(`✗ 添加失败: ${perm.moduleId}`, error)
    }
  }

  console.log('\n设备管理模块权限初始化完成！')
  console.log('请重启开发服务器使更改生效。')
}

initEquipmentPermissions()
