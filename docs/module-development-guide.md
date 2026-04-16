# 新模块开发指南

> 本文档详细介绍如何在本框架中开发一个新的功能模块。文档包含完整的流程说明和可复现的示例代码，程序员和智能体可按照本文档独立完成新模块开发。
>
> **重要**：本文档引用于 [CLAUDE.md](../CLAUDE.md)，开发新模块时请优先阅读本文档。

---

## 1. 模块开发概述

### 1.1 框架模块化设计原则

本框架采用**模块化开发**模式，每个功能模块具有以下特性：

| 特性 | 说明 |
|------|------|
| **独立性** | 模块拥有独立的页面、API、数据库表（可选） |
| **可配置性** | 模块的访问权限可在「角色权限配置」页面动态管理 |
| **层级化** | 支持一级菜单 → 二级菜单 → 三级菜单的嵌套结构 |

### 1.2 模块类型

本框架支持两种二级菜单形态：

| 类型 | 说明 | 示例 |
|------|------|------|
| **可点击菜单** | 二级菜单直接对应一个页面 | 用户管理、角色权限 |
| **分组标题** | 二级菜单仅作为分组标题，下面有三级子菜单 | 系统设置、设备巡检 |

### 1.3 开发流程总览

```
新增模块完整流程（10步）：
│
├── Step 1  ── 确定模块结构
├── Step 2  ── 添加一级菜单配置（main-layout.tsx）
├── Step 3  ── 添加静态权限配置（permissions.ts）
├── Step 4  ── 创建数据库初始化SQL（可选）
├── Step 5  ── 创建前端页面
├── Step 6  ── 创建后端API
├── Step 7  ── 更新数据库加载逻辑（可选）
├── Step 8  ── 初始化数据库权限
├── Step 9  ── 测试验证
└── Step 10 ── 更新文档
```

---

## 2. 详细开发流程

> 以下以「设备管理」模块为例进行完整演示，该模块包含：
> - 二级可点击菜单：设备台账
> - 二级分组菜单（设备巡检），下设两个三级菜单：巡检记录、巡检计划

### 2.1 确定模块结构

在开始编码前，先规划好模块的层级结构：

```
设备管理 (equipment)          ← 一级菜单 ID
├── 设备台账 (equipment-ledger)   ← 二级可点击菜单
│   └── /home/equipment/ledger    ← 页面路径
└── 设备巡检 (equipment-inspection) ← 二级分组标题
    ├── 巡检记录 (inspection-records) ← 三级菜单
    │   └── /home/equipment/inspection/records
    └── 巡检计划 (inspection-plan)    ← 三级菜单
        └── /home/equipment/inspection/plan
```

**关键信息记录**：

| 字段 | 值 |
|------|------|
| 一级菜单 ID | `equipment` |
| 一级菜单名称 | 设备管理 |
| 一级菜单图标 | `🏭` |
| 第一个二级菜单 ID | `equipment-ledger` |
| 第二个二级菜单 ID | `equipment-inspection` |
| 三级菜单 ID 1 | `inspection-records` |
| 三级菜单 ID 2 | `inspection-plan` |

---

### 2.2 添加一级菜单配置

**文件**：`app/components/main-layout.tsx`

需要修改两个地方：

#### 2.2.1 添加一级菜单到顶部导航

找到 `allTopMenus` 数组，添加新的一级菜单：

```typescript
// 原始代码
const allTopMenus = [
  { id: "smartops", label: "智能运维", icon: "🤖" },
  { id: "system", label: "系统管理", icon: "⚙️" },
]

// 修改为
const allTopMenus = [
  { id: "smartops", label: "智能运维", icon: "🤖" },
  { id: "equipment", label: "设备管理", icon: "🏭" },  // ← 新增
  { id: "system", label: "系统管理", icon: "⚙️" },
]
```

#### 2.2.2 更新侧边栏菜单匹配逻辑

找到 `sidebarMenus` 的 `useMemo` 中的 `activeMenuId` 判断，添加新的路径匹配：

```typescript
// 原始代码
const activeMenuId = pathname.startsWith('/home/system')
  ? 'system'
  : pathname.startsWith('/home/smartops')
  ? 'smartops'
  : topMenus[0]?.id || 'smartops'

// 修改为
const activeMenuId = pathname.startsWith('/home/system')
  ? 'system'
  : pathname.startsWith('/home/smartops')
  ? 'smartops'
  : pathname.startsWith('/home/equipment')    // ← 新增
  ? 'equipment'
  : topMenus[0]?.id || 'smartops'
```

#### 2.2.3 更新顶部菜单高亮逻辑

找到 `activeTopMenu` 的计算逻辑，进行同样修改：

```typescript
// 原始代码
const activeTopMenu = pathname.startsWith('/home/system')
  ? 'system'
  : pathname.startsWith('/home/smartops')
  ? 'smartops'
  : topMenus[0]?.id || ''

// 修改为
const activeTopMenu = pathname.startsWith('/home/system')
  ? 'system'
  : pathname.startsWith('/home/smartops')
  ? 'smartops'
  : pathname.startsWith('/home/equipment')    // ← 新增
  ? 'equipment'
  : topMenus[0]?.id || ''
```

---

### 2.3 添加静态权限配置

**文件**：`app/config/permissions.ts`

#### 2.3.1 定义新模块的权限配置数组

在文件末尾添加新的权限配置数组：

```typescript
// ============================================================
// 设备管理菜单权限配置
// ============================================================
export const equipmentPermissions: ModulePermission[] = [
  {
    moduleId: "equipment-ledger",       // 唯一ID（必须与数据库一致）
    moduleName: "设备台账",              // 显示名称
    icon: "📋",                         // emoji图标
    path: "/home/equipment/ledger",    // 页面路径
    menuType: "sidebar",               // 菜单类型
    parentId: "equipment",             // 父菜单ID（一级菜单ID）
    requiredRoles: ["操作者", "维护者", "检测者", "管理者"], // 允许访问的角色
  },
  {
    moduleId: "equipment-inspection",   // 分组标题ID
    moduleName: "设备巡检",             // 显示名称
    icon: "🔍",                         // emoji图标
    menuType: "sidebar",               // 菜单类型
    parentId: "equipment",             // 父菜单ID（一级菜单ID）
    requiredRoles: ["维护者", "检测者", "管理者"],
    // ⚠️ 注意：分组标题没有 path
    children: [                         // 子菜单数组
      {
        moduleId: "inspection-records", // 三级菜单ID
        moduleName: "巡检记录",          // 显示名称
        icon: "📝",                     // emoji图标
        path: "/home/equipment/inspection/records", // 页面路径
        menuType: "submenu",           // 菜单类型
        parentId: "equipment-inspection", // 父菜单ID（二级分组ID）
        requiredRoles: ["维护者", "检测者", "管理者"],
      },
      {
        moduleId: "inspection-plan",
        moduleName: "巡检计划",
        icon: "📅",
        path: "/home/equipment/inspection/plan",
        menuType: "submenu",
        parentId: "equipment-inspection",
        requiredRoles: ["维护者", "管理者"], // 比巡检记录少了检测者
      },
    ],
  },
]
```

#### 2.3.2 注册到 menuPermissions

找到 `menuPermissions` 对象，添加新的一级菜单分组：

```typescript
// 原始代码
export const menuPermissions: Record<string, ModulePermission[]> = {
  smartops: smartopsPermissions,
  system: modulePermissions,
}

// 修改为
export const menuPermissions: Record<string, ModulePermission[]> = {
  smartops: smartopsPermissions,
  equipment: equipmentPermissions,  // ← 新增
  system: modulePermissions,
}
```

---

### 2.4 创建数据库初始化SQL

**文件**：`schema-{模块名}.sql`（例如 `schema-equipment.sql`）

如果新模块需要独立的数据库表，或需要在 `menu_permissions` 表中初始化权限记录，创建此文件：

```sql
-- ============================================================
-- 设备管理模块权限数据初始化
-- ============================================================

-- 设备台账 - 直接可点击的二级菜单
INSERT OR IGNORE INTO menu_permissions
  (moduleId, modulePath, menuType, parentId, requiredRoles)
VALUES
  ('equipment-ledger', '/home/equipment/ledger', 'sidebar', 'equipment',
   '["操作者","维护者","检测者","管理者"]');

-- 设备巡检 - 分组标题（modulePath 为 NULL）
INSERT OR IGNORE INTO menu_permissions
  (moduleId, modulePath, menuType, parentId, requiredRoles)
VALUES
  ('equipment-inspection', NULL, 'sidebar', 'equipment',
   '["维护者","检测者","管理者"]');

-- 巡检记录 - 三级菜单
INSERT OR IGNORE INTO menu_permissions
  (moduleId, modulePath, menuType, parentId, requiredRoles)
VALUES
  ('inspection-records', '/home/equipment/inspection/records', 'submenu',
   'equipment-inspection', '["维护者","检测者","管理者"]');

-- 巡检计划 - 三级菜单
INSERT OR IGNORE INTO menu_permissions
  (moduleId, modulePath, menuType, parentId, requiredRoles)
VALUES
  ('inspection-plan', '/home/equipment/inspection/plan', 'submenu',
   'equipment-inspection', '["维护者","管理者"]');
```

**关键说明**：
- `INSERT OR IGNORE`：如果记录已存在则跳过，避免重复插入
- `modulePath` 为 `NULL`：表示这是分组标题，不可直接导航
- `requiredRoles`：JSON 数组格式，必须与静态配置中的 `requiredRoles` 一致

---

### 2.5 创建前端页面

#### 2.5.1 页面目录结构

```
app/home/{一级菜单ID}/{二级菜单ID}/page.tsx
app/home/{一级菜单ID}/{二级菜单ID}/{三级菜单ID}/page.tsx
```

示例：

```
app/home/equipment/ledger/page.tsx                              ← 设备台账
app/home/equipment/inspection/records/page.tsx                  ← 巡检记录
app/home/equipment/inspection/plan/page.tsx                    ← 巡检计划
```

#### 2.5.2 页面代码模板

```typescript
"use client"

/**
 * {页面名称}
 *
 * 功能说明：
 * - {描述页面的主要功能}
 * - {描述菜单类型（二级可点击 / 三级菜单）}
 *
 * 页面用途：{描述页面用途}
 */

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { MainLayout } from "@/app/components/main-layout"
import { usePermissionCheck } from "@/app/hooks/usePermission"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Plus, Search, RotateCcw, Settings } from "lucide-react"

export default function {ModuleName}Page() {
  const router = useRouter()
  const { isChecking, hasPermission } = usePermissionCheck()

  // ========== 权限检查（必须在所有hooks之后）==========

  if (isChecking) {
    return (
      <MainLayout>
        <div className="h-full flex items-center justify-center">
          <div className="text-lg">检查权限中...</div>
        </div>
      </MainLayout>
    )
  }

  if (!hasPermission) {
    return (
      <MainLayout>
        <div className="h-full flex items-center justify-center">
          <div className="text-center">
            <div className="text-lg font-medium">无权限访问</div>
            <p className="text-muted-foreground">您没有权限访问此页面</p>
          </div>
        </div>
      </MainLayout>
    )
  }

  // ========== 业务逻辑 ==========

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              {/* <图标组件 className="h-6 w-6 text-blue-600 dark:text-blue-400" /> */}
            </div>
            <div>
              <h1 className="text-2xl font-bold">{页面标题}</h1>
              <p className="text-sm text-muted-foreground">
                {描述信息}
              </p>
            </div>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            新增
          </Button>
        </div>

        {/* 说明卡片 */}
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base">模块说明</CardTitle>
            <CardDescription>菜单结构说明</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
              <li>
                <strong>菜单类型：</strong>{二级可点击菜单 / 三级菜单}
              </li>
              <li>
                <strong>模块ID：</strong>
                <code className="px-1 py-0.5 bg-muted rounded text-xs ml-1">{moduleId}</code>
              </li>
              <li>
                <strong>页面路径：</strong>
                <code className="px-1 py-0.5 bg-muted rounded text-xs ml-1">{path}</code>
              </li>
              <li>
                <strong>允许角色：</strong>{allowedRoles}
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* 搜索区域 */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground whitespace-nowrap">搜索条件</span>
                <Input placeholder="请输入..." className="w-48" />
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <Button variant="outline" className="gap-2">
                  <Search className="h-4 w-4" />
                  搜索
                </Button>
                <Button variant="outline" className="gap-2">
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
                  <TableHead className="font-semibold">ID</TableHead>
                  <TableHead className="font-semibold">名称</TableHead>
                  <TableHead className="font-semibold">状态</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Settings className="h-12 w-12 opacity-20" />
                      <p>暂无数据</p>
                    </div>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
```

#### 2.5.3 关键注意事项

1. **权限检查必须放在所有 hooks 之后**：
   ```typescript
   // ✓ 正确：权限检查在最后
   const [data, setData] = useState(...)
   if (isChecking) { ... }
   if (!hasPermission) { ... }

   // ✗ 错误：条件返回不能在 hooks 之前
   if (!hasPermission) { return ... }  // 必须在 hooks 之后！
   const [data, setData] = useState(...)  // hooks 必须在前面
   ```

2. **必须用 MainLayout 包裹**：所有 `/home/` 下的页面都必须用 `MainLayout` 包裹

3. **模块说明卡片**：建议保留，用于清晰展示模块的配置信息

---

### 2.6 创建后端API

#### 2.6.1 API文件结构

```
app/api/{模块名}/route.ts          ← GET/POST
app/api/{模块名}/{id}/route.ts     ← GET/PUT/DELETE 单个
```

示例：

```
app/api/equipment/route.ts         ← 设备管理 API（列表+新增）
```

#### 2.6.2 API代码模板

```typescript
/**
 * {模块名称} API
 * GET: 获取列表
 * POST: 新增
 *
 * 本API演示新模块的标准写法
 * 包含完整的权限检查流程
 */

import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

// ============================================================
// 工具函数：检查用户是否有权限访问指定模块
// ============================================================
function checkModulePermission(role: string, moduleId: string): boolean {
  // 管理者拥有所有权限
  if (role === '管理者') return true

  const db = getDb()
  const row = db.prepare(
    'SELECT requiredRoles FROM menu_permissions WHERE moduleId = ?'
  ).get(moduleId) as { requiredRoles: string } | undefined

  if (!row) return false
  const roles = JSON.parse(row.requiredRoles) as string[]
  return roles.includes(role)
}

// ============================================================
// 工具函数：验证请求是否合法
// ============================================================
interface AuthResult {
  success: false
  error: string
  code: string
  status: number
}

interface AuthSuccess {
  success: true
  payload: {
    userId: number
    userName: string
    role: string
  }
}

type AuthCheckResult = AuthResult | AuthSuccess

async function verifyRequest(request: NextRequest): Promise<AuthCheckResult> {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)

  if (!token) {
    return {
      success: false,
      error: '未登录',
      code: 'UNAUTHORIZED',
      status: 401
    }
  }

  try {
    const payload = verifyToken(token)
    return {
      success: true,
      payload: {
        userId: payload.userId,
        userName: payload.userName,
        role: payload.role
      }
    }
  } catch {
    return {
      success: false,
      error: 'Token无效或已过期',
      code: 'TOKEN_INVALID',
      status: 401
    }
  }
}

// ============================================================
// GET: 获取列表
// ============================================================
export async function GET(request: NextRequest) {
  try {
    // 1. 验证请求
    const auth = await verifyRequest(request)
    if (!auth.success) {
      return NextResponse.json(
        { success: false, error: auth.error, code: auth.code },
        { status: auth.status }
      )
    }

    // 2. 检查模块权限
    // ⚠️ 注意：moduleId 必须与 permissions.ts 中定义的 moduleId 一致
    if (!checkModulePermission(auth.payload.role, '{moduleId}')) {
      return NextResponse.json(
        { success: false, error: '无权限访问', code: 'FORBIDDEN' },
        { status: 403 }
      )
    }

    // 3. 获取查询参数
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const pageSize = parseInt(searchParams.get('pageSize') || '10', 10)

    // 4. 查询数据
    // 如果需要查询新表，使用 db.prepare('SELECT ...').all()
    const db = getDb()
    const data = db.prepare('SELECT * FROM {table} ORDER BY id LIMIT ? OFFSET ?')
      .all(pageSize, (page - 1) * pageSize)

    const total = db.prepare('SELECT COUNT(*) as count FROM {table}').get() as { count: number }

    return NextResponse.json({
      success: true,
      data: {
        list: data,
        pagination: {
          page,
          pageSize,
          total: total.count,
          totalPages: Math.ceil(total.count / pageSize)
        }
      },
      message: '获取成功'
    })

  } catch (error) {
    console.error('获取列表失败:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误', code: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}

// ============================================================
// POST: 新增
// ============================================================
export async function POST(request: NextRequest) {
  try {
    // 1. 验证请求
    const auth = await verifyRequest(request)
    if (!auth.success) {
      return NextResponse.json(
        { success: false, error: auth.error, code: auth.code },
        { status: auth.status }
      )
    }

    // 2. 检查模块权限
    if (!checkModulePermission(auth.payload.role, '{moduleId}')) {
      return NextResponse.json(
        { success: false, error: '无权限访问', code: 'FORBIDDEN' },
        { status: 403 }
      )
    }

    // 3. 解析请求体
    const body = await request.json()
    const { field1, field2 } = body

    // 4. 验证必填参数
    if (!field1) {
      return NextResponse.json(
        { success: false, error: '缺少必填参数', code: 'MISSING_PARAMS' },
        { status: 400 }
      )
    }

    // 5. 保存数据
    const db = getDb()
    const result = db.prepare(
      'INSERT INTO {table} (field1, field2) VALUES (?, ?)'
    ).run(field1, field2)

    return NextResponse.json({
      success: true,
      data: { id: result.lastInsertRowid },
      message: '创建成功'
    }, { status: 201 })

  } catch (error) {
    console.error('创建失败:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误', code: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}
```

---

### 2.7 更新数据库加载逻辑（可选）

**文件**：`app/lib/db.ts`

如果创建了独立的 `schema-{模块名}.sql` 文件，需要在 `initializeSchema()` 中加载：

```typescript
function initializeSchema(): void {
  try {
    // 加载主Schema文件
    const schemaPath = join(process.cwd(), 'schema.sql')
    const schema = readFileSync(schemaPath, 'utf-8')
    dbInstance!.exec(schema)

    // 加载{模块名}模块Schema（如果存在）
    const moduleSchemaPath = join(process.cwd(), 'schema-{模块名}.sql')
    if (existsSync(moduleSchemaPath)) {
      const moduleSchema = readFileSync(moduleSchemaPath, 'utf-8')
      dbInstance!.exec(moduleSchema)
      console.log('{模块名}模块Schema初始化完成')
    }

    console.log('数据库Schema初始化完成')
  } catch (error) {
    console.error('数据库Schema初始化失败:', error)
    throw error
  }
}
```

**注意**：需要导入 `existsSync`：

```typescript
import { readFileSync, existsSync } from 'fs'
```

---

### 2.8 初始化数据库权限

#### 2.8.1 创建初始化脚本（推荐）

**文件**：`scripts/init-{模块名}-permissions.ts`

```typescript
/**
 * 初始化{模块名}模块权限数据
 *
 * 使用方式：
 * npx tsx scripts/init-{模块名}-permissions.ts
 */

import { getDb } from '../app/lib/db'

function initPermissions() {
  const db = getDb()

  const permissions = [
    {
      moduleId: '{moduleId1}',
      modulePath: '{/path/to/page}',
      menuType: 'sidebar',
      parentId: '{parentId}',
      requiredRoles: JSON.stringify(['角色1', '角色2']),
    },
    // ... 更多权限记录
  ]

  const stmt = db.prepare(`
    INSERT OR IGNORE INTO menu_permissions
    (moduleId, modulePath, menuType, parentId, requiredRoles)
    VALUES (?, ?, ?, ?, ?)
  `)

  for (const perm of permissions) {
    stmt.run(perm.moduleId, perm.modulePath, perm.menuType, perm.parentId, perm.requiredRoles)
    console.log(`✓ 已添加: ${perm.moduleId}`)
  }

  console.log('\n{模块名}模块权限初始化完成！')
}

initPermissions()
```

#### 2.8.2 添加 npm 脚本

**文件**：`package.json`

```json
{
  "scripts": {
    "init-{模块名}": "tsx scripts/init-{模块名}-permissions.ts"
  }
}
```

#### 2.8.3 运行初始化

```bash
npm run init-{模块名}
```

---

### 2.9 测试验证

#### 2.9.1 启动开发服务器

```bash
npm run dev
```

#### 2.9.2 验证清单

| 序号 | 验证项 | 预期结果 |
|------|--------|----------|
| 1 | 顶部导航显示新一级菜单 | 能看到新增的一级菜单标签 |
| 2 | 点击一级菜单，侧边栏显示二级菜单 | 二级菜单正确显示 |
| 3 | 有三级菜单的二级菜单显示为分组标题 | 分组标题不可点击，只有展开箭头 |
| 4 | 点击可点击的二级菜单，进入对应页面 | 页面正常加载 |
| 5 | 点击三级菜单，进入对应页面 | 页面正常加载 |
| 6 | 使用无权限角色登录 | 对应菜单不显示 |
| 7 | 进入角色权限配置页面 | 能看到新模块的配置项 |
| 8 | 修改模块权限并保存 | 权限生效 |

---

### 2.10 更新文档

开发完成后，请更新以下文档：

1. **`docs/project-overview.md`**：在「已完成模块」章节添加新模块说明
2. **`docs/dev-logs/YYYY-MM-DD-{功能}.md`**：记录本次开发日志

---

## 3. 新模块清单检查表

在开始新模块开发前，请确认以下信息：

```markdown
## 新模块开发清单

### 基本信息
- [ ] 模块名称：
- [ ] 一级菜单 ID：
- [ ] 一级菜单图标：

### 二级菜单（可点击型）
- [ ] 模块 ID：
- [ ] 页面路径：
- [ ] 允许角色：
- [ ] API 路由：

### 二级菜单（分组型）
- [ ] 模块 ID：
- [ ] 允许角色：

### 三级菜单 1
- [ ] 模块 ID：
- [ ] 页面路径：
- [ ] 允许角色：

### 三级菜单 2
- [ ] 模块 ID：
- [ ] 页面路径：
- [ ] 允许角色：

### 数据库（可选）
- [ ] 是否需要新表：
- [ ] 表名：
- [ ] 字段定义：
```

---

## 4. 常见问题

### Q1: 为什么新模块在侧边栏不显示？

可能原因：
1. 数据库 `menu_permissions` 表中没有对应记录 → 运行初始化脚本
2. `permissions.ts` 中 `moduleId` 与数据库中不一致 → 检查两边是否匹配
3. 当前用户角色不在 `requiredRoles` 中 → 切换到有权限的角色测试

### Q2: 分组标题为什么可以点击？

检查 `app/config/permissions.ts` 中该模块的配置：
- 分组标题的 `path` 必须是 `null` 或不设置
- 可点击菜单必须有 `path` 属性

### Q3: 如何让某个角色只能看到部分三级菜单？

在 `permissions.ts` 和数据库 `menu_permissions` 表中，为不同三级菜单设置不同的 `requiredRoles` 数组。

### Q4: API 权限检查失败怎么办？

1. 确认 `checkModulePermission` 函数中使用的 `moduleId` 与 `permissions.ts` 中一致
2. 确认数据库 `menu_permissions` 表中有对应记录
3. 检查 `requiredRoles` JSON 数组格式是否正确

---

## 5. 示例模块文件清单

「设备管理」示例模块创建的文件：

```
machine_monitor_system/
├── app/
│   ├── components/
│   │   └── main-layout.tsx              ← 修改：添加一级菜单
│   ├── config/
│   │   └── permissions.ts                ← 修改：添加静态配置
│   ├── home/
│   │   └── equipment/                    ← 新增目录
│   │       ├── ledger/
│   │       │   └── page.tsx             ← 新增：设备台账页面
│   │       └── inspection/
│   │           ├── records/
│   │           │   └── page.tsx         ← 新增：巡检记录页面
│   │           └── plan/
│   │               └── page.tsx         ← 新增：巡检计划页面
│   └── api/
│       └── equipment/
│           └── route.ts                 ← 新增：设备管理API
├── scripts/
│   └── init-equipment-permissions.ts    ← 新增：权限初始化脚本
├── schema-equipment.sql                 ← 新增：数据库SQL
└── package.json                         ← 修改：添加npm脚本
```

---

## 6. 参考资料

- [项目全景文档](./project-overview.md) — 了解项目整体架构
- [CLAUDE.md](../CLAUDE.md) — 开发规范速查
- [权限配置详解](../app/config/permissions.ts) — 权限配置详细说明
- [菜单API实现](../app/api/menu/route.ts) — 动态菜单构建逻辑
