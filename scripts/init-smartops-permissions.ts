/**
 * 初始化智能运维模块权限数据
 *
 * 使用方式：
 * npx tsx scripts/init-smartops-permissions.ts
 */

import { getDb } from '../app/lib/db'

function initSmartopsPermissions() {
  const db = getDb()

  const permissions = [
    {
      moduleId: 'ops-config',
      modulePath: '/home/smartops/config',
      menuType: 'sidebar',
      parentId: 'smartops',
      requiredRoles: JSON.stringify(['管理者', '维护者']),
    },
    {
      moduleId: 'ops-push',
      modulePath: null,
      menuType: 'sidebar',
      parentId: 'smartops',
      requiredRoles: JSON.stringify(['操作者', '维护者', '检测者', '管理者']),
    },
    {
      moduleId: 'push-operator',
      modulePath: '/home/smartops/push/operator',
      menuType: 'submenu',
      parentId: 'ops-push',
      requiredRoles: JSON.stringify(['操作者', '维护者', '检测者', '管理者']),
    },
    {
      moduleId: 'push-maintainer',
      modulePath: '/home/smartops/push/maintainer',
      menuType: 'submenu',
      parentId: 'ops-push',
      requiredRoles: JSON.stringify(['维护者', '检测者', '管理者']),
    },
    {
      moduleId: 'push-inspector',
      modulePath: '/home/smartops/push/inspector',
      menuType: 'submenu',
      parentId: 'ops-push',
      requiredRoles: JSON.stringify(['检测者', '管理者']),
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

  console.log('\n智能运维模块权限初始化完成！')
  console.log('请重启开发服务器使更改生效。')
}

initSmartopsPermissions()
