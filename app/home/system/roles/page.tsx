"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { MainLayout } from "@/app/components/main-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  TreePine,
  Users,
  Save,
  RefreshCw,
  AlertCircle,
  Check,
  ChevronRight,
  ChevronDown,
  Shield,
  Plus,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { usePermissionCheck } from "@/app/hooks/usePermission"

// 角色类型
const ALL_ROLES = ["管理者", "维护者", "检测者", "操作者"] as const
type RoleType = (typeof ALL_ROLES)[number]

// 禁止分配给非管理者的顶级模块（这些模块只能由管理者访问）
const MANAGER_ONLY_MODULES = ["user-mgmt", "role-mgmt"]

// 权限配置项接口
interface PermissionItem {
  id: number
  moduleId: string
  moduleName: string
  icon: string
  modulePath: string | null
  menuType: "top" | "sidebar" | "submenu"
  parentId: string | null
  requiredRoles: RoleType[]
  children?: PermissionItem[]
}

// 收集所有模块ID（用于父子联动）
function collectAllModuleIds(items: PermissionItem[]): string[] {
  const ids: string[] = []
  items.forEach((item) => {
    ids.push(item.moduleId)
    if (item.children) {
      ids.push(...collectAllModuleIds(item.children))
    }
  })
  return ids
}

// 查找模块的父ID链
function findParentChain(
  items: PermissionItem[],
  targetId: string,
  chain: string[] = []
): string[] {
  for (const item of items) {
    if (item.moduleId === targetId) {
      return chain
    }
    if (item.children) {
      const found = findParentChain(item.children, targetId, [
        ...chain,
        item.moduleId,
      ])
      if (found.length > 0) {
        return found
      }
    }
  }
  return []
}

// 查找模块的所有子ID
function findAllChildrenIds(item: PermissionItem): string[] {
  const ids: string[] = []
  if (item.children) {
    item.children.forEach((child) => {
      ids.push(child.moduleId)
      ids.push(...findAllChildrenIds(child))
    })
  }
  return ids
}

// 根据ID查找模块
function findModuleById(
  items: PermissionItem[],
  id: string
): PermissionItem | null {
  for (const item of items) {
    if (item.moduleId === id) {
      return item
    }
    if (item.children) {
      const found = findModuleById(item.children, id)
      if (found) return found
    }
  }
  return null
}

// 模块树节点组件
function ModuleTreeNode({
  item,
  depth = 0,
  onRoleToggle,
  roleStates,
  permissions,
}: {
  item: PermissionItem
  depth?: number
  onRoleToggle: (moduleId: string, role: RoleType, checked: boolean) => void
  roleStates: Map<string, Set<RoleType>>
  permissions: PermissionItem[]
}) {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = item.children && item.children.length > 0
  const currentRoles = roleStates.get(item.moduleId) || new Set()

  return (
    <div className={cn("select-none", depth > 0 && "ml-6")}>
      <div
        className={cn(
          "flex items-center py-2 px-3 rounded-lg transition-colors min-w-[600px]",
          "hover:bg-accent/50 border-l-2",
          depth === 0
            ? "border-primary bg-accent/20"
            : "border-transparent"
        )}
      >
        {/* 展开/折叠按钮 - 固定宽度与表头对齐 */}
        {hasChildren ? (
          <button
            onClick={() => setExpanded(!expanded)}
            className="w-8 h-8 flex items-center justify-center mr-2 rounded hover:bg-accent shrink-0"
          >
            {expanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        ) : (
          <span className="w-8 mr-2 shrink-0" />
        )}

        {/* 模块名称 */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-lg">{item.icon}</span>
            <span className="font-medium truncate">{item.moduleName}</span>
            {item.modulePath && (
              <span className="text-xs text-muted-foreground truncate">
                ({item.modulePath})
              </span>
            )}
          </div>
        </div>

        {/* 角色选择 - 每列固定宽度与表头对齐 */}
        <div className="grid grid-cols-4 gap-8 w-96 shrink-0">
          {ALL_ROLES.map((role) => (
            <label
              key={role}
              className="flex items-center justify-center gap-2 cursor-pointer hover:bg-accent/50 py-1 rounded"
            >
              <Checkbox
                checked={currentRoles.has(role)}
                onCheckedChange={(checked) =>
                  onRoleToggle(item.moduleId, role, checked as boolean)
                }
                disabled={
                  role === "管理者" ||
                  MANAGER_ONLY_MODULES.includes(item.moduleId)
                }
              />
              <span
                className={cn(
                  "text-sm whitespace-nowrap",
                  role === "管理者" && "text-muted-foreground"
                )}
              >
                {role}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* 子模块 */}
      {hasChildren && expanded && (
        <div className="mt-1">
          {item.children!.map((child) => (
            <ModuleTreeNode
              key={child.moduleId}
              item={child}
              depth={depth + 1}
              onRoleToggle={onRoleToggle}
              roleStates={roleStates}
              permissions={permissions}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// 角色视角 - 模块卡片
function RoleModuleCard({
  role,
  permissions,
  roleStates,
  onToggleModule,
  allModuleIds,
}: {
  role: RoleType
  permissions: PermissionItem[]
  roleStates: Map<string, Set<RoleType>>
  onToggleModule: (moduleId: string, role: RoleType, checked: boolean) => void
  allModuleIds: string[]
}) {
  const [addDialogOpen, setAddDialogOpen] = useState(false)

  // 获取该角色可访问的模块
  const accessibleModules = useMemo(() => {
    const modules: Array<{ id: string; name: string; icon: string; path: string | null; hasChildren: boolean }> = []

    const collect = (items: PermissionItem[]) => {
      items.forEach((item) => {
        const roles = roleStates.get(item.moduleId) || new Set()
        if (roles.has(role)) {
          // 非管理者不能看到 user-mgmt 和 role-mgmt
          if (role !== "管理者" && MANAGER_ONLY_MODULES.includes(item.moduleId)) {
            return
          }
          modules.push({
            id: item.moduleId,
            name: item.moduleName,
            icon: item.icon,
            path: item.modulePath,
            hasChildren: !!item.children && item.children.length > 0,
          })
        }
        if (item.children) {
          collect(item.children)
        }
      })
    }

    collect(permissions)
    return modules
  }, [permissions, roleStates, role])

  // 辅助函数：根据 moduleId 查找模块信息
  const findModuleById = (moduleId: string): PermissionItem | null => {
    const find = (items: PermissionItem[]): PermissionItem | null => {
      for (const item of items) {
        if (item.moduleId === moduleId) return item
        if (item.children) {
          const found = find(item.children)
          if (found) return found
        }
      }
      return null
    }
    return find(permissions)
  }

  // 获取该角色未访问的模块（用于添加）
  const unavailableModules = useMemo(() => {
    return allModuleIds
      .map((id) => findModuleById(id))
      .filter((m): m is PermissionItem => m !== null)
      .filter((item) => {
        // 非管理者不能添加 user-mgmt 和 role-mgmt
        if (role !== "管理者" && MANAGER_ONLY_MODULES.includes(item.moduleId)) {
          return false
        }
        const roles = roleStates.get(item.moduleId) || new Set()
        return !roles.has(role)
      })
  }, [allModuleIds, permissions, roleStates, role])

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            {role}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{accessibleModules.length} 个模块</Badge>
            {role !== "管理者" && (
              <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1">
                    <Plus className="h-3.5 w-3.5" />
                    添加
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>添加模块 - {role}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-2 py-4">
                    {unavailableModules.length === 0 ? (
                      <p className="text-center text-muted-foreground py-4">
                        该角色已拥有所有模块权限
                      </p>
                    ) : (
                      unavailableModules.map((item) => (
                          <button
                            key={item.moduleId}
                            onClick={() => {
                              onToggleModule(item.moduleId, role, true)
                              setAddDialogOpen(false)
                            }}
                            className="w-full text-left p-3 border rounded-lg hover:bg-accent transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-lg">{item.icon}</span>
                              <div className="font-medium">{item.moduleName}</div>
                            </div>
                            {item.modulePath && (
                              <div className="text-xs text-muted-foreground mt-1">
                                {item.modulePath}
                              </div>
                            )}
                          </button>
                      ))
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-2 max-h-[500px] overflow-y-auto">
          {accessibleModules.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              该角色暂无可访问模块
            </p>
          ) : (
            accessibleModules.map((module) => (
              <div
                key={module.id}
                className="flex items-center justify-between p-2 bg-accent/30 rounded-lg"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span className="text-lg">{module.icon}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{module.name}</p>
                    {module.path && (
                      <p className="text-xs text-muted-foreground truncate">
                        {module.path}
                      </p>
                    )}
                  </div>
                </div>
                {role !== "管理者" && (
                  <button
                    onClick={() => onToggleModule(module.id, role, false)}
                    className="p-1 hover:bg-destructive/10 rounded text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export default function RolePermissionPage() {
  const router = useRouter()
  const { isChecking, hasPermission } = usePermissionCheck()
  const [permissions, setPermissions] = useState<PermissionItem[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  // 使用 Map 存储权限状态，key 为 moduleId，value 为角色集合
  const [roleStates, setRoleStates] = useState<Map<string, Set<RoleType>>>(
    new Map()
  )

  // 收集所有模块ID
  const allModuleIds = useMemo(() => {
    return collectAllModuleIds(permissions)
  }, [permissions])

  // 从权限树构建状态 Map
  const buildRoleStates = useCallback(
    (items: PermissionItem[], states = new Map<string, Set<RoleType>>()) => {
      items.forEach((item) => {
        states.set(item.moduleId, new Set(item.requiredRoles))
        if (item.children) {
          buildRoleStates(item.children, states)
        }
      })
      return states
    },
    []
  )

  // 获取权限配置
  const fetchPermissions = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const token = localStorage.getItem("token")
      if (!token) {
        router.push("/login")
        return
      }

      const response = await fetch("/api/permissions", {
        headers: { Authorization: `Bearer ${token}` },
      })

      const data = await response.json()
      if (data.success) {
        setPermissions(data.data)
        setRoleStates(buildRoleStates(data.data))
      } else if (data.code === "FORBIDDEN") {
        setError("您没有权限访问此页面，仅管理者可配置权限")
      } else {
        setError(data.error || "获取权限配置失败")
      }
    } catch (error) {
      setError("网络错误，请稍后重试")
    } finally {
      setLoading(false)
    }
  }, [router, buildRoleStates])

  // 初始加载
  useEffect(() => {
    fetchPermissions()
  }, [fetchPermissions])

  // 初始化权限数据（如果数据库为空）
  const initPermissions = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch("/api/permissions", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const data = await response.json()
      if (data.success) {
        fetchPermissions()
        setSuccess("权限配置初始化成功")
      } else {
        setError(data.error || "初始化失败")
      }
    } catch (error) {
      setError("初始化失败")
    }
  }

  // 切换角色权限（带父子联动）
  const handleRoleToggle = (
    moduleId: string,
    role: RoleType,
    checked: boolean
  ) => {
    if (role === "管理者") return // 管理者权限不可修改

    setRoleStates((prev) => {
      const newStates = new Map(prev)

      // 1. 更新当前模块的权限
      const roles = new Set(newStates.get(moduleId) || [])
      if (checked) {
        roles.add(role)
      } else {
        roles.delete(role)
      }
      newStates.set(moduleId, roles)

      // 2. 如果选中子菜单，自动选中所有父菜单
      if (checked) {
        const parentChain = findParentChain(permissions, moduleId)
        parentChain.forEach((parentId) => {
          const parentRoles = new Set(newStates.get(parentId) || [])
          parentRoles.add(role)
          newStates.set(parentId, parentRoles)
        })
      }

      // 3. 如果选中父菜单（本身有子模块），自动选中所有子模块
      if (checked) {
        const module = findModuleById(permissions, moduleId)
        if (module) {
          const childrenIds = findAllChildrenIds(module)
          childrenIds.forEach((childId) => {
            const childRoles = new Set(newStates.get(childId) || [])
            childRoles.add(role)
            newStates.set(childId, childRoles)
          })
        }
      }

      // 4. 如果取消父菜单，自动取消所有子菜单
      if (!checked) {
        const module = findModuleById(permissions, moduleId)
        if (module) {
          const childrenIds = findAllChildrenIds(module)
          childrenIds.forEach((childId) => {
            const childRoles = new Set(newStates.get(childId) || [])
            childRoles.delete(role)
            newStates.set(childId, childRoles)
          })
        }
      }

      // 5. 如果取消子菜单，检查父菜单下是否还有其他子菜单被该角色勾选，若没有则联动取消父菜单
      if (!checked) {
        const parentChain = findParentChain(permissions, moduleId)
        parentChain.forEach((parentId) => {
          const parent = findModuleById(permissions, parentId)
          if (parent && parent.children) {
            const hasSiblingChecked = parent.children.some((child) => {
              const childRoles = new Set(newStates.get(child.moduleId) || new Set())
              return childRoles.has(role)
            })
            if (!hasSiblingChecked) {
              const parentRoles = new Set(newStates.get(parentId) || [])
              parentRoles.delete(role)
              newStates.set(parentId, parentRoles)
            }
          }
        })
      }

      return newStates
    })
  }

  // 验证权限配置（保存前检查）
  const validatePermissions = (): string | null => {
    // 检查是否有子菜单选中但父菜单未选中的情况
    const checkParentSelected = (items: PermissionItem[]): string | null => {
      for (const item of items) {
        const itemRoles = roleStates.get(item.moduleId) || new Set()

        if (item.children) {
          for (const child of item.children) {
            const childRoles = roleStates.get(child.moduleId) || new Set()

            // 检查每个角色
            for (const role of ALL_ROLES) {
              if (childRoles.has(role) && !itemRoles.has(role)) {
                return `模块 "${child.moduleId}" 允许 ${role} 访问，但其父菜单 "${item.moduleId}" 不允许`
              }
            }

            // 递归检查子菜单
            const childError = checkParentSelected([child])
            if (childError) return childError
          }
        }
      }
      return null
    }

    return checkParentSelected(permissions)
  }

  // 保存权限配置
  const handleSave = async () => {
    // 先验证
    const validationError = validatePermissions()
    if (validationError) {
      setError(`权限配置错误: ${validationError}`)
      return
    }

    setSaving(true)
    setError("")
    setSuccess("")

    try {
      const token = localStorage.getItem("token")

      // 构建更新数据
      const updates: Array<{ moduleId: string; requiredRoles: RoleType[] }> =
        []
      roleStates.forEach((roles, moduleId) => {
        // 管理者始终拥有权限
        const roleList = Array.from(roles) as RoleType[]
        if (!roleList.includes("管理者")) {
          roleList.unshift("管理者")
        }
        updates.push({
          moduleId,
          requiredRoles: roleList,
        })
      })

      const response = await fetch("/api/permissions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ updates }),
      })

      const data = await response.json()
      if (data.success) {
        setSuccess("权限配置保存成功")
        // 刷新数据
        fetchPermissions()
      } else {
        setError(data.error || "保存失败")
      }
    } catch (error) {
      setError("网络错误，请稍后重试")
    } finally {
      setSaving(false)
    }
  }

  // 检查权限是否修改
  const isModified = useCallback(() => {
    const originalStates = buildRoleStates(permissions)
    if (roleStates.size !== originalStates.size) return true

    for (const [moduleId, roles] of roleStates) {
      const originalRoles = originalStates.get(moduleId)
      if (!originalRoles) return true
      if (roles.size !== originalRoles.size) return true
      for (const role of roles) {
        if (!originalRoles.has(role)) return true
      }
    }
    return false
  }, [permissions, roleStates, buildRoleStates])

  // 权限检查（在所有 hooks 之后）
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
      <div className="max-w-7xl mx-auto space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">角色权限配置</h1>
              <p className="text-sm text-muted-foreground">
                配置各角色可访问的系统模块，用户管理和角色权限管理仅限管理者
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {permissions.length === 0 && (
              <Button variant="outline" onClick={initPermissions}>
                <RefreshCw className="h-4 w-4 mr-2" />
                初始化权限数据
              </Button>
            )}
            <Button
              onClick={handleSave}
              disabled={saving || !isModified()}
              className="gap-2"
            >
              {saving ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              保存配置
            </Button>
          </div>
        </div>

        {/* 提示信息 */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {success && (
          <Alert className="border-green-500 text-green-700 bg-green-50">
            <Check className="h-4 w-4" />
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        {/* 双视角配置 */}
        <Tabs
          defaultValue="module"
          className="w-full"
          onValueChange={(value) => {
            if (value === "role") {
              fetchPermissions()
            }
          }}
        >
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="module" className="gap-2">
              <TreePine className="h-4 w-4" />
              模块视角
            </TabsTrigger>
            <TabsTrigger value="role" className="gap-2">
              <Users className="h-4 w-4" />
              角色视角
            </TabsTrigger>
          </TabsList>

          {/* 模块视角 */}
          <TabsContent value="module" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <TreePine className="h-5 w-5 text-primary" />
                  按模块配置权限
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  为每个模块选择允许的角色，选中子菜单会自动选中父菜单；选中父菜单会自动选中所有子菜单
                </p>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    加载中...
                  </div>
                ) : permissions.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>暂无权限配置数据</p>
                    <p className="text-sm mt-1">
                      请点击右上角"初始化权限数据"按钮
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 overflow-x-auto">
                    {/* 表头 */}
                    <div className="flex items-center py-2 px-3 text-sm font-medium text-muted-foreground border-b min-w-[600px]">
                      <span className="w-8 mr-2" />
                      <span className="flex-1">模块名称</span>
                      <div className="grid grid-cols-4 gap-8 w-96 shrink-0">
                        {ALL_ROLES.map((role) => (
                          <span key={role} className="text-center">
                            {role}
                          </span>
                        ))}
                      </div>
                    </div>
                    {/* 模块树 */}
                    {permissions.map((item) => (
                      <ModuleTreeNode
                        key={item.moduleId}
                        item={item}
                        onRoleToggle={handleRoleToggle}
                        roleStates={roleStates}
                        permissions={permissions}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* 角色视角 */}
          <TabsContent value="role" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  按角色查看权限
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  查看和管理每个角色可访问的模块
                </p>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    加载中...
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {ALL_ROLES.map((role) => (
                      <RoleModuleCard
                        key={role}
                        role={role}
                        permissions={permissions}
                        roleStates={roleStates}
                        onToggleModule={handleRoleToggle}
                        allModuleIds={allModuleIds}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* 说明 */}
        <Alert className="bg-muted/50">
          <AlertDescription className="text-sm text-muted-foreground">
            <strong className="text-foreground">配置说明：</strong>
            <ul className="list-disc list-inside mt-1 space-y-1">
              <li>管理者拥有所有模块的访问权限，不可修改</li>
              <li>用户管理和角色权限管理模块仅限管理者，非管理者无法被分配这两个模块</li>
              <li>
                模块视角：勾选子菜单会自动勾选所有父菜单；勾选父菜单会自动勾选所有子菜单；取消父菜单会自动取消所有子菜单
              </li>
              <li>角色视角：可以添加或移除角色的模块权限（受上述限制约束）</li>
              <li>修改配置后需要点击"保存配置"按钮才能生效</li>
            </ul>
          </AlertDescription>
        </Alert>
      </div>
    </MainLayout>
  )
}
