"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { getCurrentUser } from "./useAuth"
import { menuPermissions, filterMenusByRole, UserRole } from "../config/permissions"

/**
 * 检查当前用户是否有权限访问指定路径
 */
function hasPathPermission(userRole: UserRole | undefined, path: string): boolean {
  if (!userRole) return false
  if (userRole === "管理者") return true

  const accessiblePaths: string[] = []

  function collectPaths(menus: typeof menuPermissions.smartops) {
    menus.forEach((menu) => {
      if (menu.requiredRoles.includes(userRole)) {
        if (menu.path) {
          accessiblePaths.push(menu.path)
        }
        if (menu.children) {
          menu.children.forEach((child) => {
            if (child.path) {
              accessiblePaths.push(child.path)
            }
          })
        }
      }
    })
  }

  Object.values(menuPermissions).forEach((menus) => collectPaths(menus))
  return accessiblePaths.includes(path)
}

/**
 * 权限检查 Hook
 */
export function usePermissionCheck() {
  const router = useRouter()
  const pathname = usePathname()
  const [isChecking, setIsChecking] = useState(true)
  const [hasPermission, setHasPermission] = useState(false)

  useEffect(() => {
    const checkPermission = async () => {
      try {
        const user = await getCurrentUser()
        if (!user) {
          router.push("/login")
          return
        }

        const allowed = hasPathPermission(user.role as UserRole, pathname)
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
    }

    checkPermission()
  }, [pathname, router])

  return { isChecking, hasPermission }
}
