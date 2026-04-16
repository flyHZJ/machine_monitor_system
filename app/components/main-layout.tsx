"use client"

import { useState, useEffect, useMemo } from "react"
import { useTheme } from "next-themes"
import { useRouter, usePathname } from "next/navigation"
import { Sun, Moon, Shield, ChevronDown, LogOut, ChevronsLeft, ChevronsRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth, MenuItem } from "../hooks/useAuth"
import { cn } from "@/lib/utils"

// 一级菜单配置
const allTopMenus = [
  { id: "smartops", label: "智能运维", icon: "🤖" },
  { id: "equipment", label: "设备管理", icon: "🏭" },
  { id: "system", label: "系统管理", icon: "⚙️" },
]

// 侧边栏菜单项类型（用于渲染）
interface SidebarMenuItem {
  id: string
  label: string
  icon: string
  path?: string
  children?: SidebarMenuItem[]
}

// 将动态菜单项转换为侧边栏格式
function convertToSidebarItem(item: MenuItem): SidebarMenuItem {
  return {
    id: item.id,
    label: item.label,
    icon: item.icon,
    path: item.path,
    children: item.children?.map(convertToSidebarItem),
  }
}

interface MainLayoutProps {
  children: React.ReactNode
}

export function MainLayout({ children }: MainLayoutProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { theme, setTheme } = useTheme()
  const { user, logout } = useAuth()
  const [mounted, setMounted] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [expandedMenus, setExpandedMenus] = useState<string[]>([])

  useEffect(() => {
    setMounted(true)
  }, [])

  // 根据用户动态菜单过滤一级菜单
  const topMenus = useMemo(() => {
    if (!user?.menuTree) return []
    return allTopMenus.filter((menu) => {
      return user.menuTree!.some((item) => item.parentId === menu.id)
    })
  }, [user?.menuTree])

  // 根据当前选中的一级菜单，生成侧边栏菜单
  const sidebarMenus = useMemo(() => {
    if (!user?.menuTree) return []
    const activeMenuId = pathname.startsWith('/home/system')
      ? 'system'
      : pathname.startsWith('/home/smartops')
      ? 'smartops'
      : pathname.startsWith('/home/equipment')
      ? 'equipment'
      : topMenus[0]?.id || 'smartops'

    const items = user.menuTree.filter((item) => item.parentId === activeMenuId)
    return items.map(convertToSidebarItem)
  }, [user?.menuTree, pathname, topMenus])

  // 根据当前路径自动展开包含该路径的父菜单
  useEffect(() => {
    const findParentIds = (items: SidebarMenuItem[], targetPath: string, parentIds: string[] = []): string[] => {
      for (const item of items) {
        if (item.path === targetPath) {
          return parentIds
        }
        if (item.children) {
          const found = findParentIds(item.children, targetPath, [...parentIds, item.id])
          if (found.length > 0) {
            return found
          }
        }
      }
      return []
    }

    if (sidebarMenus.length > 0 && pathname) {
      const parentIds = findParentIds(sidebarMenus, pathname)
      setExpandedMenus((prev) => {
        const newSet = new Set([...prev, ...parentIds])
        return Array.from(newSet)
      })
    }
  }, [pathname, sidebarMenus])

  // 切换菜单展开/折叠
  const toggleMenuExpand = (menuId: string) => {
    setExpandedMenus((prev) =>
      prev.includes(menuId)
        ? prev.filter((id) => id !== menuId)
        : [...prev, menuId]
    )
  }

  // 渲染侧边栏菜单项
  const renderMenuItem = (item: SidebarMenuItem, level: number = 0) => {
    const isExpanded = expandedMenus.includes(item.id)
    const hasChildren = item.children && item.children.length > 0
    // 分组标题：level=0 且有子菜单的项为分组标题，不可点击
    const isGroupHeader = level === 0 && hasChildren
    const isActive = pathname === item.path || (hasChildren && item.children?.some((c) => c.path === pathname))

    return (
      <div key={item.id} className="select-none">
        {/* 分组标题：level=0 且有子菜单，不可点击，只展示文字+展开箭头 */}
        {isGroupHeader ? (
          <button
            onClick={() => toggleMenuExpand(item.id)}
            className={cn(
              "w-full flex items-center justify-between px-4 py-3 text-sm transition-colors duration-200 cursor-pointer",
              isExpanded
                ? "text-foreground font-semibold"
                : "text-foreground/60 hover:text-foreground/80"
            )}
          >
            <div className="flex items-center gap-3">
              <span className="text-lg">{item.icon}</span>
              {!sidebarCollapsed && <span>{item.label}</span>}
            </div>
            {hasChildren && !sidebarCollapsed && (
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform duration-200 shrink-0",
                  isExpanded ? "rotate-180" : ""
                )}
              />
            )}
          </button>
        ) : (
          /* 可点击的菜单项 */
          <button
            onClick={() => {
              if (hasChildren) {
                toggleMenuExpand(item.id)
              } else if (item.path) {
                router.push(item.path)
              }
            }}
            className={cn(
              "w-full flex items-center justify-between px-4 py-3 text-sm transition-colors duration-200",
              level === 0 ? "font-medium" : "pl-10",
              isActive
                ? "bg-primary/10 text-primary border-r-2 border-primary"
                : "text-foreground/80 hover:bg-accent hover:text-foreground"
            )}
          >
            <div className="flex items-center gap-3">
              {level === 0 && <span className="text-lg">{item.icon}</span>}
              {!sidebarCollapsed && <span>{item.label}</span>}
            </div>
            {hasChildren && !sidebarCollapsed && (
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform duration-200 shrink-0",
                  isExpanded ? "rotate-180" : ""
                )}
              />
            )}
          </button>
        )}

        {/* 子菜单 */}
        {hasChildren && isExpanded && !sidebarCollapsed && (
          <div className="bg-accent/20">
            {item.children?.map((child) => (
              <button
                key={child.id}
                onClick={() => child.path && router.push(child.path)}
                className={cn(
                  "w-full flex items-center gap-2 px-4 py-2.5 text-sm transition-colors duration-200 pl-12",
                  pathname === child.path
                    ? "bg-primary/10 text-primary border-r-2 border-primary"
                    : "text-foreground/70 hover:bg-accent hover:text-foreground"
                )}
              >
                <span className="text-base">{child.icon}</span>
                <span>{child.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  // 处理一级菜单切换
  const handleTopMenuChange = (menuId: string) => {
    if (!user?.menuTree) return
    const items = user.menuTree.filter((item) => item.parentId === menuId)
    if (items.length > 0) {
      const findFirstPath = (menuItems: MenuItem[]): string | undefined => {
        for (const item of menuItems) {
          if (item.path) return item.path
          if (item.children) {
            const childPath = findFirstPath(item.children)
            if (childPath) return childPath
          }
        }
        return undefined
      }
      const firstPath = findFirstPath(items)
      if (firstPath) {
        router.push(firstPath)
      }
    }
  }

  // 计算当前激活的一级菜单
  const activeTopMenu = pathname.startsWith('/home/system')
    ? 'system'
    : pathname.startsWith('/home/smartops')
    ? 'smartops'
    : pathname.startsWith('/home/equipment')
    ? 'equipment'
    : topMenus[0]?.id || ''

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* 顶部导航栏 */}
      <header className="h-14 bg-card border-b border-border flex items-center justify-between shrink-0 z-50">
        {/* 左侧：系统名称 + 分割线 + 一级菜单 */}
        <div className="flex items-center h-full">
          {/* 系统名称 - 可点击返回首页 */}
          <button
            onClick={() => router.push("/home")}
            className={cn(
              "flex items-center gap-2 text-primary h-full border-r border-border px-4 transition-all duration-300",
              sidebarCollapsed ? "w-16 justify-center" : "w-56",
              "hover:bg-accent cursor-pointer"
            )}
          >
            <Shield className="h-6 w-6 shrink-0" />
            {!sidebarCollapsed && <span className="font-bold text-lg truncate">机床监控</span>}
          </button>

          {/* 一级菜单 */}
          <nav className="hidden md:flex items-center gap-1 px-4">
            {topMenus.map((menu) => (
              <button
                key={menu.id}
                onClick={() => handleTopMenuChange(menu.id)}
                className={cn(
                  "px-4 py-2 text-sm font-medium rounded-md transition-colors duration-200 flex items-center gap-2",
                  activeTopMenu === menu.id
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground/70 hover:bg-accent hover:text-foreground"
                )}
              >
                <span>{menu.icon}</span>
                {menu.label}
              </button>
            ))}
          </nav>
        </div>

        {/* 右侧：主题切换、用户信息、退出 */}
        <div className="flex items-center gap-3">
          {/* 主题切换按钮 */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 rounded-lg hover:bg-accent transition-colors duration-200"
            title={theme === 'dark' ? '切换到亮色主题' : '切换到暗色主题'}
            suppressHydrationWarning
          >
            {mounted ? (
              theme === 'dark' ? (
                <Sun className="h-5 w-5 text-yellow-500" />
              ) : (
                <Moon className="h-5 w-5 text-slate-600" />
              )
            ) : (
              <div className="h-5 w-5" />
            )}
          </button>

          {/* 部门信息 */}
          <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
            <span className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">
              {user?.userName?.[0]?.toUpperCase() || 'U'}
            </span>
            <span className="max-w-[140px] truncate">
              {user?.department}
              {user?.role && (
                <span className="text-foreground/60 ml-1">({user.role})</span>
              )}
            </span>
          </div>

          {/* 退出按钮 */}
          <Button variant="ghost" size="sm" onClick={logout} className="gap-2">
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">退出</span>
          </Button>
        </div>
      </header>

      {/* 主体区域 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 侧边栏 */}
        <aside
          className={cn(
            "bg-card border-r border-border flex flex-col transition-all duration-300 shrink-0",
            sidebarCollapsed ? "w-16" : "w-56"
          )}
        >
          {/* 菜单列表 */}
          <nav className="flex-1 overflow-y-auto py-2">
            {sidebarMenus.map((item) => renderMenuItem(item))}
          </nav>

          {/* 折叠按钮 - 放在最下方 */}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-3 border-t border-border hover:bg-accent transition-colors flex items-center justify-center shrink-0"
            title={sidebarCollapsed ? "展开侧边栏" : "折叠侧边栏"}
          >
            {sidebarCollapsed ? (
              <ChevronsRight className="h-4 w-4" />
            ) : (
              <ChevronsLeft className="h-4 w-4" />
            )}
          </button>
        </aside>

        {/* 工作区 */}
        <main className="flex-1 overflow-auto bg-background/50 p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
