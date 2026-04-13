/**
 * 初始化超级管理员脚本
 * 在项目首次启动时运行，创建ROOT管理员账号
 */

import { getDb, createUser, findUserByName } from '../app/lib/db'
import { hashPassword } from '../app/lib/auth'

async function initAdmin() {
  try {
    // 检查是否已存在ROOT用户
    const existingAdmin = findUserByName('ROOT')

    if (existingAdmin) {
      console.log('超级管理员已存在，跳过初始化')
      process.exit(0)
    }

    // 加密密码
    const hashedPassword = await hashPassword('SUNRISE1')

    // 创建超级管理员
    const admin = createUser({
      userName: 'ROOT',
      password: hashedPassword,
      role: '管理者',
      department: '系统内置'
    })

    console.log('超级管理员创建成功:', admin.userName)
    console.log('初始密码: SUNRISE1')
    console.log('请在首次登录后立即修改密码')

    process.exit(0)
  } catch (error) {
    console.error('初始化超级管理员失败:', error)
    process.exit(1)
  }
}

initAdmin()
