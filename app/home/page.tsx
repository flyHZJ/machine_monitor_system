"use client"

import { useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "../hooks/useAuth"
import { MainLayout } from "../components/main-layout"
import { User, Building2, Shield, Info } from "lucide-react"

export default function HomePage() {
  const router = useRouter()
  const pathname = usePathname()
  const { user, isLoading, isAuthenticated } = useAuth()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isLoading, isAuthenticated, router])

  if (isLoading) {
    return (
      <MainLayout>
        <div className="h-full flex items-center justify-center">
          <div className="text-lg">加载中...</div>
        </div>
      </MainLayout>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  // 默认显示欢迎页面（当没有匹配到具体页面时）
  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* 欢迎信息 */}
        <div className="flex items-center gap-4 p-6 bg-gradient-to-r from-primary/10 to-secondary/10 rounded-xl border border-primary/20">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
            <Shield className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">欢迎回来，{user?.userName}</h1>
            <p className="text-muted-foreground">
              您当前的角色是 <span className="font-medium text-primary">{user?.role}</span>，
              部门为 <span className="font-medium text-primary">{user?.department}</span>
            </p>
          </div>
        </div>

        {/* 信息卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center gap-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <User className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <CardTitle>用户信息</CardTitle>
                <CardDescription>当前登录账号信息</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between p-2 bg-muted/50 rounded-lg">
                <span className="text-sm text-muted-foreground">用户名</span>
                <span className="font-medium">{user?.userName}</span>
              </div>
              <div className="flex justify-between p-2 bg-muted/50 rounded-lg">
                <span className="text-sm text-muted-foreground">用户ID</span>
                <span className="font-medium">{user?.id}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center gap-4">
              <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <Building2 className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <CardTitle>部门信息</CardTitle>
                <CardDescription>所属组织架构</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between p-2 bg-muted/50 rounded-lg">
                <span className="text-sm text-muted-foreground">部门</span>
                <span className="font-medium">{user?.department}</span>
              </div>
              <div className="flex justify-between p-2 bg-muted/50 rounded-lg">
                <span className="text-sm text-muted-foreground">角色</span>
                <span className="font-medium">{user?.role}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center gap-4">
              <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <Shield className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <CardTitle>系统状态</CardTitle>
                <CardDescription>当前系统运行状态</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between p-2 bg-muted/50 rounded-lg">
                <span className="text-sm text-muted-foreground">系统状态</span>
                <span className="font-medium text-green-600">正常运行</span>
              </div>
              <div className="flex justify-between p-2 bg-muted/50 rounded-lg">
                <span className="text-sm text-muted-foreground">登录时间</span>
                <span className="font-medium">{new Date().toLocaleTimeString()}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 提示信息 */}
        <Card className="border-dashed">
          <CardHeader className="flex flex-row items-center gap-3">
            <Info className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-base font-medium">使用提示</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
              <li>点击顶部导航栏切换一级菜单</li>
              <li>左侧侧边栏显示二级和三级菜单，点击可展开/折叠</li>
              <li>点击菜单项可在右侧工作区显示对应内容</li>
              <li>使用右上角的主题切换按钮可在亮色/暗色模式间切换</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
