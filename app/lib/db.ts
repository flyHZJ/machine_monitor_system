/**
 * 数据库连接模块
 * 使用better-sqlite3提供同步、高性能的SQLite访问
 */

import Database from 'better-sqlite3'
import { readFileSync, existsSync, mkdirSync, readdirSync } from 'fs'
import { join } from 'path'

// 数据库文件路径
const DB_PATH = process.env.DATABASE_URL || './data/database.sqlite'

// 单例模式：全局数据库连接实例
let dbInstance: Database.Database | null = null

/**
 * 获取数据库连接实例
 * 使用单例模式避免重复连接
 * @returns Database实例
 */
export function getDb(): Database.Database {
  if (!dbInstance) {
    // 确保data目录存在
    const dataDir = join(DB_PATH, '..')
    if (!existsSync(dataDir)) {
      mkdirSync(dataDir, { recursive: true })
    }

    // 创建数据库连接
    dbInstance = new Database(DB_PATH)

    // 启用WAL模式（提高并发性能）
    dbInstance.pragma('journal_mode = WAL')

    // 启用外键约束
    dbInstance.pragma('foreign_keys = ON')

    // 初始化数据库Schema
    initializeSchema()

    console.log('数据库连接已建立:', DB_PATH)
  }

  return dbInstance
}

/**
 * 初始化数据库Schema
 * 优先加载 schema-all.sql（合并后的完整 Schema）；
 * 若不存在则回退到增量加载：schema.sql + 所有 schema-*.sql 文件。
 */
function initializeSchema(): void {
  try {
    const projectRoot = process.cwd()
    const allSchemaPath = join(projectRoot, 'schema-all.sql')

    if (existsSync(allSchemaPath)) {
      // 优先使用合并后的完整 Schema
      const schema = readFileSync(allSchemaPath, 'utf-8')
      dbInstance!.exec(schema)
      console.log('Schema初始化完成（schema-all.sql）')
    } else {
      // 回退：加载主 Schema + 所有增量 schema-*.sql 文件
      const mainSchemaPath = join(projectRoot, 'schema.sql')
      if (existsSync(mainSchemaPath)) {
        const schema = readFileSync(mainSchemaPath, 'utf-8')
        dbInstance!.exec(schema)
      }

      // 自动加载所有增量 Schema 文件（如 schema-equipment.sql）
      const files = readdirSync(projectRoot)
      files
        .filter((f: string) => f.startsWith('schema-') && f.endsWith('.sql') && f !== 'schema-all.sql' && f !== 'schema.sql')
        .forEach((f: string) => {
          const content = readFileSync(join(projectRoot, f), 'utf-8')
          dbInstance!.exec(content)
          console.log(`增量Schema加载: ${f}`)
        })

      console.log('Schema初始化完成（增量模式）')
    }

    // 初始化内置ROOT管理员（如果不存在）
    initializeRootUser()
  } catch (error) {
    console.error('数据库Schema初始化失败:', error)
    throw error
  }
}

/**
 * 初始化内置ROOT管理员
 * ROOT用户是系统内置的，不能被删除和修改
 */
function initializeRootUser(): void {
  // 检查是否已存在ROOT用户
  const existingRoot = findUserByName('ROOT')
  if (existingRoot) {
    return
  }

  // 使用bcrypt哈希密码（默认密码：SUNRISE1）
  // 注意：这里直接插入是因为在数据库初始化时还没有bcrypt模块
  // 实际密码会在首次验证时由bcrypt处理
  // 但为了保持一致性，我们使用预计算的哈希值
  const bcrypt = require('bcrypt')
  const hashedPassword = bcrypt.hashSync('SUNRISE1', 10)

  try {
    dbInstance!.prepare(`
      INSERT INTO user_info (userName, password, role, department, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
    `).run('ROOT', hashedPassword, '管理者', '系统内置')
    console.log('内置ROOT管理员初始化完成（密码：SUNRISE1）')
  } catch (error) {
    console.error('初始化ROOT管理员失败:', error)
  }
}

/**
 * 关闭数据库连接
 * 应用退出时调用
 */
export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close()
    dbInstance = null
    console.log('数据库连接已关闭')
  }
}

/**
 * 用户类型定义
 */
export interface User {
  id: number
  userName: string
  password: string
  role: '操作者' | '维护者' | '检测者' | '管理者'
  department: string
  createdAt: string
  updatedAt: string
}

/**
 * 根据用户名查找用户
 * @param userName 用户名
 * @returns 用户对象或null
 */
export function findUserByName(userName: string): User | null {
  const db = getDb()
  const stmt = db.prepare('SELECT * FROM user_info WHERE userName = ?')
  return stmt.get(userName) as User | null
}

/**
 * 根据ID查找用户
 * @param id 用户ID
 * @returns 用户对象或null
 */
export function findUserById(id: number): User | null {
  const db = getDb()
  const stmt = db.prepare('SELECT * FROM user_info WHERE id = ?')
  return stmt.get(id) as User | null
}

/**
 * 创建新用户
 * @param user 用户信息（不含id和时间戳）
 * @returns 创建后的用户对象
 */
export function createUser(user: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): User {
  const db = getDb()
  const stmt = db.prepare(`
    INSERT INTO user_info (userName, password, role, department)
    VALUES (?, ?, ?, ?)
  `)

  const result = stmt.run(user.userName, user.password, user.role, user.department)

  // 返回创建后的用户
  return findUserById(result.lastInsertRowid as number)!
}

/**
 * 检查是否存在管理员用户
 * @returns 是否存在至少一个管理者
 */
export function hasAdminUser(): boolean {
  const db = getDb()
  const stmt = db.prepare("SELECT COUNT(*) as count FROM user_info WHERE role = '管理者'")
  const result = stmt.get() as { count: number }
  return result.count > 0
}

/**
 * 获取所有用户列表
 * @returns 用户列表（不含密码）
 */
export function getAllUsers(): Omit<User, 'password'>[] {
  const db = getDb()
  const stmt = db.prepare(`
    SELECT id, userName, role, department, createdAt, updatedAt
    FROM user_info
    ORDER BY createdAt DESC
  `)
  return stmt.all() as Omit<User, 'password'>[]
}

/**
 * 登录尝试记录类型
 */
export interface LoginAttempt {
  userName: string
  attempts: number
  lastAttempt: string
  lockedUntil: string | null
}

/**
 * 记录登录失败尝试
 */
export function recordLoginAttempt(userName: string): void {
  const db = getDb()
  const now = new Date().toISOString()
  const existing = db.prepare('SELECT attempts FROM login_attempts WHERE userName = ?').get(userName) as { attempts: number } | undefined

  if (existing) {
    db.prepare(`
      UPDATE login_attempts
      SET attempts = attempts + 1, lastAttempt = ?
      WHERE userName = ?
    `).run(now, userName)
  } else {
    db.prepare(`
      INSERT INTO login_attempts (userName, attempts, lastAttempt)
      VALUES (?, 1, ?)
    `).run(userName, now)
  }
}

/**
 * 清除登录尝试记录
 */
export function clearLoginAttempt(userName: string): void {
  const db = getDb()
  db.prepare('DELETE FROM login_attempts WHERE userName = ?').run(userName)
}

/**
 * 检查是否被锁定
 * @returns 锁定剩余时间（秒），0表示未锁定
 */
export function getLoginLockRemainingSeconds(userName: string): number {
  const db = getDb()
  const attempt = db.prepare('SELECT lockedUntil FROM login_attempts WHERE userName = ?').get(userName) as { lockedUntil: string | null } | undefined
  if (!attempt || !attempt.lockedUntil) return 0

  const lockUntil = new Date(attempt.lockedUntil).getTime()
  const now = Date.now()
  if (now >= lockUntil) {
    // 锁已过期，清除记录
    db.prepare('DELETE FROM login_attempts WHERE userName = ?').run(userName)
    return 0
  }
  return Math.ceil((lockUntil - now) / 1000)
}

/**
 * 锁定账户
 */
export function lockAccount(userName: string, minutes: number = 30): void {
  const db = getDb()
  const lockedUntil = new Date(Date.now() + minutes * 60 * 1000).toISOString()
  db.prepare('UPDATE login_attempts SET lockedUntil = ? WHERE userName = ?').run(lockedUntil, userName)
}
