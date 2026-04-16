"use client"

/**
 * 巡检记录页面
 *
 * 功能说明：
 * - 这是三级菜单的示例
 * - 属于"设备巡检"分组下的子菜单
 * - 分组标题"设备巡检"不可点击，三级菜单"巡检记录"可点击
 *
 * 页面用途：查看设备巡检的历史记录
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
import { Search, RotateCcw, FileText, Calendar, User, CheckCircle } from "lucide-react"

export default function InspectionRecordsPage() {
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
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <FileText className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">巡检记录</h1>
              <p className="text-sm text-muted-foreground">
                设备巡检历史记录 — 三级菜单示例
              </p>
            </div>
          </div>
          <Button className="gap-2">
            新增记录
          </Button>
        </div>

        {/* 说明卡片 */}
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base">模块说明</CardTitle>
            <CardDescription>三级菜单结构</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
              <li>
                <strong>菜单结构：</strong>设备巡检（分组标题）→ 巡检记录（可点击）
              </li>
              <li>
                <strong>分组标题：</strong>
                <code className="px-1 py-0.5 bg-muted rounded text-xs ml-1">equipment-inspection</code>
                — 不可点击，仅作分组展示
              </li>
              <li>
                <strong>当前页面：</strong>
                <code className="px-1 py-0.5 bg-muted rounded text-xs ml-1">inspection-records</code>
              </li>
              <li>
                <strong>页面路径：</strong>
                <code className="px-1 py-0.5 bg-muted rounded text-xs ml-1">/home/equipment/inspection/records</code>
              </li>
              <li>
                <strong>允许角色：</strong>维护者、检测者、管理者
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
                <span className="text-sm text-muted-foreground whitespace-nowrap">巡检日期</span>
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
                  <TableHead className="font-semibold">巡检项目</TableHead>
                  <TableHead className="font-semibold">巡检结果</TableHead>
                  <TableHead className="font-semibold">巡检人</TableHead>
                  <TableHead className="font-semibold">巡检日期</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <CheckCircle className="h-12 w-12 opacity-20" />
                      <p>暂无巡检记录</p>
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
