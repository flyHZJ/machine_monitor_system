"use client"

import { useState, useCallback, useEffect } from 'react'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || ''

export interface MenuItem {
  id: string
  label: string
  icon: string
  path?: string
  parentId?: string | null
  children?: MenuItem[]
}

export interface User {
  id: number
  userName: string
  role: '操作者' | '维护者' | '检测者' | '管理者'
  department: string
  menuTree?: MenuItem[]
  accessiblePaths?: string[]
}

export async function login(userName: string, password: string): Promise<{ token: string; user: User }> {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userName, password }),
  })
  const data = await response.json()
  if (!data.success) throw new Error(data.error || '登录失败')
  localStorage.setItem('token', data.data.token)
  return data.data
}

export function logout(): void {
  localStorage.removeItem('token')
  window.location.href = '/login'
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('token')
}

export async function getCurrentUser(): Promise<User | null> {
  const token = getToken()
  if (!token) return null
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    const data = await response.json()
    if (!data.success) {
      // 清除无效的 token（401/Token无效等情况）
      if (data.code === 'UNAUTHORIZED' || data.code === 'TOKEN_INVALID' || data.code === 'USER_NOT_FOUND') {
        localStorage.removeItem('token')
      }
      return null
    }

    // 同时获取动态菜单权限
    let menuTree: MenuItem[] = []
    let accessiblePaths: string[] = []
    try {
      const menuRes = await fetch(`${API_BASE_URL}/api/menu`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      const menuData = await menuRes.json()
      if (menuData.success) {
        menuTree = menuData.data.menuTree
        accessiblePaths = menuData.data.accessiblePaths
      }
    } catch (menuError) {
      console.error('获取菜单权限失败:', menuError)
    }

    return {
      ...data.data,
      menuTree,
      accessiblePaths,
    }
  } catch (error) {
    return null
  }
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    getCurrentUser().then(user => {
      setUser(user)
      setIsLoading(false)
    })
  }, [])

  const doLogin = useCallback(async (userName: string, password: string) => {
    setIsLoading(true)
    try {
      const result = await login(userName, password)
      setUser(result.user)
      return result
    } finally {
      setIsLoading(false)
    }
  }, [])

  return { user, isLoading, isAuthenticated: !!user, login: doLogin, logout }
}
