"use client"

import { useState, useEffect, useCallback } from "react"
import { MainLayout } from "@/app/components/main-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Switch } from "@/components/ui/switch"
import { Plus, Trash2, Upload, Download, Pencil, X } from "lucide-react"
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
  initialValue: string
  remark: string
  category: string
  operationRole: string
}

interface Strategy {
  id?: number
  strategyType: string
  threshold?: number
  frequencyDays?: number
  trueFrequencyDays?: number
  falseFrequencyDays?: number
}

interface SparePart {
  id: number
  itemName: string
  model: string
  spec: string
  brand: string
  quantity: number
  price: number
  cycleDays: number
}

export default function ConfigPage() {
  const { isChecking, hasPermission } = usePermissionCheck()
  const [parts, setParts] = useState<Part[]>([])
  const [selectedPartId, setSelectedPartId] = useState<number | null>(null)
  const [selectedPartName, setSelectedPartName] = useState<string>("")
  const [newPartName, setNewPartName] = useState("")
  const [basicItems, setBasicItems] = useState<ConfigItem[]>([])
  const [maintenanceItems, setMaintenanceItems] = useState<(ConfigItem & { strategies: Strategy[] })[]>([])
  const [spareParts, setSpareParts] = useState<SparePart[]>([])
  const [loading, setLoading] = useState(false)

  // 弹窗状态
  const [basicDialogOpen, setBasicDialogOpen] = useState(false)
  const [maintenanceDialogOpen, setMaintenanceDialogOpen] = useState(false)
  const [spareDialogOpen, setSpareDialogOpen] = useState(false)

  // 编辑状态：null = 新增，number = 编辑
  const [editingBasicId, setEditingBasicId] = useState<number | null>(null)
  const [editingMaintenanceId, setEditingMaintenanceId] = useState<number | null>(null)
  const [editingSpareId, setEditingSpareId] = useState<number | null>(null)

  // 新增/编辑数据
  const [editingBasicItem, setEditingBasicItem] = useState<Partial<ConfigItem>>({})
  const [editingMaintenanceItem, setEditingMaintenanceItem] = useState<Partial<ConfigItem & { strategies: Strategy[] }>>({})
  const [editingSparePart, setEditingSparePart] = useState<Partial<SparePart>>({})

  // 获取部件列表
  const fetchParts = useCallback(async () => {
    try {
      const token = localStorage.getItem("token")
      const res = await fetch("/api/offline/parts", { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (data.success) setParts(data.data)
    } catch (error) { console.error("获取部件列表失败:", error) }
  }, [])

  // 获取部件详情
  const fetchPartDetails = useCallback(async (partId: number) => {
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`/api/offline/parts/${partId}`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (data.success) {
        setBasicItems(data.data.basicItems || [])
        setMaintenanceItems(data.data.maintenanceItems?.map((item: any) => ({
          ...item,
          strategies: item.strategies || []
        })) || [])
        setSpareParts(data.data.spareParts || [])
        const part = parts.find(p => p.id === partId)
        if (part) setSelectedPartName(part.partName)
      }
    } catch (error) { console.error("获取部件详情失败:", error) }
    finally { setLoading(false) }
  }, [parts])

  useEffect(() => { fetchParts() }, [fetchParts])

  useEffect(() => {
    if (selectedPartId) fetchPartDetails(selectedPartId)
    else {
      setBasicItems([])
      setMaintenanceItems([])
      setSpareParts([])
    }
  }, [selectedPartId, fetchPartDetails])

  // 打开新增弹窗
  const openBasicAdd = () => {
    setEditingBasicId(null)
    setEditingBasicItem({})
    setBasicDialogOpen(true)
  }

  // 打开编辑弹窗
  const openBasicEdit = (item: ConfigItem) => {
    setEditingBasicId(item.id)
    setEditingBasicItem({ ...item })
    setBasicDialogOpen(true)
  }

  // 基本信息 - 保存
  const handleSaveBasicItem = async () => {
    if (!selectedPartId || !editingBasicItem.itemName) return
    try {
      const token = localStorage.getItem("token")
      const isEdit = editingBasicId !== null
      const url = isEdit ? `/api/offline/config-items/${editingBasicId}` : "/api/offline/config-items"
      const method = isEdit ? "PUT" : "POST"
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...editingBasicItem, partId: selectedPartId, category: "basic" })
      })
      const data = await res.json()
      if (data.success) {
        setBasicDialogOpen(false)
        setEditingBasicItem({})
        setEditingBasicId(null)
        fetchPartDetails(selectedPartId)
      } else alert(data.error)
    } catch (error) { console.error("保存基本信息失败:", error) }
  }

  // 基本信息 - 删除
  const handleDeleteBasicItem = async (id: number) => {
    if (!confirm("确定要删除该项目吗？")) return
    try {
      const token = localStorage.getItem("token")
      await fetch(`/api/offline/config-items/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } })
      if (selectedPartId) fetchPartDetails(selectedPartId)
    } catch (error) { console.error("删除基本信息失败:", error) }
  }

  // 打开运维信息新增/编辑
  const openMaintenanceAdd = () => {
    setEditingMaintenanceId(null)
    setEditingMaintenanceItem({ strategies: [] })
    setMaintenanceDialogOpen(true)
  }

  const openMaintenanceEdit = (item: ConfigItem & { strategies: Strategy[] }) => {
    setEditingMaintenanceId(item.id)
    setEditingMaintenanceItem({ ...item })
    setMaintenanceDialogOpen(true)
  }

  // 添加阈值区间
  const addThresholdRange = () => {
    setEditingMaintenanceItem(prev => ({
      ...prev,
      strategies: [...(prev.strategies || []), { strategyType: 'threshold', threshold: 0, frequencyDays: 0 }]
    }))
  }

  // 删除阈值区间
  const removeThresholdRange = (index: number) => {
    setEditingMaintenanceItem(prev => ({
      ...prev,
      strategies: prev.strategies?.filter((_, i) => i !== index) || []
    }))
  }

  // 更新阈值区间
  const updateThresholdRange = (index: number, field: string, value: number) => {
    setEditingMaintenanceItem(prev => ({
      ...prev,
      strategies: prev.strategies?.map((s, i) => i === index ? { ...s, [field]: value } : s) || []
    }))
  }

  // 运维信息 - 保存
  const handleSaveMaintenanceItem = async () => {
    if (!selectedPartId || !editingMaintenanceItem.itemName) return
    try {
      const token = localStorage.getItem("token")
      const isEdit = editingMaintenanceId !== null
      const url = isEdit ? `/api/offline/config-items/${editingMaintenanceId}` : "/api/offline/config-items"
      const method = isEdit ? "PUT" : "POST"

      // 构建请求体
      const body: any = {
        itemName: editingMaintenanceItem.itemName,
        dataType: editingMaintenanceItem.dataType,
        dataUnit: editingMaintenanceItem.dataUnit,
        initialValue: editingMaintenanceItem.initialValue,
        remark: editingMaintenanceItem.remark,
        operationRole: editingMaintenanceItem.operationRole,
        partId: selectedPartId,
        category: "maintenance"
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body)
      })
      const data = await res.json()
      if (data.success) {
        // 保存策略（编辑模式下先删除旧策略再新增）
        if (isEdit) {
          // 删除旧策略
          const strategiesRes = await fetch(`/api/offline/strategies?configItemId=${editingMaintenanceId}`, { headers: { Authorization: `Bearer ${token}` } })
          const strategiesData = await strategiesRes.json()
          if (strategiesData.success) {
            for (const s of strategiesData.data) {
              await fetch(`/api/offline/strategies/${s.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } })
            }
          }
        }

        // 保存新策略
        const strategies = editingMaintenanceItem.strategies || []
        if (strategies.length > 0) {
          const configItemId = isEdit ? editingMaintenanceId : data.data.id
          for (const s of strategies) {
            await fetch("/api/offline/strategies", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({ configItemId, ...s })
            })
          }
        }

        setMaintenanceDialogOpen(false)
        setEditingMaintenanceItem({})
        setEditingMaintenanceId(null)
        fetchPartDetails(selectedPartId)
      } else alert(data.error)
    } catch (error) { console.error("保存运维信息失败:", error) }
  }

  // 运维信息 - 删除
  const handleDeleteMaintenanceItem = async (id: number) => {
    if (!confirm("确定要删除该项目吗？")) return
    try {
      const token = localStorage.getItem("token")
      await fetch(`/api/offline/config-items/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } })
      if (selectedPartId) fetchPartDetails(selectedPartId)
    } catch (error) { console.error("删除运维信息失败:", error) }
  }

  // 打开备件新增/编辑
  const openSpareAdd = () => {
    setEditingSpareId(null)
    setEditingSparePart({})
    setSpareDialogOpen(true)
  }

  const openSpareEdit = (sp: SparePart) => {
    setEditingSpareId(sp.id)
    setEditingSparePart({ ...sp })
    setSpareDialogOpen(true)
  }

  // 备件信息 - 保存
  const handleSaveSparePart = async () => {
    if (!selectedPartId || !editingSparePart.itemName) return
    try {
      const token = localStorage.getItem("token")
      const isEdit = editingSpareId !== null
      const url = isEdit ? `/api/offline/spare-parts/${editingSpareId}` : "/api/offline/spare-parts"
      const method = isEdit ? "PUT" : "POST"
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...editingSparePart, partId: selectedPartId })
      })
      const data = await res.json()
      if (data.success) {
        setSpareDialogOpen(false)
        setEditingSparePart({})
        setEditingSpareId(null)
        fetchPartDetails(selectedPartId)
      } else alert(data.error)
    } catch (error) { console.error("保存备件信息失败:", error) }
  }

  // 备件信息 - 删除
  const handleDeleteSparePart = async (id: number) => {
    if (!confirm("确定要删除该备件吗？")) return
    try {
      const token = localStorage.getItem("token")
      await fetch(`/api/offline/spare-parts/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } })
      if (selectedPartId) fetchPartDetails(selectedPartId)
    } catch (error) { console.error("删除备件信息失败:", error) }
  }

  // 创建新部件
  const handleCreatePart = async () => {
    if (!newPartName.trim()) return
    try {
      const token = localStorage.getItem("token")
      const res = await fetch("/api/offline/parts", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ partName: newPartName })
      })
      const data = await res.json()
      if (data.success) {
        setNewPartName("")
        fetchParts()
        setSelectedPartId(data.data.id)
      } else alert(data.error)
    } catch (error) { console.error("创建部件失败:", error) }
  }

  // 删除部件
  const handleDeletePart = async () => {
    if (!selectedPartId) return
    if (!confirm("确定要删除该部件吗？")) return
    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`/api/offline/parts/${selectedPartId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (data.success) {
        setSelectedPartId(null)
        fetchParts()
      } else alert(data.error)
    } catch (error) { console.error("删除部件失败:", error) }
  }

  // 导入导出
  const handleExport = () => {
    const config = { partName: selectedPartName, basicItems, maintenanceItems, spareParts }
    const json = JSON.stringify(config, null, 2)
    const blob = new Blob([json], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${selectedPartName}-config.json`
    a.click()
  }

  const handleImport = () => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".json"
    input.onchange = async (e: any) => {
      const file = e.target.files[0]
      if (!file) return
      const text = await file.text()
      try {
        const config = JSON.parse(text)
        alert("导入功能开发中")
      } catch { alert("无效的JSON文件") }
    }
    input.click()
  }

  if (isChecking) return <div className="h-screen flex items-center justify-center"><div>检查权限中...</div></div>
  if (!hasPermission) return <div className="h-screen flex items-center justify-center"><div>无权限访问</div></div>

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">运维配置</h1>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Select value={selectedPartId?.toString() || ""} onValueChange={(v) => setSelectedPartId(Number(v))}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="选择部件" />
                </SelectTrigger>
                <SelectContent>
                  {parts.map(p => <SelectItem key={p.id} value={p.id.toString()}>{p.partName}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input placeholder="新建部件名称" value={newPartName} onChange={(e) => setNewPartName(e.target.value)} className="w-40" />
              <Button size="sm" onClick={handleCreatePart}><Plus className="h-4 w-4 mr-1" />新增</Button>
            </div>
            {selectedPartId && <Button variant="destructive" size="sm" onClick={handleDeletePart}><Trash2 className="h-4 w-4 mr-1" />移除</Button>}
          </div>
        </div>

        {!selectedPartId ? (
          <Card><CardContent className="p-8 text-center text-muted-foreground">请选择或创建一个部件</CardContent></Card>
        ) : (
          <Tabs defaultValue="basic">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="basic">基本信息</TabsTrigger>
              <TabsTrigger value="maintenance">运维信息</TabsTrigger>
              <TabsTrigger value="spare">备件信息</TabsTrigger>
              <TabsTrigger value="import">导入导出</TabsTrigger>
            </TabsList>

            {/* 基本信息 Tab */}
            <TabsContent value="basic">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>基本信息配置</CardTitle>
                  <Button onClick={openBasicAdd}><Plus className="h-4 w-4 mr-2" />增加项目</Button>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow><TableHead>项目名称</TableHead><TableHead>数据类型</TableHead><TableHead>数据单位</TableHead><TableHead>初始值</TableHead><TableHead>备注</TableHead><TableHead className="w-32">操作</TableHead></TableRow>
                    </TableHeader>
                    <TableBody>
                      {basicItems.map(item => (
                        <TableRow key={item.id}>
                          <TableCell>{item.itemName}</TableCell>
                          <TableCell>{item.dataType}</TableCell>
                          <TableCell>{item.dataUnit}</TableCell>
                          <TableCell>{item.initialValue}</TableCell>
                          <TableCell>{item.remark}</TableCell>
                          <TableCell className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => openBasicEdit(item)}><Pencil className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleDeleteBasicItem(item.id)}><Trash2 className="h-4 w-4" /></Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {basicItems.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8">暂无数据</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* 运维信息 Tab */}
            <TabsContent value="maintenance">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>运维信息配置</CardTitle>
                  <Button onClick={openMaintenanceAdd}><Plus className="h-4 w-4 mr-2" />增加项目</Button>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow><TableHead>项目名称</TableHead><TableHead>数据类型</TableHead><TableHead>数据单位</TableHead><TableHead>操作角色</TableHead><TableHead>初始值</TableHead><TableHead className="w-32">操作</TableHead></TableRow>
                    </TableHeader>
                    <TableBody>
                      {maintenanceItems.map(item => (
                        <TableRow key={item.id}>
                          <TableCell>{item.itemName}</TableCell>
                          <TableCell>{item.dataType}</TableCell>
                          <TableCell>{item.dataUnit}</TableCell>
                          <TableCell>{item.operationRole}</TableCell>
                          <TableCell>{item.initialValue}</TableCell>
                          <TableCell className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => openMaintenanceEdit(item)}><Pencil className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleDeleteMaintenanceItem(item.id)}><Trash2 className="h-4 w-4" /></Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {maintenanceItems.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8">暂无数据</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* 备件信息 Tab */}
            <TabsContent value="spare">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>备件信息配置</CardTitle>
                  <Button onClick={openSpareAdd}><Plus className="h-4 w-4 mr-2" />增加备件</Button>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow><TableHead>备件名称</TableHead><TableHead>型号</TableHead><TableHead>指标</TableHead><TableHead>品牌</TableHead><TableHead>数量</TableHead><TableHead>价格</TableHead><TableHead>周期(天)</TableHead><TableHead className="w-32">操作</TableHead></TableRow>
                    </TableHeader>
                    <TableBody>
                      {spareParts.map(sp => (
                        <TableRow key={sp.id}>
                          <TableCell>{sp.itemName}</TableCell>
                          <TableCell>{sp.model}</TableCell>
                          <TableCell>{sp.spec}</TableCell>
                          <TableCell>{sp.brand}</TableCell>
                          <TableCell>{sp.quantity}</TableCell>
                          <TableCell>{sp.price}</TableCell>
                          <TableCell>{sp.cycleDays}</TableCell>
                          <TableCell className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => openSpareEdit(sp)}><Pencil className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleDeleteSparePart(sp.id)}><Trash2 className="h-4 w-4" /></Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {spareParts.length === 0 && <TableRow><TableCell colSpan={8} className="text-center py-8">暂无数据</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* 导入导出 Tab */}
            <TabsContent value="import">
              <Card>
                <CardHeader><CardTitle>导入导出配置</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-muted-foreground">将当前部件配置导出为JSON，或从JSON文件导入配置</p>
                  <div className="flex gap-4">
                    <Button variant="outline" onClick={handleExport}><Download className="h-4 w-4 mr-2" />导出配置</Button>
                    <Button variant="outline" onClick={handleImport}><Upload className="h-4 w-4 mr-2" />导入配置</Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>

      {/* 基本信息新增/编辑弹窗 */}
      <Dialog open={basicDialogOpen} onOpenChange={(open) => { setBasicDialogOpen(open); if (!open) { setEditingBasicId(null); setEditingBasicItem({}) } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editingBasicId ? "编辑基本信息" : "新增基本信息"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2"><Label>项目名称</Label><Input value={editingBasicItem.itemName || ""} onChange={(e) => setEditingBasicItem(prev => ({ ...prev, itemName: e.target.value }))} /></div>
            <div className="space-y-2"><Label>数据类型</Label>
              <Select value={editingBasicItem.dataType || ""} onValueChange={(v) => setEditingBasicItem(prev => ({ ...prev, dataType: v }))}>
                <SelectTrigger><SelectValue placeholder="选择数据类型" /></SelectTrigger>
                <SelectContent><SelectItem value="数字量">数字量</SelectItem><SelectItem value="字符串">字符串</SelectItem><SelectItem value="布尔量">布尔量</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>数据单位</Label><Input value={editingBasicItem.dataUnit || ""} onChange={(e) => setEditingBasicItem(prev => ({ ...prev, dataUnit: e.target.value }))} /></div>
            <div className="space-y-2"><Label>初始值</Label>
              {editingBasicItem.dataType === '数字量' ? (
                <Input type="number" step="any" value={editingBasicItem.initialValue || ""} onChange={(e) => setEditingBasicItem(prev => ({ ...prev, initialValue: e.target.value }))} placeholder="请输入数值" />
              ) : editingBasicItem.dataType === '布尔量' ? (
                <div className="flex items-center gap-2 pt-2">
                  <Switch checked={editingBasicItem.initialValue === 'true'} onCheckedChange={(v) => setEditingBasicItem(prev => ({ ...prev, initialValue: v ? 'true' : 'false' }))} />
                  <span className="text-sm">{editingBasicItem.initialValue === 'true' ? '开启' : '关闭'}</span>
                </div>
              ) : (
                <Input value={editingBasicItem.initialValue || ""} onChange={(e) => setEditingBasicItem(prev => ({ ...prev, initialValue: e.target.value }))} placeholder="请输入文本" />
              )}
            </div>
            <div className="space-y-2"><Label>备注</Label><Input value={editingBasicItem.remark || ""} onChange={(e) => setEditingBasicItem(prev => ({ ...prev, remark: e.target.value }))} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => { setBasicDialogOpen(false); setEditingBasicId(null); setEditingBasicItem({}) }}>取消</Button><Button onClick={handleSaveBasicItem}>保存</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 运维信息新增/编辑弹窗 */}
      <Dialog open={maintenanceDialogOpen} onOpenChange={(open) => { setMaintenanceDialogOpen(open); if (!open) { setEditingMaintenanceId(null); setEditingMaintenanceItem({}) } }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{editingMaintenanceId ? "编辑运维信息" : "新增运维信息"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
            <div className="space-y-2"><Label>项目名称</Label><Input value={editingMaintenanceItem.itemName || ""} onChange={(e) => setEditingMaintenanceItem(prev => ({ ...prev, itemName: e.target.value }))} /></div>
            <div className="space-y-2"><Label>数据类型</Label>
              <Select value={editingMaintenanceItem.dataType || ""} onValueChange={(v) => setEditingMaintenanceItem(prev => ({ ...prev, dataType: v }))}>
                <SelectTrigger><SelectValue placeholder="选择数据类型" /></SelectTrigger>
                <SelectContent><SelectItem value="数字量">数字量</SelectItem><SelectItem value="布尔量">布尔量</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>数据单位</Label><Input value={editingMaintenanceItem.dataUnit || ""} onChange={(e) => setEditingMaintenanceItem(prev => ({ ...prev, dataUnit: e.target.value }))} /></div>
            <div className="space-y-2"><Label>操作角色</Label>
              <Select value={editingMaintenanceItem.operationRole || ""} onValueChange={(v) => setEditingMaintenanceItem(prev => ({ ...prev, operationRole: v }))}>
                <SelectTrigger><SelectValue placeholder="选择操作角色" /></SelectTrigger>
                <SelectContent><SelectItem value="操作者">操作者</SelectItem><SelectItem value="维护者">维护者</SelectItem><SelectItem value="检测者">检测者</SelectItem><SelectItem value="管理者">管理者</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>初始值</Label>
              {editingMaintenanceItem.dataType === '数字量' ? (
                <Input type="number" step="any" value={editingMaintenanceItem.initialValue || ""} onChange={(e) => setEditingMaintenanceItem(prev => ({ ...prev, initialValue: e.target.value }))} placeholder="请输入数值" />
              ) : editingMaintenanceItem.dataType === '布尔量' ? (
                <div className="flex items-center gap-2 pt-2">
                  <Switch checked={editingMaintenanceItem.initialValue === 'true'} onCheckedChange={(v) => setEditingMaintenanceItem(prev => ({ ...prev, initialValue: v ? 'true' : 'false' }))} />
                  <span className="text-sm">{editingMaintenanceItem.initialValue === 'true' ? '开启' : '关闭'}</span>
                </div>
              ) : (
                <Input value={editingMaintenanceItem.initialValue || ""} onChange={(e) => setEditingMaintenanceItem(prev => ({ ...prev, initialValue: e.target.value }))} placeholder="请输入" />
              )}
            </div>

            {/* 数字量 - 多区间阈值策略 */}
            {editingMaintenanceItem.dataType === '数字量' && (
              <div className="space-y-2 border-t pt-4 mt-4">
                <div className="flex items-center justify-between">
                  <Label>运维策略配置（阈值区间）</Label>
                  <Button variant="outline" size="sm" onClick={addThresholdRange}><Plus className="h-4 w-4 mr-1" />增加区间</Button>
                </div>
                <p className="text-sm text-muted-foreground">设置多个阈值区间：当检测值 ≤ 阈值时，按对应频次推送</p>
                {(editingMaintenanceItem.strategies || []).map((s, index) => (
                  <div key={index} className="flex items-center gap-2 p-2 bg-muted/30 rounded">
                    <span className="text-sm w-16">阈值 ≤</span>
                    <Input type="number" step="any" className="w-28" value={s.threshold ?? 0} onChange={(e) => updateThresholdRange(index, 'threshold', parseFloat(e.target.value))} />
                    <span className="text-sm w-20">检查频次</span>
                    <Input type="number" className="w-24" value={s.frequencyDays ?? 0} onChange={(e) => updateThresholdRange(index, 'frequencyDays', parseInt(e.target.value))} />
                    <span className="text-sm">天</span>
                    {index > 0 && (
                      <Button variant="ghost" size="sm" className="text-red-600 ml-auto" onClick={() => removeThresholdRange(index)}>
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
                {(!editingMaintenanceItem.strategies || editingMaintenanceItem.strategies.length === 0) && (
                  <p className="text-sm text-muted-foreground text-center py-2">点击"增加区间"添加阈值策略</p>
                )}
              </div>
            )}

            {/* 布尔量策略 */}
            {editingMaintenanceItem.dataType === '布尔量' && (
              <div className="space-y-2 border-t pt-4 mt-4">
                <Label>布尔量策略配置</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label className="text-sm">开启(true)时频次</Label>
                    <Input type="number" className="mt-1" value={editingMaintenanceItem.strategies?.[0]?.trueFrequencyDays ?? 0} onChange={(e) => setEditingMaintenanceItem(prev => ({
                      ...prev, strategies: [{ ...prev.strategies?.[0], trueFrequencyDays: parseInt(e.target.value), strategyType: 'boolean' }]
                    }))} />
                  </div>
                  <div><Label className="text-sm">关闭(false)时频次</Label>
                    <Input type="number" className="mt-1" value={editingMaintenanceItem.strategies?.[0]?.falseFrequencyDays ?? 0} onChange={(e) => setEditingMaintenanceItem(prev => ({
                      ...prev, strategies: [{ ...prev.strategies?.[0], falseFrequencyDays: parseInt(e.target.value), strategyType: 'boolean' }]
                    }))} />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">频次为0表示不限制，需要手动触发</p>
              </div>
            )}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => { setMaintenanceDialogOpen(false); setEditingMaintenanceId(null); setEditingMaintenanceItem({}) }}>取消</Button><Button onClick={handleSaveMaintenanceItem}>保存</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 备件信息新增/编辑弹窗 */}
      <Dialog open={spareDialogOpen} onOpenChange={(open) => { setSpareDialogOpen(open); if (!open) { setEditingSpareId(null); setEditingSparePart({}) } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editingSpareId ? "编辑备件信息" : "新增备件信息"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2"><Label>备件名称</Label><Input value={editingSparePart.itemName || ""} onChange={(e) => setEditingSparePart(prev => ({ ...prev, itemName: e.target.value }))} /></div>
            <div className="space-y-2"><Label>型号</Label><Input value={editingSparePart.model || ""} onChange={(e) => setEditingSparePart(prev => ({ ...prev, model: e.target.value }))} /></div>
            <div className="space-y-2"><Label>指标</Label><Input value={editingSparePart.spec || ""} onChange={(e) => setEditingSparePart(prev => ({ ...prev, spec: e.target.value }))} /></div>
            <div className="space-y-2"><Label>品牌</Label><Input value={editingSparePart.brand || ""} onChange={(e) => setEditingSparePart(prev => ({ ...prev, brand: e.target.value }))} /></div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2"><Label>数量</Label><Input type="number" value={editingSparePart.quantity ?? 0} onChange={(e) => setEditingSparePart(prev => ({ ...prev, quantity: parseInt(e.target.value) }))} /></div>
              <div className="space-y-2"><Label>价格</Label><Input type="number" step="any" value={editingSparePart.price ?? 0} onChange={(e) => setEditingSparePart(prev => ({ ...prev, price: parseFloat(e.target.value) }))} /></div>
              <div className="space-y-2"><Label>周期(天)</Label><Input type="number" value={editingSparePart.cycleDays ?? 0} onChange={(e) => setEditingSparePart(prev => ({ ...prev, cycleDays: parseInt(e.target.value) }))} /></div>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => { setSpareDialogOpen(false); setEditingSpareId(null); setEditingSparePart({}) }}>取消</Button><Button onClick={handleSaveSparePart}>保存</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  )
}