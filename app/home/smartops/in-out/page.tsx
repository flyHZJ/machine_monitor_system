"use client"

import { MainLayout } from "@/app/components/main-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { ArrowLeftRight, ArrowDownLeft, ArrowUpRight, FileText } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { usePermissionCheck } from "@/app/hooks/usePermission"

export default function InOutPage() {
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
            <ArrowLeftRight className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">出入库记录</h1>
            <p className="text-sm text-muted-foreground">备品备件出入库明细记录</p>
          </div>
        </div>

        {/* 出入库标签页 */}
        <Tabs defaultValue="in" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="in" className="gap-2">
              <ArrowDownLeft className="h-4 w-4 text-green-600" />
              入库记录
            </TabsTrigger>
            <TabsTrigger value="out" className="gap-2">
              <ArrowUpRight className="h-4 w-4 text-orange-600" />
              出库记录
            </TabsTrigger>
          </TabsList>

          <TabsContent value="in" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-green-600">
                  <ArrowDownLeft className="h-5 w-5" />
                  入库记录
                </CardTitle>
                <CardDescription>备品备件入库明细</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { item: "轴承 #6204", qty: 50, date: "2025-04-13", operator: "张三" },
                    { item: "密封圈", qty: 100, date: "2025-04-12", operator: "李四" },
                    { item: "润滑油", qty: 20, date: "2025-04-11", operator: "王五" },
                  ].map((record, i) => (
                    <div key={i} className="flex items-center gap-4 p-4 border rounded-lg">
                      <div className="p-2 bg-green-100 rounded">
                        <ArrowDownLeft className="h-4 w-4 text-green-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{record.item}</p>
                        <p className="text-sm text-muted-foreground">
                          {record.date} · 操作人: {record.operator}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-green-600">+{record.qty}</p>
                        <p className="text-xs text-muted-foreground">入库</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="out" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-orange-600">
                  <ArrowUpRight className="h-5 w-5" />
                  出库记录
                </CardTitle>
                <CardDescription>备品备件出库明细</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { item: "轴承 #6204", qty: 10, date: "2025-04-13", operator: "张三" },
                    { item: "螺栓 M8", qty: 200, date: "2025-04-12", operator: "李四" },
                  ].map((record, i) => (
                    <div key={i} className="flex items-center gap-4 p-4 border rounded-lg">
                      <div className="p-2 bg-orange-100 rounded">
                        <ArrowUpRight className="h-4 w-4 text-orange-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{record.item}</p>
                        <p className="text-sm text-muted-foreground">
                          {record.date} · 操作人: {record.operator}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-orange-600">-{record.qty}</p>
                        <p className="text-xs text-muted-foreground">出库</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  )
}
