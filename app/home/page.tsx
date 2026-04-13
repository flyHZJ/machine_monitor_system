"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "../hooks/useAuth"
import { LogOut, User, Building2, Shield } from "lucide-react"

export default function HomePage() {
  const router = useRouter()
  const { user, isLoading, isAuthenticated, logout } = useAuth()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isLoading, isAuthenticated, router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">加载中...</div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Shield className="h-8 w-8 text-primary" />
            <h1 className="text-xl font-bold">设备监控系统</h1>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-muted-foreground">欢迎，{user?.userName}</span>
            <Button variant="outline" size="sm" onClick={logout}>
              <LogOut className="h-4 w-4 mr-2" />
              退出
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* User Info Card */}
          <Card>
            <CardHeader className="flex flex-row items-center space-x-4 pb-2">
              <User className="h-8 w-8 text-blue-500" />
              <div>
                <CardTitle className="text-lg">用户信息</CardTitle>
                <CardDescription>当前登录用户信息</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">用户名</span>
                  <span className="text-sm font-medium">{user?.userName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">角色</span>
                  <span className="text-sm font-medium">{user?.role}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Department Card */}
          <Card>
            <CardHeader className="flex flex-row items-center space-x-4 pb-2">
              <Building2 className="h-8 w-8 text-green-500" />
              <div>
                <CardTitle className="text-lg">部门信息</CardTitle>
                <CardDescription>所属部门详情</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">部门</span>
                  <span className="text-sm font-medium">{user?.department}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">用户ID</span>
                  <span className="text-sm font-medium">{user?.id}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Role Card */}
          <Card>
            <CardHeader className="flex flex-row items-center space-x-4 pb-2">
              <Shield className="h-8 w-8 text-purple-500" />
              <div>
                <CardTitle className="text-lg">权限信息</CardTitle>
                <CardDescription>当前角色权限</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">角色类型</span>
                  <span className="text-sm font-medium">{user?.role}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">状态</span>
                  <span className="text-sm font-medium text-green-600">正常</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Welcome Section */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>欢迎使用设备监控系统</CardTitle>
            <CardDescription>
              系统功能模块正在开发中，敬请期待...
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                <h3 className="font-semibold text-blue-900 mb-2">设备管理</h3>
                <p className="text-sm text-blue-700">查看和管理所有设备信息</p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg border border-green-100">
                <h3 className="font-semibold text-green-900 mb-2">维护记录</h3>
                <p className="text-sm text-green-700">记录设备维护历史</p>
              </div>
              <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-100">
                <h3 className="font-semibold text-yellow-900 mb-2">检测任务</h3>
                <p className="text-sm text-yellow-700">分配和执行检测任务</p>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg border border-purple-100">
                <h3 className="font-semibold text-purple-900 mb-2">系统设置</h3>
                <p className="text-sm text-purple-700">配置系统参数</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
