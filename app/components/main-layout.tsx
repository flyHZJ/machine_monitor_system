"use client"

import { useState, useEffect } from "react"
import { useTheme } from "next-themes"
import { useRouter, usePathname } from "next/navigation"
import { Sun, Moon, Shield, ChevronDown, ChevronRight, LogOut, Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "../hooks/useAuth"
import { cn } from "@/lib/utils"

// 菜单项类型
interface MenuItem {
  id: string
  label: string
  icon?: React.ReactNode
  path?: string
  children?: MenuItem[]
}

// 一级菜单
const topMenus = [
  { id: "smartops", label: "智能运维", icon: "🤖" },
  { id: "system", label: "系统管理", icon: "⚙️" },
]

// 侧边栏菜单数据
const sidebarMenus: Record<string, MenuItem[]> = {
  smartops: [
    {
      id: "ops-full",
      label: "运维全表",
      icon: "📋",
      children: [
        { id: "search-fill", label: "全表搜索填写", path: "/home/smartops/search-fill" },
        { id: "history", label: "全表历史记录", path: "/home/smartops/history" },
      ],
    },
    {
      id: "spare-parts",
      label: "备品备件",
      icon: "🔧",
      children: [
        { id: "inventory", label: "库存管理", path: "/home/smartops/inventory" },
        { id: "in-out", label: "出入库记录", path: "/home/smartops/in-out" },
      ],
    },
  ],
  system: [
    {
      id: "user-mgmt",
      label: "用户管理",
      icon: "👤",
      path: "/home/system/users",
    },
    {
      id: "role-mgmt",
      label: "角色权限",
      icon: "🔐",
      path: "/home/system/roles",
    },
    {
      id: "settings",
      label: "系统设置",
      icon: "⚙️",
      children: [
        { id: "basic", label: "基础设置", path: "/home/system/settings/basic" },
        { id: "advanced", label: "高级设置", path: "/home/system/settings/advanced" },
      ],
    },
  ],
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
  const [activeTopMenu, setActiveTopMenu] = useState("smartops")
  const [expandedMenus, setExpandedMenus] = useState<string[]>(["ops-full"])
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // 切换一级菜单
  const handleTopMenuChange = (menuId: string) => {
    setActiveTopMenu(menuId)
    // 默认展开第一个有子菜单的项
    const menus = sidebarMenus[menuId]
    if (menus && menus.length > 0) {
      const firstWithChildren = menus.find(m => m.children && m.children.length > 0)
      if (firstWithChildren) {
        setExpandedMenus([firstWithChildren.id])
      } else {
        setExpandedMenus([])
      }
    }
  }

  // 切换菜单展开/折叠
  const toggleMenuExpand = (menuId: string) => {
    setExpandedMenus(prev =>
      prev.includes(menuId)
        ? prev.filter(id => id !== menuId)
        : [...prev, menuId]
    )
  }

  // 渲染侧边栏菜单项
  const renderMenuItem = (item: MenuItem, level: number = 0) => {
    const isExpanded = expandedMenus.includes(item.id)
    const hasChildren = item.children && item.children.length > 0
    const isActive = pathname === item.path || (hasChildren && item.children?.some(c => c.path === pathname))

    return (
      <div key={item.id} className="select-none">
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
                "h-4 w-4 transition-transform duration-200",
                isExpanded ? "rotate-180" : ""
              )}
            />
          )}
        </button>

        {/* 子菜单 */}
        {hasChildren && isExpanded && !sidebarCollapsed && (
          <div className="bg-accent/30">
            {item.children?.map(child => (
              <button
                key={child.id}
                onClick={() => child.path && router.push(child.path)}
                className={cn(
                  "w-full flex items-center px-4 py-2.5 text-sm transition-colors duration-200 pl-12",
                  pathname === child.path
                    ? "bg-primary/10 text-primary border-r-2 border-primary"
                    : "text-foreground/70 hover:bg-accent hover:text-foreground"
                )}
              >
                {child.label}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* 顶部导航栏 */}
      <header className="h-14 bg-card border-b border-border flex items-center justify-between shrink-0 z-50">
        {/* 左侧：系统名称 + 分割线 + 一级菜单 */}
        <div className="flex items-center h-full">
          {/* 系统名称 - 与侧边栏同宽 */}
          <div
            className={cn(
              "flex items-center gap-2 text-primary h-full border-r border-border px-4 transition-all duration-300",
              sidebarCollapsed ? "w-16 justify-center" : "w-56"
            )}
          >
            <Shield className="h-6 w-6 shrink-0" />
            {!sidebarCollapsed && <span className="font-bold text-lg truncate">机床监控</span>}
          </div>

          {/* 一级菜单 */}
          <nav className="hidden md:flex items-center gap-1 px-4">
            {topMenus.map(menu => (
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
            <span className="max-w-[100px] truncate">{user?.department}</span>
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
          <nav className="flex-1 overflow-y-auto py-2"
          >
            {sidebarMenus[activeTopMenu]?.map(item => renderMenuItem(item))}
          </nav>

          {/* 折叠按钮 - 放在最下方 */}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-3 border-t border-border hover:bg-accent transition-colors flex items-center justify-center shrink-0"
            title={sidebarCollapsed ? "展开侧边栏" : "折叠侧边栏"}
          >
            <Menu className="h-4 w-4" />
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
