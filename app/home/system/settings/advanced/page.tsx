"use client"

import { MainLayout } from "@/app/components/main-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Cpu, Database, Server, AlertTriangle } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { usePermissionCheck } from "@/app/hooks/usePermission"

export default function AdvancedSettingsPage() {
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
      <div className="max-w-4xl mx-auto space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Cpu className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">高级设置</h1>
            <p className="text-sm text-muted-foreground">系统高级参数配置（仅管理者）</p>
          </div>
        </div>

        {/* 警告提示 */}
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            高级设置影响系统运行，请谨慎修改。不正确的配置可能导致系统异常。
          </AlertDescription>
        </Alert>

        {/* 数据库设置 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Database className="h-5 w-5" />
              数据库设置
            </CardTitle>
            <CardDescription>配置数据库连接参数</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="db-timeout">连接超时（秒）</Label>
              <Input id="db-timeout" defaultValue="30" className="max-w-xs" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="db-pool">连接池大小</Label>
              <Input id="db-pool" defaultValue="10" className="max-w-xs" />
            </div>
          </CardContent>
        </Card>

        {/* 服务器设置 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Server className="h-5 w-5" />
              服务器设置
            </CardTitle>
            <CardDescription>配置服务器运行参数</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="session-timeout">会话超时（分钟）</Label>
              <Input id="session-timeout" defaultValue="30" className="max-w-xs" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="max-upload">最大上传大小（MB）</Label>
              <Input id="max-upload" defaultValue="50" className="max-w-xs" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="log-level">日志级别</Label>
              <select defaultValue="info" className="flex h-9 w-full max-w-xs rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm">
                <option value="debug">DEBUG</option>
                <option value="info">INFO</option>
                <option value="warn">WARN</option>
                <option value="error">ERROR</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* 缓存设置 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Cpu className="h-5 w-5" />
              缓存设置
            </CardTitle>
            <CardDescription>配置系统缓存参数</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="cache-ttl">缓存有效期（分钟）</Label>
              <Input id="cache-ttl" defaultValue="60" className="max-w-xs" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="cache-size">最大缓存条目</Label>
              <Input id="cache-size" defaultValue="1000" className="max-w-xs" />
            </div>
          </CardContent>
        </Card>

        {/* 保存按钮 */}
        <div className="flex justify-end gap-2">
          <Button variant="outline">恢复默认</Button>
          <Button>保存设置</Button>
        </div>
      </div>
    </MainLayout>
  )
}
