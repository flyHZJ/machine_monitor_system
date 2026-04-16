"use client"

import { MainLayout } from "@/app/components/main-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Package, Plus, Minus, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { usePermissionCheck } from "@/app/hooks/usePermission"

export default function InventoryPage() {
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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Package className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">库存管理</h1>
              <p className="text-sm text-muted-foreground">备品备件库存管理</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              入库
            </Button>
            <Button variant="outline">
              <Minus className="h-4 w-4 mr-2" />
              出库
            </Button>
          </div>
        </div>

        {/* 库存统计 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">总库存数量</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">1,256</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">库存种类</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">86</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">本月入库</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">324</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground text-orange-600">库存预警</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              <div className="text-2xl font-bold text-orange-600">5</div>
            </CardContent>
          </Card>
        </div>

        {/* 库存列表 */}
        <Card>
          <CardHeader>
            <CardTitle>库存清单</CardTitle>
            <CardDescription>备品备件库存明细</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center justify-center border-2 border-dashed border-muted rounded-lg">
              <p className="text-muted-foreground">库存表格区域 - 待开发</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
