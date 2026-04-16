/**
 * 初始化测试账号脚本
 * 创建 4 个测试用户，密码统一为 123456
 */

import { getDb, createUser, findUserByName } from '../app/lib/db'
import { hashPassword } from '../app/lib/auth'

const testUsers = [
  { userName: 'operator01', role: '操作者' as const, department: '测试部' },
  { userName: 'inspector01', role: '检测者' as const, department: '测试部' },
  { userName: 'maintainer01', role: '维护者' as const, department: '测试部' },
  { userName: 'wjc', role: '管理者' as const, department: '测试部' },
]

async function main() {
  const db = getDb()
  const password = await hashPassword('123456')

  for (const user of testUsers) {
    const existing = findUserByName(user.userName)
    if (existing) {
      console.log(`用户 ${user.userName} 已存在，跳过创建`)
      continue
    }

    createUser({
      userName: user.userName,
      password,
      role: user.role,
      department: user.department,
    })
    console.log(`用户 ${user.userName}（${user.role}）创建成功`)
  }

  console.log('测试账号初始化完成')
}

main().catch((error) => {
  console.error('初始化失败:', error)
  process.exit(1)
})
