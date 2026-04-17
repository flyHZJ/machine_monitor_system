"use client"
import { useState, useEffect, useCallback, Fragment } from "react"
import { MainLayout } from "@/app/components/main-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ChevronDown, ChevronUp, FileText, RefreshCw } from "lucide-react"
import { usePermissionCheck } from "@/app/hooks/usePermission"

// moduleId 到角色名称的映射（用于显示）
const MODULE_TO_ROLE: Record<string, string> = {
  'push-operator': '操作者',
  'push-maintainer': '维护者',
  'push-inspector': '检测者',
}

interface PushItem {
  configItemId: number
  partId: number
  partName: string
  itemName: string
  dataType: string
  dataUnit: string
  lastDays: number
  lastResult: string
  lastRemark: string
  lastOperationRole: string
}

interface CurrentUser {
  id: number
  userName: string
  role: string
  department: string
}

export default function OperatorPushPage() {
  return <PushPageComponent moduleId="push-operator" title="操作者推送表单" />
}

function PushPageComponent({ moduleId, title }: { moduleId: string, title: string }) {
  const { isChecking, hasPermission } = usePermissionCheck()
  const [pushList, setPushList] = useState<PushItem[]>([])
  const [loading, setLoading] = useState(false)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [recordDialogOpen, setRecordDialogOpen] = useState(false)
  const [currentItem, setCurrentItem] = useState<PushItem | null>(null)
  const [recordValue, setRecordValue] = useState<string>("")
  const [remark, setRemark] = useState("")
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)

  const fetchPushList = useCallback(async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      if (!token) return
      const res = await fetch(`/api/offline/push?moduleId=${moduleId}`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (data.success) setPushList(data.data)
    } catch (error) { console.error("获取推送列表失败:", error) }
    finally { setLoading(false) }
  }, [moduleId])

  // 获取当前用户信息，并触发首次数据获取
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
      } catch (error) { console.error("获取用户信息失败:", error) }
    }
    fetchCurrentUser()
  }, [])

  // 页面加载时自动获取推送列表
  useEffect(() => {
    fetchPushList()
  }, [fetchPushList])

  // 页面可见性变化时自动刷新（从其他页面返回时更新数据）
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchPushList()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [fetchPushList])

  // 页面聚焦时自动刷新
  useEffect(() => {
    const handleFocus = () => { fetchPushList() }
    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [fetchPushList])

  const handleRecord = (item: PushItem) => {
    setCurrentItem(item)
    // 布尔量默认设为'false'（关闭），其他类型清空
    setRecordValue(item.dataType === '布尔量' ? 'false' : '')
    setRemark("")
    setRecordDialogOpen(true)
  }

  const handleSubmitRecord = async () => {
    if (!currentItem || recordValue === "" || !currentUser) return
    try {
      const token = localStorage.getItem("token")
      const res = await fetch("/api/offline/records", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          partId: currentItem.partId,
          itemId: currentItem.configItemId,
          recordValue,
          recordUserId: currentUser.id,
          recordUserName: currentUser.userName,
          recordDepartment: currentUser.department,
          operationRole: MODULE_TO_ROLE[moduleId],
          remark
        })
      })
      const data = await res.json()
      if (data.success) {
        setRecordDialogOpen(false)
        fetchPushList()
      } else {
        alert(data.error || "提交失败")
      }
    } catch (error) { console.error("提交记录失败:", error); alert("提交失败") }
  }

  if (isChecking) return <div className="h-screen flex items-center justify-center"><div>检查权限中...</div></div>
  if (!hasPermission) return <div className="h-screen flex items-center justify-center"><div>无权限访问</div></div>

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg"><FileText className="h-6 w-6 text-primary" /></div>
          <div className="flex-1"><h1 className="text-2xl font-bold">{MODULE_TO_ROLE[moduleId] || title}</h1><p className="text-sm text-muted-foreground">待填写的运维检测项 {currentUser ? `（${currentUser.userName}）` : ''}</p></div>
          <Button variant="outline" size="sm" className="gap-1" onClick={fetchPushList} disabled={loading}><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />刷新</Button>
        </div>

        <Card>
          <CardHeader><CardTitle>推送列表</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12"></TableHead>
                  <TableHead>部件名称</TableHead>
                  <TableHead>项目名称</TableHead>
                  <TableHead className="w-24 text-center">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-8">加载中...</TableCell></TableRow>
                ) : pushList.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-8">暂无待填写项</TableCell></TableRow>
                ) : (
                  pushList.map(item => (
                    <Fragment key={item.configItemId}>
                      <TableRow className="hover:bg-muted/30">
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => setExpandedId(expandedId === item.configItemId ? null : item.configItemId)}>
                            {expandedId === item.configItemId ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </Button>
                        </TableCell>
                        <TableCell className="font-medium">{item.partName}</TableCell>
                        <TableCell>{item.itemName}</TableCell>
                        <TableCell className="text-center"><Button size="sm" onClick={() => handleRecord(item)}>记录</Button></TableCell>
                      </TableRow>
                      {expandedId === item.configItemId && (
                        <TableRow>
                          <TableCell colSpan={4} className="bg-muted/30 p-4">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>数据类型：{item.dataType}</div>
                              <div>数据单位：{item.dataUnit}</div>
                              <div>上次记录角色：{item.lastOperationRole || "无"}</div>
                              <div>距上次记录：{item.lastDays === -1 ? "从未记录" : `${item.lastDays}天`}</div>
                              <div>上次结果：{item.lastResult || "无"}</div>
                              <div>备注：{item.lastRemark || "无"}</div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* 记录弹窗 */}
      <Dialog open={recordDialogOpen} onOpenChange={setRecordDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>记录检测数据</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            {currentItem && (
              <>
                <div className="text-sm text-muted-foreground">{currentItem.partName} - {currentItem.itemName}</div>
                {currentItem.dataType === '数字量' ? (
                  <div className="space-y-2"><Label>记录值</Label><Input type="number" value={recordValue} onChange={(e) => setRecordValue(e.target.value)} placeholder="请输入数值" /></div>
                ) : (
                  <div className="flex items-center space-x-2"><Label>状态</Label><Switch checked={recordValue === 'true'} onCheckedChange={(v) => setRecordValue(v ? 'true' : 'false')} /></div>
                )}
                <div className="space-y-2"><Label>备注</Label><Input value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="可选" /></div>
              </>
            )}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setRecordDialogOpen(false)}>取消</Button><Button onClick={handleSubmitRecord}>提交</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  )
}