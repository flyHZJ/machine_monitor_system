"use client"

import { MainLayout } from "@/app/components/main-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { History, Calendar, Clock } from "lucide-react"
import { usePermissionCheck } from "@/app/hooks/usePermission"

export default function HistoryPage() {
  const { isChecking, hasPermission } = usePermissionCheck()

  if (isChecking) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-lg">检查权限中...</div>
      </div>
    )
  }

  if (!hasPermission) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg font-medium">无权限访问</div>
          <p className="text-muted-foreground">正在跳转...</p>
        </div>
      </div>
    )
  }

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <History className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">全表历史记录</h1>
            <p className="text-sm text-muted-foreground">查看历史操作记录</p>
          </div>
        </div>

        {/* 统计卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">今日记录</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">128</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">本周记录</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">856</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">本月记录</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">3,420</div>
            </CardContent>
          </Card>
        </div>

        {/* 历史记录列表 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              历史记录列表
            </CardTitle>
            <CardDescription>显示所有历史操作记录</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4 p-4 border rounded-lg">
                  <Clock className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="font-medium">操作记录 #{i}</p>
                    <p className="text-sm text-muted-foreground">2025-04-13 10:30:00</p>
                  </div>
                  <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs">已完成</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
