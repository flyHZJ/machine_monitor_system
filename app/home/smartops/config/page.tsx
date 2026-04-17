"use client"

import { useState, useEffect, useCallback } from "react"
import { MainLayout } from "@/app/components/main-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue, SelectLabel } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Switch } from "@/components/ui/switch"
import { Plus, Trash2, Upload, Download, Pencil, X, Bug } from "lucide-react"
import { usePermissionCheck } from "@/app/hooks/usePermission"

// 数据单位选项（按类别分组）
const DATA_UNIT_OPTIONS = [
  {
    label: '无量纲',
    options: [
      { value: '无', label: '无' },
      { value: '1', label: '1（倍数）' },
      { value: '%', label: '%（百分比）' },
      { value: '‰', label: '‰（千分比）' },
      { value: 'ppm', label: 'ppm（百万分之一）' },
      { value: 'ppb', label: 'ppb（十亿分之一）' },
    ],
  },
  {
    label: '长度单位',
    options: [
      { value: 'm', label: '米（m）' },
      { value: 'cm', label: '厘米（cm）' },
      { value: 'mm', label: '毫米（mm）' },
      { value: 'um', label: '微米（μm）' },
      { value: 'nm', label: '纳米（nm）' },
      { value: 'km', label: '千米（km）' },
      { value: 'in', label: '英寸（in）' },
      { value: 'ft', label: '英尺（ft）' },
    ],
  },
  {
    label: '质量单位',
    options: [
      { value: 't', label: '吨（t）' },
      { value: 'Kg', label: '千克（kg）' },
      { value: 'g', label: '克（g）' },
      { value: 'mg', label: '毫克（mg）' },
      { value: 'ug', label: '微克（μg）' },
      { value: 'lb', label: '磅（lb）' },
    ],
  },
  {
    label: '时间单位',
    options: [
      { value: 'year', label: '年（year）' },
      { value: 'month', label: '月（month）' },
      { value: 'day', label: '日（day）' },
      { value: 'hour', label: '时（hour）' },
      { value: 'minute', label: '分（min）' },
      { value: 's', label: '秒（s）' },
      { value: 'ms', label: '毫秒（ms）' },
      { value: 'us', label: '微秒（μs）' },
      { value: 'ns', label: '纳秒（ns）' },
    ],
  },
  {
    label: '速度单位',
    options: [
      { value: 'rpm', label: '转/分钟（r/min）' },
      { value: 'rps', label: '转/秒（r/s）' },
      { value: 'Km/h', label: '公里/小时（km/h）' },
      { value: 'm/s', label: '米/秒（m/s）' },
      { value: 'mm/s', label: '毫米/秒（mm/s）' },
      { value: 'mm/min', label: '毫米/分钟（mm/min）' },
      { value: 'm/min', label: '米/分钟（m/min）' },
      { value: '°/s', label: '度/秒（°/s）' },
      { value: 'rad/s', label: '弧度/秒（rad/s）' },
    ],
  },
  {
    label: '加速度单位',
    options: [
      { value: 'm/s^2', label: '米/秒²（m/s²）' },
      { value: 'mm/s^2', label: '毫米/秒²（mm/s²）' },
      { value: '°/s^2', label: '度/秒²（°/s²）' },
      { value: 'rad/s^2', label: '弧度/秒²（rad/s²）' },
      { value: 'g', label: '重力加速度（g）' },
    ],
  },
  {
    label: '力单位',
    options: [
      { value: 'KN', label: '千牛（kN）' },
      { value: 'N', label: '牛（N）' },
      { value: 'mN', label: '毫牛（mN）' },
      { value: 'uN', label: '微牛（μN）' },
      { value: 'kgf', label: '千克力（kgf）' },
      { value: 'lbf', label: '磅力（lbf）' },
    ],
  },
  {
    label: '力矩单位',
    options: [
      { value: 'N*m', label: '牛米（N·m）' },
      { value: 'mN*m', label: '毫牛米（mN·m）' },
      { value: 'kN*m', label: '千牛米（kN·m）' },
      { value: 'kgf*m', label: '千克力米（kgf·m）' },
    ],
  },
  {
    label: '压力单位',
    options: [
      { value: 'Mpa', label: '兆帕（MPa）' },
      { value: 'Kpa', label: '千帕（kPa）' },
      { value: 'pa', label: '帕（Pa）' },
      { value: 'bar', label: '巴（bar）' },
      { value: 'mbar', label: '毫巴（mbar）' },
      { value: 'psi', label: '磅/平方英寸（psi）' },
      { value: 'atm', label: '标准大气压（atm）' },
      { value: 'mmHg', label: '毫米汞柱（mmHg）' },
    ],
  },
  {
    label: '流量单位',
    options: [
      { value: 'm³/h', label: '立方米/小时（m³/h）' },
      { value: 'm³/min', label: '立方米/分钟（m³/min）' },
      { value: 'L/min', label: '升/分钟（L/min）' },
      { value: 'L/s', label: '升/秒（L/s）' },
      { value: 'mL/min', label: '毫升/分钟（mL/min）' },
      { value: 'gal/min', label: '加仑/分钟（gal/min）' },
    ],
  },
  {
    label: '温度单位',
    options: [
      { value: '℃', label: '摄氏度（℃）' },
      { value: '℉', label: '华氏度（℉）' },
      { value: 'K', label: '开尔文（K）' },
    ],
  },
  {
    label: '频率单位',
    options: [
      { value: 'MHz', label: '兆赫兹（MHz）' },
      { value: 'KHz', label: '千赫兹（kHz）' },
      { value: 'Hz', label: '赫兹（Hz）' },
      { value: 'GHz', label: '吉赫兹（GHz）' },
    ],
  },
  {
    label: '角度单位',
    options: [
      { value: 'deg', label: '度（deg）' },
      { value: 'rad', label: '弧度（rad）' },
      { value: '"', label: '秒（″）' },
      { value: "'", label: '分（′）' },
      { value: 'r', label: '转（r）' },
    ],
  },
  {
    label: '容量单位',
    options: [
      { value: 'L', label: '升（L）' },
      { value: 'mL', label: '毫升（mL）' },
      { value: 'm³', label: '立方米（m³）' },
      { value: 'cm³', label: '立方厘米（cm³）' },
      { value: 'gal', label: '加仑（gal）' },
    ],
  },
  {
    label: '功率单位',
    options: [
      { value: 'KW', label: '千瓦（kW）' },
      { value: 'W', label: '瓦特（W）' },
      { value: 'mW', label: '毫瓦（mW）' },
      { value: 'MW', label: '兆瓦（MW）' },
      { value: 'PS', label: '马力（PS）' },
    ],
  },
  {
    label: '电压单位',
    options: [
      { value: 'KV', label: '千伏（kV）' },
      { value: 'V', label: '伏特（V）' },
      { value: 'mV', label: '毫伏（mV）' },
      { value: 'uV', label: '微伏（μV）' },
    ],
  },
  {
    label: '电流单位',
    options: [
      { value: 'KA', label: '千安（kA）' },
      { value: 'A', label: '安培（A）' },
      { value: 'mA', label: '毫安（mA）' },
      { value: 'uA', label: '微安（μA）' },
    ],
  },
  {
    label: '电阻单位',
    options: [
      { value: 'MΩ', label: '兆欧（MΩ）' },
      { value: 'kΩ', label: '千欧（kΩ）' },
      { value: 'Ω', label: '欧姆（Ω）' },
      { value: 'mΩ', label: '毫欧（mΩ）' },
    ],
  },
  {
    label: '电容单位',
    options: [
      { value: 'F', label: '法拉（F）' },
      { value: 'mF', label: '毫法（mF）' },
      { value: 'uF', label: '微法（μF）' },
      { value: 'nF', label: '纳法（nF）' },
      { value: 'pF', label: '皮法（pF）' },
    ],
  },
  {
    label: '电感单位',
    options: [
      { value: 'H', label: '亨利（H）' },
      { value: 'mH', label: '毫亨（mH）' },
      { value: 'uH', label: '微亨（μH）' },
    ],
  },
  {
    label: '能量单位',
    options: [
      { value: 'KJ', label: '千焦耳（kJ）' },
      { value: 'J', label: '焦耳（J）' },
      { value: 'mJ', label: '毫焦耳（mJ）' },
      { value: 'Wh', label: '瓦时（Wh）' },
      { value: 'KWh', label: '千瓦时（kWh）' },
      { value: 'cal', label: '卡（cal）' },
      { value: 'kcal', label: '千卡（kcal）' },
    ],
  },
  {
    label: '刚度单位',
    options: [
      { value: 'N/um', label: '牛每微米（N/μm）' },
      { value: 'N/mm', label: '牛每毫米（N/mm）' },
      { value: 'KN/mm', label: '千牛每毫米（kN/mm）' },
    ],
  },
  {
    label: '粘度单位',
    options: [
      { value: 'Pa*s', label: '帕秒（Pa·s）' },
      { value: 'mPa*s', label: '毫帕秒（mPa·s）' },
      { value: 'cP', label: '厘泊（cP）' },
    ],
  },
  {
    label: '密度单位',
    options: [
      { value: 'g/cm³', label: '克/立方厘米（g/cm³）' },
      { value: 'g/mL', label: '克/毫升（g/mL）' },
      { value: 'Kg/m³', label: '千克/立方米（kg/m³）' },
    ],
  },
  {
    label: '浓度单位',
    options: [
      { value: 'mol/L', label: '摩尔/升（mol/L）' },
      { value: 'mmol/L', label: '毫摩尔/升（mmol/L）' },
      { value: 'g/L', label: '克/升（g/L）' },
      { value: 'mg/L', label: '毫克/升（mg/L）' },
    ],
  },
  {
    label: '噪声单位',
    options: [
      { value: 'dB', label: '分贝（dB）' },
      { value: 'dBA', label: 'A计权分贝（dBA）' },
      { value: 'dBV', label: '分贝伏特（dBV）' },
      { value: 'dBm', label: '分贝毫瓦（dBm）' },
    ],
  },
  {
    label: '光照单位',
    options: [
      { value: 'lx', label: '勒克斯（lx）' },
      { value: 'lm', label: '流明（lm）' },
      { value: 'cd', label: '坎德拉（cd）' },
    ],
  },
  {
    label: '数据单位',
    options: [
      { value: 'TB', label: 'TB' },
      { value: 'GB', label: 'GB' },
      { value: 'MB', label: 'MB' },
      { value: 'KB', label: 'KB' },
      { value: 'B', label: '字节（Byte）' },
      { value: 'b', label: '位（bit）' },
    ],
  },
  {
    label: '货币单位',
    options: [
      { value: '￥', label: '人民币（元）' },
      { value: '$', label: '美元（$）' },
      { value: '€', label: '欧元（€）' },
      { value: '£', label: '英镑（£）' },
    ],
  },
  {
    label: '其他',
    options: [
      { value: 'count', label: '计数（count）' },
      { value: 'pcs', label: '件数（pcs）' },
    ],
  },
]

interface Part {
  id: number
  partName: string
}

interface ConfigItem {
  id: number
  partId: number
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
  defaultFrequencyDays?: number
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
  const [isRoot, setIsRoot] = useState(false)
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

  // 编辑状态
  const [editingBasicId, setEditingBasicId] = useState<number | null>(null)
  const [editingMaintenanceId, setEditingMaintenanceId] = useState<number | null>(null)
  const [editingSpareId, setEditingSpareId] = useState<number | null>(null)

  // 新增/编辑数据
  const [editingBasicItem, setEditingBasicItem] = useState<Partial<ConfigItem>>({})
  const [editingMaintenanceItem, setEditingMaintenanceItem] = useState<Partial<ConfigItem & { strategies: Strategy[], defaultFrequencyDays?: number }>>({})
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

  useEffect(() => {
    if (selectedPartId) fetchPartDetails(selectedPartId)
    else {
      setBasicItems([])
      setMaintenanceItems([])
      setSpareParts([])
    }
  }, [selectedPartId, fetchPartDetails])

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

  // 打开新增/编辑弹窗
  const openBasicAdd = () => { setEditingBasicId(null); setEditingBasicItem({}); setBasicDialogOpen(true) }
  const openBasicEdit = (item: ConfigItem) => { setEditingBasicId(item.id); setEditingBasicItem({ ...item, dataUnit: item.dataUnit || '无' }); setBasicDialogOpen(true) }
  const openMaintenanceAdd = () => { setEditingMaintenanceId(null); setEditingMaintenanceItem({ strategies: [{ strategyType: 'threshold', threshold: 0, frequencyDays: 0 }], defaultFrequencyDays: 0 }); setMaintenanceDialogOpen(true) }
  const openMaintenanceEdit = (item: ConfigItem & { strategies: Strategy[] }) => {
    setEditingMaintenanceId(item.id)
    const defaultFreq = item.strategies?.[item.strategies.length - 1]?.defaultFrequencyDays ?? 0
    setEditingMaintenanceItem({ ...item, dataUnit: item.dataUnit || '无', defaultFrequencyDays: defaultFreq })
    setMaintenanceDialogOpen(true)
  }
  const openSpareAdd = () => { setEditingSpareId(null); setEditingSparePart({}); setSpareDialogOpen(true) }
  const openSpareEdit = (sp: SparePart) => { setEditingSpareId(sp.id); setEditingSparePart({ ...sp }); setSpareDialogOpen(true) }

  // 基本信息 - 保存
  const handleSaveBasicItem = async () => {
    if (!selectedPartId || !editingBasicItem.itemName) return
    if (!editingBasicItem.initialValue && editingBasicItem.initialValue !== '0' && editingBasicItem.initialValue !== 'true' && editingBasicItem.initialValue !== 'false') {
      alert("请填写初始值"); return
    }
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

  // 添加阈值区间
  // 增加阈值区间（新阈值必须大于上一个）
  const addThresholdRange = () => {
    setEditingMaintenanceItem(prev => {
      const current = prev.strategies || []
      const lastThreshold = current.length > 0 ? (current[current.length - 1].threshold ?? 0) : 0
      const newThreshold = lastThreshold + 1
      return {
        ...prev,
        strategies: [...current, { strategyType: 'threshold', threshold: newThreshold, frequencyDays: 0 }]
      }
    })
  }

  // 删除最后一个阈值区间（至少保留一个）
  const removeLastThresholdRange = () => {
    setEditingMaintenanceItem(prev => {
      const current = prev.strategies || []
      if (current.length <= 1) return prev
      return {
        ...prev,
        strategies: current.slice(0, -1)
      }
    })
  }

  // 更新阈值区间
  const updateThresholdRange = (index: number, field: 'threshold' | 'frequencyDays', valueStr: string) => {
    const parsed = field === 'threshold' ? parseFloat(valueStr) : parseInt(valueStr)
    // 如果输入为空或NaN，不更新
    if (valueStr !== '' && isNaN(parsed)) return
    setEditingMaintenanceItem(prev => ({
      ...prev,
      strategies: prev.strategies?.map((s, i) => i === index ? { ...s, [field]: isNaN(parsed) ? s[field] : parsed } : s) || []
    }))
  }

  // 失焦时验证阈值（如果输入的值无效，则恢复到上一个有效值）
  const validateThresholdOnBlur = (index: number, valueStr: string) => {
    const value = parseFloat(valueStr)
    if (isNaN(value)) return
    const strategies = editingMaintenanceItem.strategies || []
    const prevThreshold = index > 0 ? strategies[index - 1]?.threshold : undefined
    if (prevThreshold !== undefined && value <= prevThreshold) {
      // 无效值，恢复到比上一个阈值大1
      const newThreshold = prevThreshold + 1
      setEditingMaintenanceItem(prev => ({
        ...prev,
        strategies: prev.strategies?.map((s, i) => i === index ? { ...s, threshold: newThreshold } : s) || []
      }))
      alert(`阈值必须大于上一个阈值(${prevThreshold})，已自动调整为${newThreshold}`)
    }
  }

  // 运维信息 - 保存
  const handleSaveMaintenanceItem = async () => {
    if (!selectedPartId || !editingMaintenanceItem.itemName) return
    if (!editingMaintenanceItem.initialValue && editingMaintenanceItem.initialValue !== '0' && editingMaintenanceItem.initialValue !== 'true' && editingMaintenanceItem.initialValue !== 'false') {
      alert("请填写初始值"); return
    }
    if (editingMaintenanceItem.dataType === '数字量') {
      const strategies = editingMaintenanceItem.strategies || []
      if (strategies.length === 0) { alert("数字量必须至少配置一个阈值区间"); return }
      for (const s of strategies) {
        if ((s.frequencyDays ?? 0) < 0 || !Number.isInteger(s.frequencyDays ?? 0)) {
          alert("下次间隔必须为非负整数"); return
        }
      }
      const defaultDays = editingMaintenanceItem.defaultFrequencyDays ?? 0
      if (defaultDays < 0 || !Number.isInteger(defaultDays)) {
        alert("其余间隔必须为非负整数"); return
      }
    }
    try {
      const token = localStorage.getItem("token")
      const isEdit = editingMaintenanceId !== null
      const url = isEdit ? `/api/offline/config-items/${editingMaintenanceId}` : "/api/offline/config-items"
      const method = isEdit ? "PUT" : "POST"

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
        if (isEdit) {
          const strategiesRes = await fetch(`/api/offline/strategies?configItemId=${editingMaintenanceId}`, { headers: { Authorization: `Bearer ${token}` } })
          const strategiesData = await strategiesRes.json()
          if (strategiesData.success) {
            for (const s of strategiesData.data) {
              await fetch(`/api/offline/strategies/${s.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } })
            }
          }
        }

        let strategies = editingMaintenanceItem.strategies || []
        if (strategies.length > 0) {
          const configItemId = isEdit ? editingMaintenanceId : data.data.id
          // 将"其余"间隔附加到最后一个策略上
          const defaultDays = editingMaintenanceItem.defaultFrequencyDays ?? 0
          strategies = strategies.map((s, i) =>
            i === strategies.length - 1 ? { ...s, defaultFrequencyDays: defaultDays } : s
          )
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

  // 测试用：将最后记录时间提前1天（供ROOT调试推送逻辑）
  const handleResetRecordTime = async (itemId: number, partId: number) => {
    if (!confirm("确定要将该项目的最后记录时间提前1天吗？")) return
    try {
      const token = localStorage.getItem("token")
      // 获取该项目最新的记录
      const recordsRes = await fetch(`/api/offline/records?itemId=${itemId}&partId=${partId}&pageSize=1`, { headers: { Authorization: `Bearer ${token}` } })
      const recordsData = await recordsRes.json()
      if (recordsData.success && recordsData.data.list.length > 0) {
        const record = recordsData.data.list[0]
        // 从当前记录时间再往前推1天（注意：YYYY-MM-DD HH:mm:ss 格式被 new Date() 解析为 UTC，需手动解析为本地时间）
        const parts = record.recordTime.match(/(\d+)-(\d+)-(\d+) (\d+):(\d+):(\d+)/)
        if (!parts) { alert("日期格式解析失败"); return }
        const currentTime = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]), Number(parts[4]), Number(parts[5]), Number(parts[6]))
        currentTime.setDate(currentTime.getDate() - 1)
        const newTimeStr = `${currentTime.getFullYear()}-${String(currentTime.getMonth()+1).padStart(2,'0')}-${String(currentTime.getDate()).padStart(2,'0')} ${String(currentTime.getHours()).padStart(2,'0')}:${String(currentTime.getMinutes()).padStart(2,'0')}:${String(currentTime.getSeconds()).padStart(2,'0')}`
        await fetch(`/api/offline/records/${record.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ recordTime: newTimeStr })
        })
        alert(`已将该项目的最后记录时间提前1天\n新的记录时间：${newTimeStr}`)
      } else {
        alert("暂无记录，无法重置")
      }
    } catch (error) { console.error("重置记录时间失败:", error) }
  }

  // 备件信息 - 保存
  const handleSaveSparePart = async () => {
    if (!selectedPartId || !editingSparePart.itemName) return
    if (!editingSparePart.model) { alert("请填写型号"); return }
    if (!editingSparePart.brand) { alert("请填写品牌"); return }
    if ((editingSparePart.quantity ?? 0) < 0 || (editingSparePart.price ?? 0) < 0 || (editingSparePart.cycleDays ?? 0) < 0) {
      alert("数量、价格、周期不能为负数"); return
    }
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

  // 导入导出 - 通用：导入单个部件
  const importOnePart = async (config: any, token: string) => {
    if (!config.partName) return false
    // 查找部件
    const partsRes = await fetch("/api/offline/parts", { headers: { Authorization: `Bearer ${token}` } })
    const partsData = await partsRes.json()
    const existingPart = (partsData.data || []).find((p: any) => p.partName === config.partName)
    let targetPartId: number

    if (existingPart) {
      // 重名部件：先删除旧部件（cascade 删除关联的 items/strategies/spares/records）
      await fetch(`/api/offline/parts/${existingPart.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
    }
    // 创建新部件
    const createRes = await fetch("/api/offline/parts", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ partName: config.partName })
    })
    const createData = await createRes.json()
    if (!createData.success) { alert(`创建部件「${config.partName}」失败：${createData.error}`); return false }
    targetPartId = createData.data.id
    // 导入基本信息
    for (const item of (config.basicItems || [])) {
      await fetch("/api/offline/config-items", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ partId: targetPartId, itemName: item.itemName, dataType: item.dataType, dataUnit: item.dataUnit || null, initialValue: item.initialValue || null, remark: item.remark || null, category: "basic" })
      })
    }
    // 导入运维信息（含策略）
    for (const item of (config.maintenanceItems || [])) {
      const res = await fetch("/api/offline/config-items", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ partId: targetPartId, itemName: item.itemName, dataType: item.dataType, dataUnit: item.dataUnit || null, initialValue: item.initialValue || null, remark: item.remark || null, category: "maintenance", operationRole: item.operationRole || null })
      })
      const data = await res.json()
      if (data.success && data.data.id && item.strategies?.length) {
        for (const s of item.strategies) {
          await fetch("/api/offline/strategies", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ configItemId: data.data.id, strategyType: s.strategyType, threshold: s.threshold ?? null, frequencyDays: s.frequencyDays ?? null, defaultFrequencyDays: s.defaultFrequencyDays ?? null, trueFrequencyDays: s.trueFrequencyDays ?? null, falseFrequencyDays: s.falseFrequencyDays ?? null })
          })
        }
      }
    }
    // 导入备件信息
    for (const sp of (config.spareParts || [])) {
      await fetch("/api/offline/spare-parts", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ partId: targetPartId, itemName: sp.itemName, model: sp.model || null, spec: sp.spec || null, brand: sp.brand || null, quantity: sp.quantity ?? 0, price: sp.price ?? 0, cycleDays: sp.cycleDays ?? 0 })
      })
    }
    return true
  }

  // 顶部 - 全局导出（所有部件）
  const handleGlobalExport = async () => {
    const token = localStorage.getItem("token")
    if (!token) { alert("未登录"); return }
    const allPartsData = await Promise.all(parts.map(async (p) => {
      const res = await fetch(`/api/offline/parts/${p.id}`, { headers: { Authorization: `Bearer ${token}` } })
      const d = await res.json()
      return d.data
    }))
    const config = { parts: allPartsData }
    const json = JSON.stringify(config, null, 2)
    const blob = new Blob([json], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `all-parts-config.json`
    a.click()
  }

  // 顶部 - 全局导入（支持单个部件或所有部件）
  const handleGlobalImport = () => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".json"
    input.onchange = async (e: any) => {
      const file = e.target.files[0]
      if (!file) return
      const text = await file.text()
      try {
        const config = JSON.parse(text)
        const token = localStorage.getItem("token")
        if (!token) { alert("未登录"); return }

        // 记录当前选中部件名称，导入后刷新该部件
        const prevSelectedName = selectedPartName

        if (config.parts && Array.isArray(config.parts)) {
          // 全量格式：循环导入每个部件
          for (const partConfig of config.parts) {
            await importOnePart(partConfig, token)
          }
        } else if (config.partName) {
          // 单部件格式
          await importOnePart(config, token)
        } else {
          alert("无效的配置文件：既不是单部件格式也不是全量格式")
          return
        }
        await fetchParts()
        // 重新选中同名部件并刷新详情
        const partsRes = await fetch("/api/offline/parts", { headers: { Authorization: `Bearer ${token}` } })
        const partsData = await partsRes.json()
        const sameNamePart = (partsData.data || []).find((p: any) => p.partName === prevSelectedName)
        if (sameNamePart) {
          setSelectedPartId(sameNamePart.id)
          await new Promise(resolve => setTimeout(resolve, 100))
          fetchPartDetails(sameNamePart.id)
        }
        alert("导入成功")
      } catch { alert("无效的JSON文件") }
    }
    input.click()
  }

  // 部件级别 - 导出当前选中部件
  const handlePartExport = () => {
    if (!selectedPartId) return
    const config = { partName: selectedPartName, basicItems, maintenanceItems, spareParts }
    const json = JSON.stringify(config, null, 2)
    const blob = new Blob([json], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${selectedPartName}-config.json`
    a.click()
  }

  // 查找单位显示名称
  const findUnitLabel = (dataType: string, value: string): string => {
    if (!value) return '空'
    for (const group of DATA_UNIT_OPTIONS) {
      const opt = group.options.find(o => o.value === value)
      if (opt) return opt.label
    }
    return value
  }

  if (isChecking) return <div className="h-screen flex items-center justify-center"><div>检查权限中...</div></div>
  if (!hasPermission) return <div className="h-screen flex items-center justify-center"><div>无权限访问</div></div>

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">运维配置</h1>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleGlobalImport}><Download className="h-4 w-4 mr-2" />导入配置</Button>
            <Button variant="outline" size="sm" onClick={handleGlobalExport} disabled={parts.length === 0}><Upload className="h-4 w-4 mr-2" />导出全部</Button>
          </div>
        </div>

        {/* 部件选择与操作区 */}
        <div className="flex items-center gap-4">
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
          {selectedPartId && (
            <>
              <Button variant="outline" size="sm" onClick={handlePartExport}><Upload className="h-4 w-4 mr-1" />导出本部件</Button>
              <Button variant="destructive" size="sm" onClick={handleDeletePart}><Trash2 className="h-4 w-4 mr-1" />移除</Button>
            </>
          )}
        </div>

        {!selectedPartId ? (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground flex flex-col items-center gap-4">
              <div>请选择或创建一个部件</div>
              <Button variant="outline" onClick={handleGlobalImport}><Download className="h-4 w-4 mr-2" />导入配置</Button>
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue="basic">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">基本信息</TabsTrigger>
              <TabsTrigger value="maintenance">运维信息</TabsTrigger>
              <TabsTrigger value="spare">备件信息</TabsTrigger>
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
                      <TableRow><TableHead>项目名称</TableHead><TableHead>数据类型</TableHead><TableHead>数据单位</TableHead><TableHead>初始值</TableHead><TableHead>备注</TableHead><TableHead className="w-32 text-center">操作</TableHead></TableRow>
                    </TableHeader>
                    <TableBody>
                      {basicItems.map(item => (
                        <TableRow key={item.id}>
                          <TableCell>{item.itemName}</TableCell>
                          <TableCell>{item.dataType}</TableCell>
                          <TableCell>{findUnitLabel(item.dataType, item.dataUnit)}</TableCell>
                          <TableCell>{item.initialValue}</TableCell>
                          <TableCell>{item.remark}</TableCell>
                          <TableCell className="text-center">
                            <div className="inline-flex justify-center gap-1">
                              <Button variant="ghost" size="sm" onClick={() => openBasicEdit(item)}><Pencil className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleDeleteBasicItem(item.id)}><Trash2 className="h-4 w-4" /></Button>
                            </div>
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
                      <TableRow><TableHead>项目名称</TableHead><TableHead>数据类型</TableHead><TableHead>数据单位</TableHead><TableHead>操作角色</TableHead><TableHead>初始值</TableHead><TableHead className="w-32 text-center">操作</TableHead></TableRow>
                    </TableHeader>
                    <TableBody>
                      {maintenanceItems.map(item => (
                        <TableRow key={item.id}>
                          <TableCell>{item.itemName}</TableCell>
                          <TableCell>{item.dataType}</TableCell>
                          <TableCell>{findUnitLabel(item.dataType, item.dataUnit)}</TableCell>
                          <TableCell>{item.operationRole}</TableCell>
                          <TableCell>{item.initialValue}</TableCell>
                          <TableCell className="text-center">
                            <div className="inline-flex justify-center gap-1">
                              <Button variant="ghost" size="sm" onClick={() => openMaintenanceEdit(item)}><Pencil className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleDeleteMaintenanceItem(item.id)}><Trash2 className="h-4 w-4" /></Button>
                              {isRoot && (
                                <Button variant="ghost" size="sm" title="测试：提前1天" onClick={() => handleResetRecordTime(item.id, item.partId)}><Bug className="h-4 w-4" /></Button>
                              )}
                            </div>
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
                      <TableRow><TableHead>备件名称</TableHead><TableHead>型号</TableHead><TableHead>指标</TableHead><TableHead>品牌</TableHead><TableHead>数量</TableHead><TableHead>价格</TableHead><TableHead>周期(天)</TableHead><TableHead className="w-32 text-center">操作</TableHead></TableRow>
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
                          <TableCell className="text-center">
                            <div className="inline-flex justify-center gap-1">
                              <Button variant="ghost" size="sm" onClick={() => openSpareEdit(sp)}><Pencil className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleDeleteSparePart(sp.id)}><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {spareParts.length === 0 && <TableRow><TableCell colSpan={8} className="text-center py-8">暂无数据</TableCell></TableRow>}
                    </TableBody>
                  </Table>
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
            <div className="space-y-2"><Label>项目名称（必填）</Label><Input value={editingBasicItem.itemName || ""} onChange={(e) => setEditingBasicItem(prev => ({ ...prev, itemName: e.target.value }))} /></div>
            <div className="space-y-2"><Label>数据类型（必填）</Label>
              <Select value={editingBasicItem.dataType || ""} onValueChange={(v) => setEditingBasicItem(prev => ({ ...prev, dataType: v, dataUnit: '', initialValue: v === '布尔量' ? 'false' : '' }))}>
                <SelectTrigger><SelectValue placeholder="选择数据类型" /></SelectTrigger>
                <SelectContent><SelectItem value="数字量">数字量</SelectItem><SelectItem value="字符串">字符串</SelectItem><SelectItem value="布尔量">布尔量</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>数据单位</Label>
              {editingBasicItem.dataType === '数字量' ? (
                <Select value={editingBasicItem.dataUnit || ""} onValueChange={(v) => setEditingBasicItem(prev => ({ ...prev, dataUnit: v }))}>
                  <SelectTrigger><SelectValue placeholder="选择数据单位" /></SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {DATA_UNIT_OPTIONS.map(group => (
                      <SelectGroup key={group.label}>
                        <SelectLabel>{group.label}</SelectLabel>
                        {group.options.map(opt => (
                          <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input value="无单位（布尔量和字符串不支持单位）" disabled className="bg-muted" />
              )}
            </div>
            <div className="space-y-2"><Label>初始值（必填）</Label>
              {editingBasicItem.dataType === '数字量' ? (
                <Input type="number" step="any" required value={editingBasicItem.initialValue ?? ""} onChange={(e) => setEditingBasicItem(prev => ({ ...prev, initialValue: e.target.value }))} placeholder="请输入数值" />
              ) : editingBasicItem.dataType === '布尔量' ? (
                <div className="flex items-center gap-2 pt-2">
                  <Switch checked={editingBasicItem.initialValue === 'true'} onCheckedChange={(v) => setEditingBasicItem(prev => ({ ...prev, initialValue: v ? 'true' : 'false' }))} />
                  <span className="text-sm">{editingBasicItem.initialValue === 'true' ? '开启' : '关闭'}</span>
                </div>
              ) : (
                <Input required value={editingBasicItem.initialValue || ""} onChange={(e) => setEditingBasicItem(prev => ({ ...prev, initialValue: e.target.value }))} placeholder="请输入文本" />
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
            <div className="space-y-2"><Label>项目名称（必填）</Label><Input value={editingMaintenanceItem.itemName || ""} onChange={(e) => setEditingMaintenanceItem(prev => ({ ...prev, itemName: e.target.value }))} /></div>
            <div className="space-y-2"><Label>数据类型（必填）</Label>
              {editingMaintenanceId ? (
                <Input value={editingMaintenanceItem.dataType || ""} disabled className="bg-muted" />
              ) : (
                <Select value={editingMaintenanceItem.dataType || ""} onValueChange={(v) => setEditingMaintenanceItem(prev => ({ ...prev, dataType: v, dataUnit: '', initialValue: v === '布尔量' ? 'false' : '', strategies: v === '数字量' ? [{ strategyType: 'threshold', threshold: 0, frequencyDays: 0 }] : [{ strategyType: 'boolean', trueFrequencyDays: 0, falseFrequencyDays: 0 }], defaultFrequencyDays: 0 }))}>
                  <SelectTrigger><SelectValue placeholder="选择数据类型" /></SelectTrigger>
                  <SelectContent><SelectItem value="数字量">数字量</SelectItem><SelectItem value="布尔量">布尔量</SelectItem></SelectContent>
                </Select>
              )}
            </div>
            <div className="space-y-2">
              <Label>数据单位</Label>
              {editingMaintenanceItem.dataType === '数字量' ? (
                <Select value={editingMaintenanceItem.dataUnit || ""} onValueChange={(v) => setEditingMaintenanceItem(prev => ({ ...prev, dataUnit: v }))}>
                  <SelectTrigger><SelectValue placeholder="选择数据单位" /></SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {DATA_UNIT_OPTIONS.map(group => (
                      <SelectGroup key={group.label}>
                        <SelectLabel>{group.label}</SelectLabel>
                        {group.options.map(opt => (
                          <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input value="无单位（布尔量不支持单位）" disabled className="bg-muted" />
              )}
            </div>
            <div className="space-y-2"><Label>操作角色（必填）</Label>
              <Select value={editingMaintenanceItem.operationRole || ""} onValueChange={(v) => setEditingMaintenanceItem(prev => ({ ...prev, operationRole: v }))}>
                <SelectTrigger><SelectValue placeholder="选择操作角色" /></SelectTrigger>
                <SelectContent><SelectItem value="操作者">操作者</SelectItem><SelectItem value="维护者">维护者</SelectItem><SelectItem value="检测者">检测者</SelectItem><SelectItem value="管理者">管理者</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>初始值（必填）</Label>
              {editingMaintenanceItem.dataType === '数字量' ? (
                <Input type="number" step="any" required value={editingMaintenanceItem.initialValue ?? ""} onChange={(e) => setEditingMaintenanceItem(prev => ({ ...prev, initialValue: e.target.value }))} placeholder="请输入数值" />
              ) : editingMaintenanceItem.dataType === '布尔量' ? (
                <div className="flex items-center gap-2 pt-2">
                  <Switch checked={editingMaintenanceItem.initialValue === 'true'} onCheckedChange={(v) => setEditingMaintenanceItem(prev => ({ ...prev, initialValue: v ? 'true' : 'false' }))} />
                  <span className="text-sm">{editingMaintenanceItem.initialValue === 'true' ? '开启' : '关闭'}</span>
                </div>
              ) : (
                <Input required value={editingMaintenanceItem.initialValue || ""} onChange={(e) => setEditingMaintenanceItem(prev => ({ ...prev, initialValue: e.target.value }))} placeholder="请输入" />
              )}
            </div>

            {/* 数字量 - 多区间阈值策略 */}
            {editingMaintenanceItem.dataType === '数字量' && (
              <div className="space-y-2 border-t pt-4 mt-4">
                <div className="flex items-center justify-between">
                  <Label>运维策略配置（阈值区间）（必填）</Label>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={addThresholdRange}><Plus className="h-4 w-4 mr-1" />增加区间</Button>
                    <Button variant="outline" size="sm" onClick={removeLastThresholdRange} disabled={(editingMaintenanceItem.strategies || []).length <= 1}><Trash2 className="h-4 w-4 mr-1" />删除区间</Button>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">设置多个阈值区间：当检测值 ≤ 阈值时，按对应间隔推送（阈值从小到大排序，仅最后一行可编辑）</p>
                {(editingMaintenanceItem.strategies || []).map((s, index) => {
                  const strategies = editingMaintenanceItem.strategies || []
                  const isLastRow = index === strategies.length - 1
                  return (
                    <div key={index} className="flex items-center gap-2 p-2 bg-muted/30 rounded">
                      <span className="text-sm w-16">阈值 ≤</span>
                      <Input
                        type="number"
                        step="any"
                        className="w-28"
                        value={s.threshold ?? ''}
                        disabled={!isLastRow}
                        onChange={(e) => isLastRow && updateThresholdRange(index, 'threshold', e.target.value)}
                        onBlur={(e) => isLastRow && validateThresholdOnBlur(index, e.target.value)}
                      />
                      <span className="text-sm w-24">下次间隔</span>
                      <Input
                        type="number"
                        min={0}
                        className="w-24"
                        value={s.frequencyDays ?? 0}
                        onChange={(e) => updateThresholdRange(index, 'frequencyDays', e.target.value)}
                      />
                      <span className="text-sm">天</span>
                    </div>
                  )
                })}
                <div className="flex items-center justify-between p-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm w-16">其余</span>
                    <Input
                      type="number"
                      min={0}
                      className="w-24"
                      value={editingMaintenanceItem.defaultFrequencyDays ?? 0}
                      onChange={(e) => setEditingMaintenanceItem(prev => ({ ...prev, defaultFrequencyDays: parseInt(e.target.value) || 0 }))}
                    />
                    <span className="text-sm">天</span>
                  </div>
                  <p className="text-xs text-muted-foreground">间隔为0表示不限制，立马继续推送</p>
                </div>
              </div>
            )}

            {/* 布尔量策略 - 固定两个状态 */}
            {editingMaintenanceItem.dataType === '布尔量' && (
              <div className="space-y-2 border-t pt-4 mt-4">
                <Label>布尔量策略配置（按天）</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm">开启(true)时检查周期</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Input type="number" value={editingMaintenanceItem.strategies?.[0]?.trueFrequencyDays ?? 0} onChange={(e) => setEditingMaintenanceItem(prev => ({
                        ...prev, strategies: [{ ...prev.strategies?.[0], trueFrequencyDays: parseInt(e.target.value), strategyType: 'boolean' }]
                      }))} />
                      <span className="text-sm">天</span>
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm">关闭(false)时检查周期</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Input type="number" value={editingMaintenanceItem.strategies?.[0]?.falseFrequencyDays ?? 0} onChange={(e) => setEditingMaintenanceItem(prev => ({
                        ...prev, strategies: [{ ...prev.strategies?.[0], falseFrequencyDays: parseInt(e.target.value), strategyType: 'boolean' }]
                      }))} />
                      <span className="text-sm">天</span>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">检查周期为0表示不限制，立马继续推送</p>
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
            <div className="space-y-2"><Label>备件名称（必填）</Label><Input value={editingSparePart.itemName || ""} onChange={(e) => setEditingSparePart(prev => ({ ...prev, itemName: e.target.value }))} /></div>
            <div className="space-y-2"><Label>型号（必填）</Label><Input value={editingSparePart.model || ""} onChange={(e) => setEditingSparePart(prev => ({ ...prev, model: e.target.value }))} /></div>
            <div className="space-y-2"><Label>指标</Label><Input value={editingSparePart.spec || ""} onChange={(e) => setEditingSparePart(prev => ({ ...prev, spec: e.target.value }))} /></div>
            <div className="space-y-2"><Label>品牌（必填）</Label><Input value={editingSparePart.brand || ""} onChange={(e) => setEditingSparePart(prev => ({ ...prev, brand: e.target.value }))} /></div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2"><Label>数量</Label><Input type="number" min={0} value={editingSparePart.quantity ?? 0} onChange={(e) => setEditingSparePart(prev => ({ ...prev, quantity: parseInt(e.target.value) || 0 }))} /></div>
              <div className="space-y-2"><Label>价格（元）</Label><Input type="number" step="any" min={0} value={editingSparePart.price ?? 0} onChange={(e) => setEditingSparePart(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))} /></div>
              <div className="space-y-2"><Label>周期(天)</Label><Input type="number" min={0} value={editingSparePart.cycleDays ?? 0} onChange={(e) => setEditingSparePart(prev => ({ ...prev, cycleDays: parseInt(e.target.value) || 0 }))} /></div>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => { setSpareDialogOpen(false); setEditingSpareId(null); setEditingSparePart({}) }}>取消</Button><Button onClick={handleSaveSparePart}>保存</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  )
}
