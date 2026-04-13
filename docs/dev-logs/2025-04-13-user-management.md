# 开发日志 - 2025-04-13

## 本次开发内容

### 9. 用户管理模块 + 权限控制系统
**时间**: 2025-04-13

**需求描述**:
1. 创建用户管理页面，实现用户列表展示、搜索、新增、编辑、删除功能
2. 实现权限控制系统，只有管理员可以访问用户管理模块
3. 建立模块化的权限配置，方便后续新增模块

---

## 实现方案

### 1. 权限配置系统 (`app/config/permissions.ts`)

**核心设计**:
```typescript
// 模块权限配置接口
interface ModulePermission {
  moduleId: string        // 模块ID
  moduleName: string      // 模块显示名称
  icon: string            // 模块图标
  path?: string           // 页面路径
  children?: ModulePermission[]  // 子模块
  requiredRoles: UserRole[]      // 允许访问的角色列表
  permissions?: Permission[]     // 所需权限点
}
```

**角色定义**:
- `管理者`: 拥有所有权限，可以访问所有模块
- `维护者`: 可以访问基础设置等维护相关功能
- `检测者`: 可以访问检测相关功能
- `操作者`: 基础操作权限

**关键函数**:
- `filterMenusByRole()`: 根据角色过滤菜单
- `hasPermission()`: 检查是否有权限访问某模块
- `hasSpecificPermission()`: 检查是否拥有特定权限点
- `getAccessiblePaths()`: 获取用户可访问的所有路径

### 2. 用户管理 API

**文件结构**:
```
app/api/users/
├── route.ts          # GET 用户列表（支持分页、搜索、筛选）
└── [id]/
    └── route.ts      # GET/PUT/DELETE 单个用户操作
```

**接口列表**:
| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | /api/users | 管理者 | 获取用户列表，支持page/pageSize/userName/role参数 |
| GET | /api/users/:id | 管理者 | 获取单个用户详情 |
| PUT | /api/users/:id | 管理者 | 更新用户信息（包括密码） |
| DELETE | /api/users/:id | 管理者 | 删除用户（不能删除自己） |

**权限验证**:
- 所有接口都验证 JWT Token
- 只有 `role === '管理者'` 可以访问
- 无权限时返回 403

### 3. 用户管理页面 (`app/home/system/users/page.tsx`)

**页面功能**:
- **搜索区域**: 用户名模糊搜索、角色筛选、重置按钮
- **数据表格**: ID、用户名、角色（带颜色标签）、部门、操作列
- **分页**: 支持页码导航
- **新增用户弹窗**: 填写用户名、密码、角色、部门
- **编辑用户弹窗**: 修改用户信息，密码留空则不修改
- **删除确认弹窗**: 二次确认删除操作

**角色标签颜色**:
- 管理者: 红色系
- 维护者: 橙色系
- 检测者: 绿色系
- 操作者: 蓝色系

### 4. MainLayout 权限集成

**修改内容**:
- 导入权限配置系统
- 根据用户角色动态过滤一级菜单和侧边栏菜单
- 自动根据当前路径确定激活的一级菜单
- 点击一级菜单自动跳转到该模块第一个可访问页面

**权限控制逻辑**:
```typescript
// 根据角色过滤一级菜单
const topMenus = allTopMenus.filter(menu => {
  const subMenus = menuPermissions[menu.id]
  const filtered = filterMenusByRole(subMenus, user.role)
  return filtered.length > 0  // 有可见子菜单才显示
})

// 根据角色过滤侧边栏菜单
const sidebarMenus = filterMenusByRole(
  menuPermissions[activeTopMenu], 
  user.role
)
```

---

## 目录结构

```
app/
├── config/
│   └── permissions.ts           # 权限配置系统 ⭐新增
├── api/
│   └── users/
│       ├── route.ts             # 用户列表 API ⭐新增
│       └── [id]/
│           └── route.ts         # 用户操作 API ⭐新增
├── home/
│   └── system/
│       └── users/
│           └── page.tsx         # 用户管理页面 ⭐新增
└── components/
    └── main-layout.tsx          # 更新：集成权限控制
```

---

## 如何新增一个模块（完整示例）

以新增 **"设备管理模块"** 为例：

### 步骤 1: 在权限配置中添加模块

编辑 `app/config/permissions.ts`:

```typescript
// 在 menuPermissions.system 中添加新模块
export const modulePermissions: ModulePermission[] = [
  // ... 现有模块
  
  {
    moduleId: 'machine-mgmt',           // 唯一标识
    moduleName: '设备管理',              // 显示名称
    icon: '🏭',                         // 图标
    path: '/home/system/machines/list', // 页面路径
    requiredRoles: ['管理者', '维护者'], // 可访问角色
    permissions: ['machine:view', 'machine:edit'],
  },
]
```

### 步骤 2: 创建 API 接口

创建目录 `app/api/machines/`:

**`app/api/machines/route.ts`**:
```typescript
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

export async function GET(request: NextRequest) {
  try {
    // 1. 验证登录
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: '未登录' }, 
        { status: 401 }
      )
    }

    const token = authHeader.split(' ')[1]
    const payload = verifyToken(token)
    
    // 2. 验证权限（管理者或维护者）
    if (!['管理者', '维护者'].includes(payload.role)) {
      return NextResponse.json(
        { success: false, error: '无权限访问' }, 
        { status: 403 }
      )
    }

    // 3. 查询数据
    const db = getDb()
    const machines = db.prepare('SELECT * FROM machines').all()
    
    return NextResponse.json({ success: true, data: machines })
  } catch (error) {
    return NextResponse.json(
      { success: false, error: '服务器错误' }, 
      { status: 500 }
    )
  }
}
```

### 步骤 3: 创建页面

创建目录 `app/home/system/machines/list/`:

**`app/home/system/machines/list/page.tsx`**:
```typescript
"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { MainLayout } from "@/app/components/main-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function MachineListPage() {
  const router = useRouter()
  const [machines, setMachines] = useState([])
  
  useEffect(() => {
    const token = localStorage.getItem("token")
    fetch("/api/machines", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      if (res.status === 403) {
        // 无权限，跳转首页
        router.push("/home")
        return null
      }
      return res.json()
    })
    .then(data => {
      if (data?.success) setMachines(data.data)
    })
  }, [router])
  
  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">设备管理</h1>
        <Card>
          <CardHeader>
            <CardTitle>设备列表</CardTitle>
          </CardHeader>
          <CardContent>
            {/* 表格内容 */}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
```

### 步骤 4: 完成！

由于 `MainLayout` 已经集成权限系统，新模块会自动：
- ✅ 根据 `requiredRoles` 显示/隐藏菜单
- ✅ 无权限用户无法看到菜单入口
- ✅ 直接访问 URL 时会收到 403 错误

---

## 测试结果

### 测试场景 1: 管理者访问用户管理
**步骤**: 以 ROOT (管理者) 登录，点击系统管理 → 用户管理
**结果**: 
- ✅ 可以看到"用户管理"和"角色权限"菜单
- ✅ 用户列表正常显示
- ✅ 可以新增、编辑、删除用户

### 测试场景 2: 操作者访问用户管理
**步骤**: 以操作者角色用户登录
**结果**:
- ✅ 系统管理菜单不显示（因为操作者无权访问任何子菜单）
- ✅ 直接访问 `/home/system/users` 返回 403

### 测试场景 3: 维护者访问系统设置
**步骤**: 以维护者角色用户登录，点击系统管理
**结果**:
- ✅ 可以看到"基础设置"菜单
- ❌ 看不到"用户管理"和"高级设置"菜单

---

## 模块独立化设计原则

1. **每个模块包含**:
   - 权限配置 (`permissions.ts`)
   - API 接口 (`app/api/模块名/`)
   - 页面组件 (`app/home/.../page.tsx`)

2. **权限配置即文档**:
   - 从 `permissions.ts` 可以清楚看到所有模块和权限

3. **前端权限控制**:
   - 菜单显示控制（用户看不到无权访问的菜单）
   - 页面访问控制（直接访问 URL 会跳转或报错）

4. **后端权限控制**:
   - API 接口独立验证权限
   - 防止绕过前端直接访问接口

---

## Git 提交

```bash
git add .
git commit -m "feat: 用户管理模块 + 权限控制系统

- 创建权限配置系统 (app/config/permissions.ts)
- 创建用户管理 API (列表/搜索/编辑/删除)
- 创建用户管理页面 (搜索/表格/分页/弹窗)
- MainLayout 集成权限控制，动态显示菜单
- 支持模块化权限配置，便于后续扩展"
```

---

## 待优化项

- [ ] 角色权限页面（可视化配置角色权限）
- [ ] 操作日志记录（谁做了什么操作）
- [ ] 更细粒度的按钮级权限控制（如"只能查看不能编辑"）
