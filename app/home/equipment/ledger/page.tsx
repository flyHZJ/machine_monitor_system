"use client"

/**
 * 设备台账页面
 *
 * 功能说明：
 * - 这是二级可点击菜单的示例
 * - 点击侧边栏"设备台账"直接进入此页面
 * - 不存在三级菜单层级
 *
 * 页面用途：展示设备的基本信息台账
 */

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { MainLayout } from "@/app/components/main-layout"
import { usePermissionCheck } from "@/app/hooks/usePermission"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Plus, Search, RotateCcw, Building2, Settings, Cpu } from "lucide-react"

export default function EquipmentLedgerPage() {
  const router = useRouter()
  const { isChecking, hasPermission } = usePermissionCheck()

  // 权限检查（必须在所有hooks之后）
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
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Building2 className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">设备台账</h1>
              <p className="text-sm text-muted-foreground">
                设备基本信息管理 — 直接可点击的二级菜单示例
              </p>
            </div>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            新增设备
          </Button>
        </div>

        {/* 说明卡片 */}
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Cpu className="h-5 w-5 text-muted-foreground" />
              模块说明
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
              <li>
                <strong>菜单类型：</strong>二级可点击菜单 — 点击侧边栏"设备台账"直接进入此页面，无三级子菜单
              </li>
              <li>
                <strong>模块ID：</strong><code className="px-1 py-0.5 bg-muted rounded text-xs">equipment-ledger</code>
              </li>
              <li>
                <strong>页面路径：</strong><code className="px-1 py-0.5 bg-muted rounded text-xs">/home/equipment/ledger</code>
              </li>
              <li>
                <strong>允许角色：</strong>操作者、维护者、检测者、管理者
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
                <Input
                  placeholder="请输入设备名称"
                  className="w-48"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground whitespace-nowrap">设备编号</span>
                <Input
                  placeholder="请输入设备编号"
                  className="w-48"
                />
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

        {/* 数据表格 - 占位数据 */}
        <Card>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="w-16 font-semibold">ID</TableHead>
                  <TableHead className="font-semibold">设备名称</TableHead>
                  <TableHead className="font-semibold">设备编号</TableHead>
                  <TableHead className="font-semibold">型号</TableHead>
                  <TableHead className="font-semibold">状态</TableHead>
                  <TableHead className="font-semibold">位置</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Settings className="h-12 w-12 opacity-20" />
                      <p>暂无设备数据</p>
                      <p className="text-sm">点击右上角"新增设备"按钮添加</p>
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
