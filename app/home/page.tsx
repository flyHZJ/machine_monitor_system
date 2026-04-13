"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "../hooks/useAuth"
import { DashboardLayout } from "../components/dashboard-layout"
import { User, Building2, Shield } from "lucide-react"

export default function HomePage() {
  const router = useRouter()
  const { user, isLoading, isAuthenticated } = useAuth()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isLoading, isAuthenticated, router])

  if (isLoading) {
    return (
      <DashboardLayout showHeader={false}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-lg">加载中...</div>
        </div>
      </DashboardLayout>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* User Info Card */}
          <Card className="backdrop-blur-xl bg-white/90 dark:bg-[#252538]/90 border border-gray-200/80 dark:border-[#4a4a6a]/80 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center space-x-4 pb-2">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <User className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <CardTitle className="text-lg">用户信息</CardTitle>
                <CardDescription>当前登录用户信息</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-2 bg-muted/50 rounded-lg">
                  <span className="text-sm text-muted-foreground">用户名</span>
                  <span className="text-sm font-medium">{user?.userName}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-muted/50 rounded-lg">
                  <span className="text-sm text-muted-foreground">角色</span>
                  <span className="text-sm font-medium">{user?.role}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Department Card */}
          <Card className="backdrop-blur-xl bg-white/90 dark:bg-[#252538]/90 border border-gray-200/80 dark:border-[#4a4a6a]/80 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center space-x-4 pb-2">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <Building2 className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <CardTitle className="text-lg">部门信息</CardTitle>
                <CardDescription>所属部门详情</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-2 bg-muted/50 rounded-lg">
                  <span className="text-sm text-muted-foreground">部门</span>
                  <span className="text-sm font-medium">{user?.department}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-muted/50 rounded-lg">
                  <span className="text-sm text-muted-foreground">用户ID</span>
                  <span className="text-sm font-medium">{user?.id}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Role Card */}
          <Card className="backdrop-blur-xl bg-white/90 dark:bg-[#252538]/90 border border-gray-200/80 dark:border-[#4a4a6a]/80 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center space-x-4 pb-2">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <Shield className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <CardTitle className="text-lg">权限信息</CardTitle>
                <CardDescription>当前角色权限</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-2 bg-muted/50 rounded-lg">
                  <span className="text-sm text-muted-foreground">角色类型</span>
                  <span className="text-sm font-medium">{user?.role}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-muted/50 rounded-lg">
                  <span className="text-sm text-muted-foreground">状态</span>
                  <span className="text-sm font-medium text-green-600">正常</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Welcome Section */}
        <Card className="backdrop-blur-xl bg-white/90 dark:bg-[#252538]/90 border border-gray-200/80 dark:border-[#4a4a6a]/80 shadow-lg">
          <CardHeader>
            <CardTitle>欢迎使用设备监控系统</CardTitle>
            <CardDescription>系统功能模块正在开发中，敬请期待...</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800/50">
                <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">设备管理</h3>
                <p className="text-sm text-blue-700 dark:text-blue-400">查看和管理所有设备信息</p>
              </div>
              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-100 dark:border-green-800/50">
                <h3 className="font-semibold text-green-900 dark:text-green-300 mb-2">维护记录</h3>
                <p className="text-sm text-green-700 dark:text-green-400">记录设备维护历史</p>
              </div>
              <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-100 dark:border-yellow-800/50">
                <h3 className="font-semibold text-yellow-900 dark:text-yellow-300 mb-2">检测任务</h3>
                <p className="text-sm text-yellow-700 dark:text-yellow-400">分配和执行检测任务</p>
              </div>
              <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-100 dark:border-purple-800/50">
                <h3 className="font-semibold text-purple-900 dark:text-purple-300 mb-2">系统设置</h3>
                <p className="text-sm text-purple-700 dark:text-purple-400">配置系统参数</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
