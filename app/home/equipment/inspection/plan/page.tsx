"use client"

/**
 * 巡检计划页面
 *
 * 功能说明：
 * - 这是另一个三级菜单的示例
 * - 与"巡检记录"同属于"设备巡检"分组
 * - 仅维护者和管理者可访问（比巡检记录少了检测者）
 *
 * 页面用途：管理设备巡检计划
 */

import { useState } from "react"
import { MainLayout } from "@/app/components/main-layout"
import { usePermissionCheck } from "@/app/hooks/usePermission"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Plus, Search, RotateCcw, Calendar, Clock, AlertCircle } from "lucide-react"

export default function InspectionPlanPage() {
  const { isChecking, hasPermission } = usePermissionCheck()

  if (isChecking) {
    return (
      <MainLayout>
        <div className="h-full flex items-center justify-center">
          <div className="text-lg">检查权限中...</div>
        </div>
      </MainLayout>
    )
  }

  if (!hasPermission) {
    return (
      <MainLayout>
        <div className="h-full flex items-center justify-center">
          <div className="text-center">
            <div className="text-lg font-medium">无权限访问</div>
            <p className="text-muted-foreground">您没有权限访问此页面</p>
          </div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
              <Calendar className="h-6 w-6 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">巡检计划</h1>
              <p className="text-sm text-muted-foreground">
                设备巡检计划管理 — 三级菜单示例
              </p>
            </div>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            新增计划
          </Button>
        </div>

        {/* 说明卡片 */}
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base">模块说明</CardTitle>
            <CardDescription>三级菜单结构（权限更严格）</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
              <li>
                <strong>菜单结构：</strong>设备巡检（分组标题）→ 巡检计划（可点击）
              </li>
              <li>
                <strong>与巡检记录的区别：</strong>允许角色少了"检测者"，仅维护者和管理者可访问
              </li>
              <li>
                <strong>当前页面：</strong>
                <code className="px-1 py-0.5 bg-muted rounded text-xs ml-1">inspection-plan</code>
              </li>
              <li>
                <strong>页面路径：</strong>
                <code className="px-1 py-0.5 bg-muted rounded text-xs ml-1">/home/equipment/inspection/plan</code>
              </li>
              <li>
                <strong>允许角色：</strong>维护者、管理者（比巡检记录少了检测者）
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* 搜索区域 */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground whitespace-nowrap">设备名称</span>
                <Input placeholder="请输入设备名称" className="w-40" />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground whitespace-nowrap">计划日期</span>
                <Input type="date" className="w-40" />
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <Button variant="outline" className="gap-2">
                  <Search className="h-4 w-4" />
                  搜索
                </Button>
                <Button variant="outline" className="gap-2">
                  <RotateCcw className="h-4 w-4" />
                  重置
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 数据表格 */}
        <Card>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">ID</TableHead>
                  <TableHead className="font-semibold">设备名称</TableHead>
                  <TableHead className="font-semibold">巡检周期</TableHead>
                  <TableHead className="font-semibold">下次巡检日期</TableHead>
                  <TableHead className="font-semibold">负责人</TableHead>
                  <TableHead className="font-semibold">状态</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Clock className="h-12 w-12 opacity-20" />
                      <p>暂无巡检计划</p>
                    </div>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
