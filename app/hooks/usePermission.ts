"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter, usePathname } from "next/navigation"
import { getCurrentUser } from "./useAuth"

/**
 * 检查当前用户是否有权限访问指定路径
 */
function hasPathPermission(
  accessiblePaths: string[] | undefined,
  userRole: string | undefined,
  path: string
): boolean {
  if (!userRole) return false
  if (userRole === "管理者") return true
  if (!accessiblePaths) return false
  return accessiblePaths.includes(path)
}

/**
 * 权限检查 Hook
 */
export function usePermissionCheck() {
  const router = useRouter()
  const pathname = usePathname()
  const [isChecking, setIsChecking] = useState(true)
  const [hasPermission, setHasPermission] = useState<boolean | null>(null)

  const checkPermission = useCallback(async () => {
    try {
      const user = await getCurrentUser()
      if (!user) {
        router.push("/login")
        return
      }

      const allowed = hasPathPermission(user.accessiblePaths, user.role, pathname)
      setHasPermission(allowed)

      if (!allowed) {
        router.push("/home")
      }
    } catch (error) {
      console.error("权限检查失败:", error)
      router.push("/home")
    } finally {
      setIsChecking(false)
    }
  }, [pathname, router])

  useEffect(() => {
    checkPermission()
  }, [checkPermission])

  return { isChecking, hasPermission }
}
