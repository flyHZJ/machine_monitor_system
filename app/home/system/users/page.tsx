"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { MainLayout } from "@/app/components/main-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Plus, Search, RotateCcw, Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { usePermissionCheck } from "@/app/hooks/usePermission"

// 用户类型定义
interface User {
  id: number
  userName: string
  role: "操作者" | "维护者" | "检测者" | "管理者"
  department: string
  createdAt: string
  updatedAt: string
}

// 角色配置（用于标签颜色和显示）
const roleConfig = {
  "管理者": { label: "管理者", color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800" },
  "维护者": { label: "维护者", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200 dark:border-orange-800" },
  "检测者": { label: "检测者", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800" },
  "操作者": { label: "操作者", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800" },
}

// 角色选项
const roleOptions = [
  { value: "all", label: "全部角色" },
  { value: "管理者", label: "管理者" },
  { value: "维护者", label: "维护者" },
  { value: "检测者", label: "检测者" },
  { value: "操作者", label: "操作者" },
]

export default function UserManagementPage() {
  const router = useRouter()
  const { isChecking, hasPermission } = usePermissionCheck()

  // 所有状态必须在组件顶层定义，不能有条件返回
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10,
    total: 0,
    totalPages: 0,
  })
  const [searchParams, setSearchParams] = useState({
    userName: "",
    role: "all",
  })
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<Partial<User> & { password?: string }>({})
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingUser, setDeletingUser] = useState<User | null>(null)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [newUser, setNewUser] = useState({
    userName: "",
    password: "",
    role: "操作者" as User["role"],
    department: "",
  })

  // 获取用户列表
  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      if (!token) {
        router.push("/login")
        return
      }

      const params = new URLSearchParams()
      params.append("page", String(pagination.page))
      params.append("pageSize", String(pagination.pageSize))
      if (searchParams.userName) params.append("userName", searchParams.userName)
      if (searchParams.role && searchParams.role !== "all") params.append("role", searchParams.role)

      const response = await fetch(`/api/users?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      const data = await response.json()
      if (data.success) {
        setUsers(data.data.list)
        setPagination(prev => ({
          ...prev,
          total: data.data.pagination.total,
          totalPages: data.data.pagination.totalPages,
        }))
      } else if (data.code === "UNAUTHORIZED" || data.code === "TOKEN_INVALID") {
        localStorage.removeItem("token")
        router.push("/login")
      } else if (data.code === "FORBIDDEN") {
        router.push("/home")
      }
    } catch (error) {
      console.error("获取用户列表失败:", error)
    } finally {
      setLoading(false)
    }
  }, [pagination.page, pagination.pageSize, searchParams, router])

  // 初始加载和条件变化时重新获取数据
  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  // 权限检查渲染 - 在所有 hooks 定义之后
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

  // 搜索
  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }))
    fetchUsers()
  }

  // 重置搜索
  const handleReset = () => {
    setSearchParams({ userName: "", role: "all" })
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  // 打开编辑弹窗
  const handleEdit = (user: User) => {
    setEditingUser({ ...user, password: "" })
    setEditDialogOpen(true)
  }

  // 保存编辑
  const handleSaveEdit = async () => {
    if (!editingUser.id || !editingUser.userName || !editingUser.role || !editingUser.department) {
      return
    }

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`/api/users/${editingUser.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          userName: editingUser.userName,
          role: editingUser.role,
          department: editingUser.department,
          password: editingUser.password || undefined,
        }),
      })

      const data = await response.json()
      if (data.success) {
        setEditDialogOpen(false)
        fetchUsers()
      } else {
        alert(data.error || "更新失败")
      }
    } catch (error) {
      console.error("更新用户失败:", error)
      alert("更新失败")
    }
  }

  // 打开删除确认弹窗
  const handleDeleteClick = (user: User) => {
    setDeletingUser(user)
    setDeleteDialogOpen(true)
  }

  // 确认删除
  const handleConfirmDelete = async () => {
    if (!deletingUser) return

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`/api/users/${deletingUser.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })

      const data = await response.json()
      if (data.success) {
        setDeleteDialogOpen(false)
        setDeletingUser(null)
        fetchUsers()
      } else {
        alert(data.error || "删除失败")
      }
    } catch (error) {
      console.error("删除用户失败:", error)
      alert("删除失败")
    }
  }

  // 新增用户
  const handleAddUser = async () => {
    if (!newUser.userName || !newUser.password || !newUser.department) {
      alert("请填写完整信息")
      return
    }

    try {
      const token = localStorage.getItem("token")
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          userName: newUser.userName,
          password: newUser.password,
          role: newUser.role,
          department: newUser.department,
        }),
      })

      const data = await response.json()
      if (data.success) {
        setAddDialogOpen(false)
        setNewUser({ userName: "", password: "", role: "操作者", department: "" })
        fetchUsers()
      } else {
        alert(data.error || "新增失败")
      }
    } catch (error) {
      console.error("新增用户失败:", error)
      alert("新增失败")
    }
  }

  // 分页
  const handlePageChange = (page: number) => {
    setPagination(prev => ({ ...prev, page }))
  }

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">用户管理</h1>
          <Button onClick={() => setAddDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            新增用户
          </Button>
        </div>

        {/* 搜索区域 */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground whitespace-nowrap">用户名</span>
                <Input
                  placeholder="请输入用户名"
                  value={searchParams.userName}
                  onChange={(e) => setSearchParams(prev => ({ ...prev, userName: e.target.value }))}
                  className="w-48"
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground whitespace-nowrap">角色</span>
                <Select
                  value={searchParams.role}
                  onValueChange={(value) => setSearchParams(prev => ({ ...prev, role: value }))}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="请选择角色" />
                  </SelectTrigger>
                  <SelectContent>
                    {roleOptions.map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <Button onClick={handleSearch} className="gap-2">
                  <Search className="h-4 w-4" />
                  搜索
                </Button>
                <Button variant="outline" onClick={handleReset} className="gap-2">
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
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="w-16 font-semibold">ID</TableHead>
                  <TableHead className="font-semibold">用户名</TableHead>
                  <TableHead className="font-semibold">角色</TableHead>
                  <TableHead className="font-semibold">部门</TableHead>
                  <TableHead className="w-24 text-center font-semibold">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      加载中...
                    </TableCell>
                  </TableRow>
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      暂无数据
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((user) => (
                    <TableRow key={user.id} className="hover:bg-muted/30">
                      <TableCell className="text-muted-foreground">{user.id}</TableCell>
                      <TableCell className="font-medium">{user.userName}</TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "px-2.5 py-1 rounded text-xs font-medium border",
                            roleConfig[user.role]?.color
                          )}
                        >
                          {roleConfig[user.role]?.label}
                        </span>
                      </TableCell>
                      <TableCell>{user.department}</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(user)}
                            className="h-8 px-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                          >
                            <Pencil className="h-3.5 w-3.5 mr-1" />
                            编辑
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteClick(user)}
                            className="h-8 px-2 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
                          >
                            <Trash2 className="h-3.5 w-3.5 mr-1" />
                            删除
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {/* 分页 */}
            {pagination.totalPages > 0 && (
              <div className="flex items-center justify-end gap-2 mt-4 pt-4 border-t">
                <span className="text-sm text-muted-foreground">
                  共 {pagination.total} 条，第 {pagination.page} / {pagination.totalPages} 页
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page <= 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((page) => (
                    <Button
                      key={page}
                      variant={pagination.page === page ? "default" : "outline"}
                      size="sm"
                      onClick={() => handlePageChange(page)}
                      className="min-w-8"
                    >
                      {page}
                    </Button>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page >= pagination.totalPages}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 新增用户弹窗 */}
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>新增用户</DialogTitle>
              <DialogDescription>填写新用户的基本信息</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">用户名</label>
                <Input
                  placeholder="请输入用户名"
                  value={newUser.userName}
                  onChange={(e) => setNewUser(prev => ({ ...prev, userName: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">密码</label>
                <Input
                  type="password"
                  placeholder="请输入密码"
                  value={newUser.password}
                  onChange={(e) => setNewUser(prev => ({ ...prev, password: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">角色</label>
                <Select
                  value={newUser.role}
                  onValueChange={(value) => setNewUser(prev => ({ ...prev, role: value as User["role"] }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roleOptions.filter(r => r.value !== "all").map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">部门</label>
                <Input
                  placeholder="请输入部门名称"
                  value={newUser.department}
                  onChange={(e) => setNewUser(prev => ({ ...prev, department: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
                取消
              </Button>
              <Button onClick={handleAddUser}>确定</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 编辑用户弹窗 */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>编辑用户</DialogTitle>
              <DialogDescription>修改用户信息，留空密码则保持原密码不变</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">用户名</label>
                <Input
                  placeholder="请输入用户名"
                  value={editingUser.userName || ""}
                  onChange={(e) => setEditingUser(prev => ({ ...prev, userName: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">新密码（留空则不修改）</label>
                <Input
                  type="password"
                  placeholder="请输入新密码"
                  value={editingUser.password || ""}
                  onChange={(e) => setEditingUser(prev => ({ ...prev, password: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">角色</label>
                <Select
                  value={editingUser.role}
                  onValueChange={(value) => setEditingUser(prev => ({ ...prev, role: value as User["role"] }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roleOptions.filter(r => r.value !== "all").map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">部门</label>
                <Input
                  placeholder="请输入部门名称"
                  value={editingUser.department || ""}
                  onChange={(e) => setEditingUser(prev => ({ ...prev, department: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                取消
              </Button>
              <Button onClick={handleSaveEdit}>保存</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 删除确认弹窗 */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>确认删除</DialogTitle>
              <DialogDescription>
                确定要删除用户 <span className="font-medium text-foreground">{deletingUser?.userName}</span> 吗？此操作不可恢复。
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-4">
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                取消
              </Button>
              <Button variant="destructive" onClick={handleConfirmDelete}>
                删除
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  )
}
