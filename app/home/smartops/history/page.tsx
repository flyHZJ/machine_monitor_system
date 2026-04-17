"use client"

import { useState, useCallback, useEffect } from "react"
import { MainLayout } from "@/app/components/main-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { History, Search, RotateCcw, ChevronLeft, ChevronRight, Trash2 } from "lucide-react"
import { usePermissionCheck } from "@/app/hooks/usePermission"

interface RecordItem {
  id: number
  partName: string
  itemName: string
  recordTime: string
  recordUserName: string
  recordDepartment: string
  recordValue: string
  dataUnit: string
  remark: string
}

interface Pagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export default function HistoryPage() {
  const { isChecking, hasPermission } = usePermissionCheck()
  const [records, setRecords] = useState<RecordItem[]>([])
  const [loading, setLoading] = useState(false)
  const [isRoot, setIsRoot] = useState(false)
  const [pagination, setPagination] = useState<Pagination>({ page: 1, pageSize: 14, total: 0, totalPages: 0 })
  const [searchParams, setSearchParams] = useState({ partName: "", itemName: "", recordUser: "", department: "", startDate: "", endDate: "" })
  const [pageSizeOptions] = useState([14, 28, 50, 100])

  const fetchRecords = useCallback(async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      const params = new URLSearchParams()
      params.append("page", String(pagination.page))
      params.append("pageSize", String(pagination.pageSize))
      if (searchParams.partName) params.append("partName", searchParams.partName)
      if (searchParams.itemName) params.append("itemName", searchParams.itemName)
      if (searchParams.recordUser) params.append("recordUser", searchParams.recordUser)
      if (searchParams.department) params.append("department", searchParams.department)
      if (searchParams.startDate) params.append("startDate", searchParams.startDate)
      if (searchParams.endDate) params.append("endDate", searchParams.endDate)

      const res = await fetch(`/api/offline/records?${params}`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (data.success) {
        setRecords(data.data.list)
        setPagination(prev => ({ ...prev, total: data.data.pagination.total, totalPages: data.data.pagination.totalPages }))
      }
    } catch (error) { console.error("获取记录失败:", error) }
    finally { setLoading(false) }
  }, [pagination.page, pagination.pageSize, searchParams])

  const handleSearch = () => { setPagination(prev => ({ ...prev, page: 1 })); fetchRecords() }
  const handleReset = () => { setSearchParams({ partName: "", itemName: "", recordUser: "", department: "", startDate: "", endDate: "" }); setPagination(prev => ({ ...prev, page: 1 })) }
  const handlePageChange = (page: number) => setPagination(prev => ({ ...prev, page }))

  // 获取当前用户信息，检查是否为ROOT
  useEffect(() => {
    const fetchCurrentUser = async () => {
      const token = localStorage.getItem("token")
      if (!token) return
      try {
        const res = await fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
        const data = await res.json()
        if (data.success && data.data.userName === 'ROOT') {
          setIsRoot(true)
        }
      } catch (e) { console.error("获取用户信息失败", e) }
    }
    fetchCurrentUser()
  }, [])

  // 删除记录（仅ROOT可用）
  const handleDeleteRecord = async (recordId: number) => {
    if (!confirm("确定要删除该条记录吗？")) return
    try {
      const token = localStorage.getItem("token")
      await fetch(`/api/offline/records/${recordId}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } })
      fetchRecords()
    } catch (error) { console.error("删除记录失败:", error) }
  }

  if (isChecking) return <div className="h-screen flex items-center justify-center"><div>检查权限中...</div></div>
  if (!hasPermission) return <div className="h-screen flex items-center justify-center"><div>无权限访问</div></div>

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg"><History className="h-6 w-6 text-primary" /></div>
          <div><h1 className="text-2xl font-bold">全表历史记录</h1><p className="text-sm text-muted-foreground">查看历史运维/检测记录</p></div>
        </div>

        <Card>
          <CardHeader><CardTitle>搜索条件</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div><Label className="text-sm">部件名称</Label><Input className="mt-1" value={searchParams.partName} onChange={(e) => setSearchParams(p => ({ ...p, partName: e.target.value }))} placeholder="模糊搜索" /></div>
              <div><Label className="text-sm">项目名称</Label><Input className="mt-1" value={searchParams.itemName} onChange={(e) => setSearchParams(p => ({ ...p, itemName: e.target.value }))} placeholder="模糊搜索" /></div>
              <div><Label className="text-sm">记录人</Label><Input className="mt-1" value={searchParams.recordUser} onChange={(e) => setSearchParams(p => ({ ...p, recordUser: e.target.value }))} /></div>
              <div><Label className="text-sm">记录部门</Label><Input className="mt-1" value={searchParams.department} onChange={(e) => setSearchParams(p => ({ ...p, department: e.target.value }))} /></div>
              <div><Label className="text-sm">开始日期</Label><Input className="mt-1" type="date" value={searchParams.startDate} onChange={(e) => setSearchParams(p => ({ ...p, startDate: e.target.value }))} /></div>
              <div><Label className="text-sm">结束日期</Label><Input className="mt-1" type="date" value={searchParams.endDate} onChange={(e) => setSearchParams(p => ({ ...p, endDate: e.target.value }))} /></div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button onClick={handleSearch} className="gap-2"><Search className="h-4 w-4" />查询</Button>
              <Button variant="outline" onClick={handleReset} className="gap-2"><RotateCcw className="h-4 w-4" />重置</Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead>部件名称</TableHead><TableHead>项目名称</TableHead><TableHead>记录时间</TableHead>
                  <TableHead>记录人</TableHead><TableHead>记录部门</TableHead><TableHead>记录结果</TableHead>
                  <TableHead>数据单位</TableHead><TableHead>备注</TableHead>
                  {isRoot && <TableHead className="w-20 text-center">操作</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? <TableRow><TableCell colSpan={isRoot ? 9 : 8} className="text-center py-8">加载中...</TableCell></TableRow> :
                 records.length === 0 ? <TableRow><TableCell colSpan={isRoot ? 9 : 8} className="text-center py-8">暂无数据</TableCell></TableRow> :
                 records.map(r => <TableRow key={r.id} className="hover:bg-muted/30">
                   <TableCell>{r.partName}</TableCell><TableCell>{r.itemName}</TableCell><TableCell>{r.recordTime}</TableCell>
                   <TableCell>{r.recordUserName}</TableCell><TableCell>{r.recordDepartment}</TableCell>
                   <TableCell>{r.recordValue}</TableCell><TableCell>{r.dataUnit}</TableCell><TableCell>{r.remark}</TableCell>
                   {isRoot && <TableCell className="text-center">
                     <div className="inline-flex justify-center gap-1">
                       <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleDeleteRecord(r.id)}><Trash2 className="h-4 w-4" /></Button>
                     </div>
                   </TableCell>}
                 </TableRow>)}
              </TableBody>
            </Table>
            {pagination.totalPages > 0 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">每页</span>
                  <Select value={pagination.pageSize.toString()} onValueChange={(v) => setPagination(p => ({ ...p, pageSize: Number(v), page: 1 }))}>
                    <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
                    <SelectContent>{pageSizeOptions.map(s => <SelectItem key={s} value={s.toString()}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                  <span className="text-sm text-muted-foreground">条</span>
                </div>
                <span className="text-sm text-muted-foreground">共 {pagination.total} 条，第 {pagination.page} / {pagination.totalPages} 页</span>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page <= 1}><ChevronLeft className="h-4 w-4" /></Button>
                  {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                    const start = Math.max(1, pagination.page - 2)
                    const p = start + i
                    return p <= pagination.totalPages && <Button key={p} variant={pagination.page === p ? "default" : "outline"} size="sm" onClick={() => handlePageChange(p)}>{p}</Button>
                  })}
                  <Button variant="outline" size="sm" onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages}><ChevronRight className="h-4 w-4" /></Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}