"use client"

import { useState, useEffect, useCallback } from "react"
import { MainLayout } from "@/app/components/main-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Package, AlertTriangle } from "lucide-react"
import { usePermissionCheck } from "@/app/hooks/usePermission"

interface Part {
  id: number
  partName: string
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

export default function InventoryPage() {
  const { isChecking, hasPermission } = usePermissionCheck()
  const [parts, setParts] = useState<Part[]>([])
  const [selectedPartId, setSelectedPartId] = useState<number | null>(null)
  const [selectedPartName, setSelectedPartName] = useState<string>("")
  const [spareParts, setSpareParts] = useState<SparePart[]>([])
  const [selectedSpare, setSelectedSpare] = useState<SparePart | null>(null)
  const [consuming, setConsuming] = useState(false)

  const fetchParts = useCallback(async () => {
    try {
      const token = localStorage.getItem("token")
      const res = await fetch("/api/offline/parts", { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (data.success) setParts(data.data)
    } catch (error) { console.error("获取部件列表失败:", error) }
  }, [])

  const fetchSpareParts = useCallback(async (partId: number) => {
    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`/api/offline/spare-parts?partId=${partId}`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (data.success) setSpareParts(data.data)
    } catch (error) { console.error("获取备件列表失败:", error) }
  }, [])

  useEffect(() => { fetchParts() }, [fetchParts])

  useEffect(() => {
    if (selectedPartId) {
      fetchSpareParts(selectedPartId)
      const part = parts.find(p => p.id === selectedPartId)
      if (part) setSelectedPartName(part.partName)
    } else {
      setSpareParts([])
      setSelectedPartName("")
    }
    setSelectedSpare(null)
  }, [selectedPartId, fetchSpareParts, parts])

  const handleConsume = async () => {
    if (!selectedSpare || selectedSpare.quantity <= 0) return

    setConsuming(true)
    try {
      const token = localStorage.getItem("token")
      const meRes = await fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      const meData = await meRes.json()
      if (!meData.success) { alert("获取用户信息失败"); return }

      const res = await fetch("/api/offline/spare-records", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          partId: selectedPartId,
          spareId: selectedSpare.id,
          recordUserId: meData.data.id,
          recordUserName: meData.data.userName,
          recordDepartment: meData.data.department
        })
      })
      const data = await res.json()
      if (data.success) {
        alert("领用成功")
        if (selectedPartId) fetchSpareParts(selectedPartId)
        setSelectedSpare(null)
      } else {
        if (data.code === 'OUT_OF_STOCK') {
          alert("库存已经用完，请尽快补充备件")
        } else {
          alert(data.error || "领用失败")
        }
      }
    } catch (error) { console.error("领用失败:", error); alert("领用失败") }
    finally { setConsuming(false) }
  }

  if (isChecking) return <div className="h-screen flex items-center justify-center"><div>检查权限中...</div></div>
  if (!hasPermission) return <div className="h-screen flex items-center justify-center"><div>无权限访问</div></div>

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg"><Package className="h-6 w-6 text-primary" /></div>
          <div><h1 className="text-2xl font-bold">备件领用</h1><p className="text-sm text-muted-foreground">备品备件领用申请</p></div>
        </div>

        <Card>
          <CardHeader><CardTitle>选择备件</CardTitle></CardHeader>
          <CardContent className="space-y-6">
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
                <Label>备件名称</Label>
                <Select value={selectedSpare?.id?.toString() || ""} onValueChange={(v) => {
                  const spare = spareParts.find(s => s.id === Number(v))
                  setSelectedSpare(spare || null)
                }} disabled={!selectedPartId}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="选择备件" /></SelectTrigger>
                  <SelectContent>
                    {spareParts.map(sp => <SelectItem key={sp.id} value={sp.id.toString()}>{sp.itemName}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {selectedSpare && (
              <div className="grid grid-cols-4 gap-4 p-4 bg-muted/30 rounded-lg">
                <div><span className="text-sm text-muted-foreground">部件名称：</span><span className="font-medium">{selectedPartName}</span></div>
                <div><span className="text-sm text-muted-foreground">备件名称：</span><span className="font-medium">{selectedSpare.itemName}</span></div>
                <div><span className="text-sm text-muted-foreground">备件型号：</span><span className="font-medium">{selectedSpare.model}</span></div>
                <div><span className="text-sm text-muted-foreground">品牌：</span><span className="font-medium">{selectedSpare.brand}</span></div>
                <div><span className="text-sm text-muted-foreground">指标：</span><span className="font-medium">{selectedSpare.spec}</span></div>
                <div><span className="text-sm text-muted-foreground">当前库存：</span><span className={`font-medium ${selectedSpare.quantity <= 0 ? 'text-red-600' : 'text-green-600'}`}>{selectedSpare.quantity} 件</span></div>
                <div><span className="text-sm text-muted-foreground">价格：</span><span className="font-medium">{selectedSpare.price} 元</span></div>
                <div><span className="text-sm text-muted-foreground">更换周期：</span><span className="font-medium">{selectedSpare.cycleDays} 天</span></div>
              </div>
            )}

            {selectedSpare && (
              <div className="flex flex-col gap-2">
                {selectedSpare.quantity <= 0 ? (
                  <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                    <span className="text-red-600 font-medium">库存已经用完，请尽快补充备件</span>
                  </div>
                ) : (
                  <Button onClick={handleConsume} disabled={consuming} className="w-full">{consuming ? "领用中..." : "领用"}</Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}