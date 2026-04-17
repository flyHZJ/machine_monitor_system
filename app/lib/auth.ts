/**
 * 认证工具模块
 * 提供JWT生成、验证和密码加密功能
 */

import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'

// JWT配置
const JWT_SECRET = process.env.JWT_SECRET
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is not set')
}
const JWT_EXPIRES_IN: jwt.SignOptions['expiresIn'] = (process.env.JWT_EXPIRES_IN || '24h') as jwt.SignOptions['expiresIn']
const BCRYPT_SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10)

/**
 * JWT Payload类型
 */
export interface JwtPayload {
  userId: number
  userName: string
  role: string
  iat: number
  exp: number
}

/**
 * 生成JWT Token
 * @param userId 用户ID
 * @param userName 用户名
 * @param role 用户角色
 * @returns JWT Token字符串
 */
export function generateToken(userId: number, userName: string, role: string): string {
  return jwt.sign(
    { userId, userName, role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  )
}

/**
 * 验证JWT Token
 * @param token JWT Token字符串
 * @returns 解码后的Payload
 * @throws Token无效或过期时抛出错误
 */
export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload
}

/**
 * 加密密码
 * @param password 明文密码
 * @returns 加密后的密码哈希
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS)
}

/**
 * 验证密码
 * @param password 明文密码
 * @param hashedPassword 加密后的密码哈希
 * @returns 是否匹配
 */
export async function comparePassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword)
}

/**
 * 从请求头中提取Token
 * @param authHeader Authorization请求头
 * @returns Token字符串或null
 */
export function extractTokenFromHeader(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null
  }
  return authHeader.substring(7)
}
