"use client"

import { useState, useEffect } from "react"
import { useTheme } from "next-themes"
import { Sun, Moon, Shield } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LogOut } from "lucide-react"
import { useAuth } from "../hooks/useAuth"

interface DashboardLayoutProps {
  children: React.ReactNode
  showHeader?: boolean
  title?: string
}

export function DashboardLayout({
  children,
  showHeader = true,
  title = "设备监控系统"
}: DashboardLayoutProps) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const { user, logout } = useAuth()

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* 主题切换按钮 */}
      <button
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className="fixed top-4 right-4 z-50 p-2 rounded-lg bg-background/80 backdrop-blur-sm border border-border/50 shadow-lg hover:bg-accent transition-all duration-300"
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

      {/* 背景装饰 - 多层渐变 */}
      <div className="fixed inset-0 bg-gradient-to-br from-primary/5 via-background to-secondary/20 dark:from-primary/10 dark:via-background dark:to-secondary/15 -z-10" />

      {/* Header */}
      {showHeader && (
        <header className="bg-background/80 backdrop-blur-xl border-b border-border/50 sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Shield className="h-8 w-8 text-primary" />
              <h1 className="text-xl font-bold">{title}</h1>
            </div>
            <div className="flex items-center space-x-4 pr-12">
              <span className="text-sm text-muted-foreground">欢迎，{user?.userName}</span>
              <Button variant="outline" size="sm" onClick={logout}>
                <LogOut className="h-4 w-4 mr-2" />
                退出
              </Button>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className="relative z-10">
        {children}
      </main>
    </div>
  )
}
