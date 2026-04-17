"use client"

import { useState, useEffect, useCallback } from "react"
import { MainLayout } from "@/app/components/main-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Search, FileText } from "lucide-react"
import { usePermissionCheck } from "@/app/hooks/usePermission"

interface Part {
  id: number
  partName: string
}

interface ConfigItem {
  id: number
  itemName: string
  dataType: string
  dataUnit: string
  operationRole: string
}

interface CurrentUser {
  id: number
  userName: string
  role: string
  department: string
}

export default function SearchFillPage() {
  const { isChecking, hasPermission } = usePermissionCheck()
  const [parts, setParts] = useState<Part[]>([])
  const [selectedPartId, setSelectedPartId] = useState<number | null>(null)
  const [selectedPartName, setSelectedPartName] = useState<string>("")
  const [maintenanceItems, setMaintenanceItems] = useState<ConfigItem[]>([])
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null)
  const [selectedItemName, setSelectedItemName] = useState<string>("")
  const [selectedItemType, setSelectedItemType] = useState<string>("")
  const [selectedItemRole, setSelectedItemRole] = useState<string>("")
  const [recordValue, setRecordValue] = useState<string>("")
  const [remark, setRemark] = useState<string>("")
  const [submitting, setSubmitting] = useState(false)
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)

  // 获取部件列表
  const fetchParts = useCallback(async () => {
    try {
      const token = localStorage.getItem("token")
      const res = await fetch("/api/offline/parts", { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (data.success) setParts(data.data)
    } catch (error) { console.error("获取部件列表失败:", error) }
  }, [])

  // 获取运维检测项
  const fetchMaintenanceItems = useCallback(async (partId: number) => {
    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`/api/offline/config-items?partId=${partId}&category=maintenance`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (data.success) setMaintenanceItems(data.data)
    } catch (error) { console.error("获取运维检测项失败:", error) }
  }, [])

  useEffect(() => { fetchParts() }, [fetchParts])

  // 获取当前登录用户信息
  useEffect(() => {
    const fetchCurrentUser = async () => {
      const token = localStorage.getItem("token")
      if (!token) return
      try {
        const res = await fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
        const data = await res.json()
        if (data.success) {
          setCurrentUser({
            id: data.data.id,
            userName: data.data.userName,
            role: data.data.role,
            department: data.data.department
          })
        }
      } catch (error) { console.error("获取当前用户失败:", error) }
    }
    fetchCurrentUser()
  }, [])

  useEffect(() => {
    if (selectedPartId) {
      fetchMaintenanceItems(selectedPartId)
      const part = parts.find(p => p.id === selectedPartId)
      if (part) setSelectedPartName(part.partName)
    } else {
      setMaintenanceItems([])
      setSelectedPartName("")
    }
    setSelectedItemId(null)
    setSelectedItemName("")
    setSelectedItemType("")
    setSelectedItemRole("")
  }, [selectedPartId, fetchMaintenanceItems, parts])

  const handleSelectItem = (itemId: number) => {
    const item = maintenanceItems.find(i => i.id === itemId)
    if (item) {
      setSelectedItemId(itemId)
      setSelectedItemName(item.itemName)
      setSelectedItemType(item.dataType)
      setSelectedItemRole(item.operationRole)
      // 布尔量默认设为'false'（关闭），其他类型清空
      setRecordValue(item.dataType === '布尔量' ? 'false' : '')
    }
  }

  const handleSubmit = async () => {
    if (!selectedPartId || !selectedItemId || !recordValue) {
      alert("请填写完整信息")
      return
    }

    setSubmitting(true)
    try {
      const token = localStorage.getItem("token")
      const meRes = await fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      const meData = await meRes.json()
      if (!meData.success) { alert("获取用户信息失败"); return }

      const res = await fetch("/api/offline/records", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          partId: selectedPartId,
          itemId: selectedItemId,
          recordValue,
          recordUserId: meData.data.id,
          recordUserName: meData.data.userName,
          recordDepartment: meData.data.department,
          operationRole: meData.data.role,
          remark
        })
      })
      const data = await res.json()
      if (data.success) {
        alert("记录成功")
        setRecordValue("")
        setRemark("")
        setSelectedItemId(null)
        setSelectedItemName("")
        setSelectedItemType("")
        setSelectedItemRole("")
      } else {
        alert(data.error || "提交失败")
      }
    } catch (error) { console.error("提交记录失败:", error); alert("提交失败") }
    finally { setSubmitting(false) }
  }

  if (isChecking) return <div className="h-screen flex items-center justify-center"><div>检查权限中...</div></div>
  if (!hasPermission) return <div className="h-screen flex items-center justify-center"><div>无权限访问</div></div>

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg"><Search className="h-6 w-6 text-primary" /></div>
          <div><h1 className="text-2xl font-bold">全表搜索填写</h1><p className="text-sm text-muted-foreground">运维全表数据搜索与填写</p></div>
        </div>

        <Card>
          <CardHeader><CardTitle>选择检测项</CardTitle></CardHeader>
          <CardContent className="space-y-6">
            {/* 级联选择器 */}
            <div className="flex gap-4">
              <div className="flex-1">
                <Label>部件名称</Label>
                <Select value={selectedPartId?.toString() || ""} onValueChange={(v) => setSelectedPartId(Number(v))}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="选择部件" /></SelectTrigger>
                  <SelectContent>
                    {parts.map(p => <SelectItem key={p.id} value={p.id.toString()}>{p.partName}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1">
                <Label>项目名称</Label>
                <Select value={selectedItemId?.toString() || ""} onValueChange={(v) => handleSelectItem(Number(v))} disabled={!selectedPartId}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="选择项目" /></SelectTrigger>
                  <SelectContent>
                    {maintenanceItems.map(item => <SelectItem key={item.id} value={item.id.toString()}>{item.itemName}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {selectedItemId && (
              <>
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg">
                  <div><span className="text-sm text-muted-foreground">记录人：</span><span className="font-medium">{currentUser?.userName || '-'}</span></div>
                  <div><span className="text-sm text-muted-foreground">记录者类别：</span><span className="font-medium">{currentUser?.role || '-'}</span></div>
                  <div><span className="text-sm text-muted-foreground">记录部门：</span><span className="font-medium">{currentUser?.department || '-'}</span></div>
                  <div><span className="text-sm text-muted-foreground">记录时间：</span><span className="font-medium">{new Date().toLocaleString()}</span></div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>记录值 {selectedItemType === '数字量' && '(数值)'} {selectedItemType === '布尔量' && '(开关)'}</Label>
                    {selectedItemType === '数字量' ? (
                      <Input type="number" value={recordValue} onChange={(e) => setRecordValue(e.target.value)} placeholder="请输入数值" />
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">关闭</span>
                        <Switch checked={recordValue === 'true'} onCheckedChange={(v) => setRecordValue(v ? 'true' : 'false')} />
                        <span className="text-sm text-muted-foreground">开启</span>
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>备注（可选）</Label>
                    <Input value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="请输入备注信息" />
                  </div>
                  <Button onClick={handleSubmit} disabled={submitting} className="w-full">{submitting ? "提交中..." : "提交记录"}</Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}