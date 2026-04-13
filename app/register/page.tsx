"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sun, Moon, Shield, UserPlus } from "lucide-react"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || ""

const roles = [
  { value: "操作者", label: "操作者" },
  { value: "维护者", label: "维护者" },
  { value: "检测者", label: "检测者" },
  { value: "管理者", label: "管理者" },
]

export default function RegisterPage() {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [isAdminVerified, setIsAdminVerified] = useState(false)
  const [adminToken, setAdminToken] = useState("")
  const [adminForm, setAdminForm] = useState({
    userName: "",
    password: "",
  })
  const [formData, setFormData] = useState({
    userName: "",
    password: "",
    confirmPassword: "",
    role: "",
    department: "",
  })
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // 验证管理员身份
  const handleAdminVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/verify-admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userName: adminForm.userName,
          password: adminForm.password,
        }),
      })
      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || "管理员验证失败")
      }

      // 验证成功，保存token并切换到注册表单
      setAdminToken(data.data.token)
      setIsAdminVerified(true)
      setError("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "管理员验证失败")
    } finally {
      setIsLoading(false)
    }
  }

  // 提交注册
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (formData.password !== formData.confirmPassword) {
      setError("两次输入的密码不一致")
      return
    }

    if (!formData.role) {
      setError("请选择角色")
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          userName: formData.userName,
          password: formData.password,
          role: formData.role,
          department: formData.department,
        }),
      })
      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || "注册失败")
      }

      router.push("/login")
    } catch (err) {
      setError(err instanceof Error ? err.message : "注册失败")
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
      <div className="absolute inset-0 bg-gradient-to-br from-secondary/10 via-background to-primary/5 dark:from-secondary/15 dark:via-background dark:to-primary/15" />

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
            {isAdminVerified ? (
              <UserPlus className="w-8 h-8 text-primary-foreground" />
            ) : (
              <Shield className="w-8 h-8 text-primary-foreground" />
            )}
          </div>
          <CardTitle className="text-2xl font-bold text-center bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text">
            {isAdminVerified ? "注册新账号" : "管理员验证"}
          </CardTitle>
          <CardDescription className="text-center text-muted-foreground">
            {isAdminVerified ? "请填写新用户信息" : "请先验证管理员身份"}
          </CardDescription>
        </CardHeader>

        {!isAdminVerified ? (
          // 管理员验证表单
          <form onSubmit={handleAdminVerify} className="relative">
            <CardContent className="space-y-4 relative">
              {error && (
                <div className="p-3 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg animate-in slide-in-from-top-2 font-medium">
                  {error}
                </div>
              )}
              <div className="p-3 text-sm text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <p className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  仅限管理员或超级管理员进行用户注册
                </p>
              </div>
              <div className="space-y-2 group">
                <Label htmlFor="adminUserName" className="text-muted-foreground group-focus-within:text-primary transition-colors">管理员用户名</Label>
                <Input
                  id="adminUserName"
                  type="text"
                  placeholder="请输入管理员用户名"
                  value={adminForm.userName}
                  onChange={(e) => setAdminForm({ ...adminForm, userName: e.target.value })}
                  required
                  className="bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 transition-all duration-300"
                />
              </div>
              <div className="space-y-2 group">
                <Label htmlFor="adminPassword" className="text-muted-foreground group-focus-within:text-primary transition-colors">管理员密码</Label>
                <Input
                  id="adminPassword"
                  type="password"
                  placeholder="请输入管理员密码"
                  value={adminForm.password}
                  onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                  required
                  className="bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 transition-all duration-300"
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col space-y-4 relative">
              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-primary-foreground transition-all duration-300 shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5"
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                    </svg>
                    验证中...
                  </span>
                ) : "验证管理员身份"}
              </Button>
              <p className="text-sm text-center text-muted-foreground">
                <Link href="/login" className="text-primary hover:text-primary/80 hover:underline transition-colors font-medium">
                  返回登录页面
                </Link>
              </p>
            </CardFooter>
          </form>
        ) : (
          // 用户注册表单
          <form onSubmit={handleSubmit} className="relative">
            <CardContent className="space-y-4 relative">
              {error && (
                <div className="p-3 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg animate-in slide-in-from-top-2 font-medium">
                  {error}
                </div>
              )}
              <div className="p-3 text-sm text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                <p className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  管理员验证通过，请填写新用户信息
                </p>
              </div>
              <div className="space-y-2 group">
                <Label htmlFor="userName" className="text-muted-foreground group-focus-within:text-primary transition-colors">用户名</Label>
                <Input
                  id="userName"
                  type="text"
                  placeholder="请输入用户名"
                  value={formData.userName}
                  onChange={(e) => setFormData({ ...formData, userName: e.target.value })}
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
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  className="bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 transition-all duration-300"
                />
              </div>
              <div className="space-y-2 group">
                <Label htmlFor="confirmPassword" className="text-muted-foreground group-focus-within:text-primary transition-colors">确认密码</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="请再次输入密码"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  required
                  className="bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 transition-all duration-300"
                />
              </div>
              <div className="space-y-2 group">
                <Label htmlFor="role" className="text-muted-foreground group-focus-within:text-primary transition-colors">角色</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value) => setFormData({ ...formData, role: value })}
                >
                  <SelectTrigger className="bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20">
                    <SelectValue placeholder="请选择角色" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.value} value={role.value}>
                        {role.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 group">
                <Label htmlFor="department" className="text-muted-foreground group-focus-within:text-primary transition-colors">部门</Label>
                <Input
                  id="department"
                  type="text"
                  placeholder="请输入部门"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  required
                  className="bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 transition-all duration-300"
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col space-y-4 relative">
              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-primary-foreground transition-all duration-300 shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5"
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                    </svg>
                    注册中...
                  </span>
                ) : "注册新用户"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsAdminVerified(false)
                  setError("")
                  setFormData({
                    userName: "",
                    password: "",
                    confirmPassword: "",
                    role: "",
                    department: "",
                  })
                }}
                className="w-full"
              >
                返回管理员验证
              </Button>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  )
}
