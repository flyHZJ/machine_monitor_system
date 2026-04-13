"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { login } from "../hooks/useAuth"
import { Sun, Moon } from "lucide-react"

export default function LoginPage() {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [userName, setUserName] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      await login(userName, password)
      router.push("/home")
    } catch (err) {
      setError(err instanceof Error ? err.message : "登录失败")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      {/* 主题切换按钮 */}
      <button
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className="absolute top-4 right-4 z-50 p-2 rounded-lg bg-background/80 backdrop-blur-sm border border-border/50 shadow-lg hover:bg-accent transition-all duration-300"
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
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-secondary/20 dark:from-primary/15 dark:via-background dark:to-secondary/25" />

      <Card className="w-full max-w-md relative z-10 backdrop-blur-xl bg-white/95 dark:bg-[#252538]/95 border border-gray-200/80 dark:border-[#4a4a6a]/80 shadow-2xl shadow-primary/10 dark:shadow-[#0a0a1a]/80 dark:shadow-2xl transition-all duration-500 hover:shadow-primary/20 dark:hover:shadow-[#1a1a2e] hover:-translate-y-1.5 hover:border-primary/40 dark:hover:border-[#5a5a7a] animate-in fade-in zoom-in-95 duration-500 overflow-hidden ring-1 ring-black/5 dark:ring-white/10">
        {/* 几何装饰 - 右上角渐变圆 */}
        <div className="absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br from-primary/20 to-secondary/10 rounded-full blur-2xl opacity-60 dark:opacity-40 pointer-events-none" />
        {/* 几何装饰 - 左下角渐变圆 */}
        <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-gradient-to-tr from-secondary/15 to-primary/5 rounded-full blur-2xl opacity-50 dark:opacity-30 pointer-events-none" />
        {/* 几何装饰 - 细网格背景 */}
        <div
          className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none"
          style={{
            backgroundImage: `linear-gradient(rgba(120, 120, 120, 0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(120, 120, 120, 0.5) 1px, transparent 1px)`,
            backgroundSize: '24px 24px'
          }}
        />
        <CardHeader className="space-y-1 relative">
          <div className="mx-auto w-16 h-16 mb-4 rounded-2xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg shadow-primary/25 animate-in bounce-in duration-700">
            <svg className="w-8 h-8 text-primary-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
            </svg>
          </div>
          <CardTitle className="text-2xl font-bold text-center bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text">设备监控系统</CardTitle>
          <CardDescription className="text-center text-muted-foreground">请输入您的账号和密码登录</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit} className="relative">
          <CardContent className="space-y-4 relative">
            {error && (
              <div className="p-3 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg animate-in slide-in-from-top-2 font-medium">
                {error}
              </div>
            )}
            <div className="space-y-2 group">
              <Label htmlFor="userName" className="text-muted-foreground group-focus-within:text-primary transition-colors">用户名</Label>
              <Input
                id="userName"
                type="text"
                placeholder="请输入用户名"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                required
                className="bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 transition-all duration-300"
              />
            </div>
            <div className="space-y-2 group">
              <Label htmlFor="password" className="text-muted-foreground group-focus-within:text-primary transition-colors">密码</Label>
              <Input
                id="password"
                type="password"
                placeholder="请输入密码"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 transition-all duration-300"
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4 relative">
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary transition-all duration-300 shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                  </svg>
                  登录中...
                </span>
              ) : "登录"}
            </Button>
            <p className="text-sm text-center text-muted-foreground">
              还没有账号？{" "}
              <Link href="/register" className="text-primary hover:text-primary/80 hover:underline transition-colors font-medium">
                立即注册
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
