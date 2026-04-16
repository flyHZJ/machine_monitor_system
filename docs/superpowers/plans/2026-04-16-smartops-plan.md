# 智能运维模块实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**目标：** 实现智能运维模块，包含运维配置、运维推送、全表搜索填写/历史记录、备件领用/记录，共8个页面及对应后端API

**架构：** 采用模块化开发，每个子模块独立包含前端页面和后端API。数据库使用增量Schema（schema-offline.sql），通过自动合并机制加载。前端使用shadcn/ui组件，支持light/dark主题。

**技术栈：** Next.js 16.2.3 + React 19.2.4 + TypeScript 5 + Tailwind CSS v4 + shadcn/ui + SQLite + better-sqlite3

---

## 文件结构

```
machine_monitor_system/
├── schema-offline.sql                              # 新建：智能运维模块数据库Schema
├── app/
│   └── api/offline/
│       ├── parts/route.ts                          # 部件API
│       ├── parts/[id]/route.ts                     # 部件详情API
│       ├── config-items/route.ts                   # 配置项目API
│       ├── config-items/[id]/route.ts              # 配置项目详情API
│       ├── strategies/route.ts                     # 运维策略API
│       ├── strategies/[id]/route.ts                 # 运维策略详情API
│       ├── spare-parts/route.ts                    # 备件API
│       ├── spare-parts/[id]/route.ts               # 备件详情API
│       ├── records/route.ts                        # 运维记录API
│       ├── spare-records/route.ts                   # 备件领用记录API
│       └── push/route.ts                           # 推送列表API
├── app/home/smartops/
│   ├── config/page.tsx                             # 新建：运维配置（4个Tab）
│   ├── push/
│   │   ├── operator/page.tsx                      # 新建：操作者推送
│   │   ├── maintainer/page.tsx                   # 新建：维护者推送
│   │   └── inspector/page.tsx                      # 新建：检测者推送
│   ├── search-fill/page.tsx                       # 更新：全表搜索填写
│   ├── history/page.tsx                           # 更新：全表历史记录
│   ├── inventory/page.tsx                          # 更新：备件领用
│   └── in-out/page.tsx                             # 更新：领用记录
└── docs/superpowers/plans/2026-04-16-smartops-plan.md  # 本计划
```

---

## 第一阶段：数据库Schema

### Task 1: 创建 schema-offline.sql

**Files:**
- Create: `schema-offline.sql`

- [ ] **Step 1: 创建 schema-offline.sql 文件**

```sql
-- ============================================
-- 智能运维模块数据库Schema
-- 包含：部件信息、配置项目、运维策略、备件、运维记录、领用记录
-- ============================================

-- 部件信息表
CREATE TABLE IF NOT EXISTS offline_parts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partName TEXT NOT NULL UNIQUE,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 配置项目表（基本信息 + 运维信息）
CREATE TABLE IF NOT EXISTS offline_config_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partId INTEGER NOT NULL,
  itemName TEXT NOT NULL,
  dataType TEXT NOT NULL CHECK(dataType IN ('数字量', '字符串', '布尔量')),
  dataUnit TEXT,
  initialValue TEXT,
  remark TEXT,
  category TEXT NOT NULL CHECK(category IN ('basic', 'maintenance')),
  operationRole TEXT CHECK(operationRole IN ('操作者', '维护者', '检测者', '管理者')),
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (partId) REFERENCES offline_parts(id) ON DELETE CASCADE
);

-- 运维策略表（数字量阈值区间策略 + 布尔量双状态策略）
CREATE TABLE IF NOT EXISTS offline_maintenance_strategy (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  configItemId INTEGER NOT NULL,
  strategyType TEXT NOT NULL CHECK(strategyType IN ('threshold', 'boolean')),
  threshold REAL,              -- 数字量阈值（strategyType=threshold时使用）
  trueFrequencyDays INTEGER,  -- 布尔量为true时的检查频次
  falseFrequencyDays INTEGER,  -- 布尔量为false时的检查频次
  frequencyDays INTEGER,       -- 数字量检查频次（strategyType=threshold时使用）
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (configItemId) REFERENCES offline_config_items(id) ON DELETE CASCADE
);

-- 备件信息表
CREATE TABLE IF NOT EXISTS offline_spare_parts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partId INTEGER NOT NULL,
  itemName TEXT NOT NULL,
  model TEXT,
  spec TEXT,
  brand TEXT,
  quantity INTEGER DEFAULT 0,
  price REAL DEFAULT 0,
  cycleDays INTEGER DEFAULT 0,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (partId) REFERENCES offline_parts(id) ON DELETE CASCADE
);

-- 运维数据记录表
CREATE TABLE IF NOT EXISTS offline_data_record (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partId INTEGER NOT NULL,
  itemId INTEGER NOT NULL,
  recordValue TEXT NOT NULL,
  recordTime DATETIME DEFAULT CURRENT_TIMESTAMP,
  recordUserId INTEGER NOT NULL,
  recordUserName TEXT NOT NULL,
  recordDepartment TEXT NOT NULL,
  operationRole TEXT NOT NULL,
  remark TEXT,
  FOREIGN KEY (partId) REFERENCES offline_parts(id) ON DELETE CASCADE,
  FOREIGN KEY (itemId) REFERENCES offline_config_items(id) ON DELETE CASCADE,
  FOREIGN KEY (recordUserId) REFERENCES user_info(id)
);

-- 备件领用记录表
CREATE TABLE IF NOT EXISTS offline_spare_record (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partId INTEGER NOT NULL,
  spareId INTEGER NOT NULL,
  recordTime DATETIME DEFAULT CURRENT_TIMESTAMP,
  recordUserId INTEGER NOT NULL,
  recordUserName TEXT NOT NULL,
  recordDepartment TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  FOREIGN KEY (partId) REFERENCES offline_parts(id) ON DELETE CASCADE,
  FOREIGN KEY (spareId) REFERENCES offline_spare_parts(id) ON DELETE CASCADE,
  FOREIGN KEY (recordUserId) REFERENCES user_info(id)
);

-- 创建索引以优化查询性能
CREATE INDEX IF NOT EXISTS idx_config_items_partId ON offline_config_items(partId);
CREATE INDEX IF NOT EXISTS idx_config_items_category ON offline_config_items(category);
CREATE INDEX IF NOT EXISTS idx_config_items_role ON offline_config_items(operationRole);
CREATE INDEX IF NOT EXISTS idx_strategy_configItemId ON offline_maintenance_strategy(configItemId);
CREATE INDEX IF NOT EXISTS idx_records_partId ON offline_data_record(partId);
CREATE INDEX IF NOT EXISTS idx_records_itemId ON offline_data_record(itemId);
CREATE INDEX IF NOT EXISTS idx_records_time ON offline_data_record(recordTime);
CREATE INDEX IF NOT EXISTS idx_spare_records_partId ON offline_spare_record(partId);
CREATE INDEX IF NOT EXISTS idx_spare_records_time ON offline_spare_record(recordTime);
```

- [ ] **Step 2: 运行数据库合并脚本验证**

Run: `npm run consolidate`
Expected: 生成或更新 schema-all.sql

---

## 第二阶段：后端API

### Task 2: 创建部件API `/api/offline/parts`

**Files:**
- Create: `app/api/offline/parts/route.ts`
- Create: `app/api/offline/parts/[id]/route.ts`

- [ ] **Step 1: 创建部件列表API**

Create `app/api/offline/parts/route.ts`:

```typescript
/**
 * 部件管理 API
 * GET: 获取部件列表
 * POST: 新增部件
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) {
    return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  }
  try {
    const payload = verifyToken(token)
    return { success: true, payload }
  } catch {
    return { success: false, error: 'Token无效', code: 'TOKEN_INVALID', status: 401 }
  }
}

export async function GET(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const db = getDb()
    const parts = db.prepare('SELECT * FROM offline_parts ORDER BY id DESC').all()
    return NextResponse.json({ success: true, data: parts, message: '获取成功' })
  } catch (error) {
    console.error('获取部件列表失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const { partName } = body
    if (!partName) {
      return NextResponse.json({ success: false, error: '部件名称不能为空', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()
    // 检查是否已存在
    const existing = db.prepare('SELECT id FROM offline_parts WHERE partName = ?').get(partName)
    if (existing) {
      return NextResponse.json({ success: false, error: '部件已存在', code: 'DUPLICATE' }, { status: 400 })
    }

    const result = db.prepare('INSERT INTO offline_parts (partName) VALUES (?)').run(partName)
    return NextResponse.json({
      success: true,
      data: { id: result.lastInsertRowid, partName },
      message: '创建成功'
    }, { status: 201 })
  } catch (error) {
    console.error('创建部件失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}
```

- [ ] **Step 2: 创建部件详情API**

Create `app/api/offline/parts/[id]/route.ts`:

```typescript
/**
 * 部件详情 API
 * GET: 获取部件详情（含配置项目和备件）
 * PUT: 更新部件
 * DELETE: 删除部件
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) {
    return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  }
  try {
    const payload = verifyToken(token)
    return { success: true, payload }
  } catch {
    return { success: false, error: 'Token无效', code: 'TOKEN_INVALID', status: 401 }
  }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const db = getDb()
    const part = db.prepare('SELECT * FROM offline_parts WHERE id = ?').get(Number(id))
    if (!part) {
      return NextResponse.json({ success: false, error: '部件不存在', code: 'NOT_FOUND' }, { status: 404 })
    }

    // 获取基本信息项目
    const basicItems = db.prepare('SELECT * FROM offline_config_items WHERE partId = ? AND category = ?').all(Number(id), 'basic')
    // 获取运维信息项目
    const maintenanceItems = db.prepare(`
      SELECT ci.*, ms.strategyType, ms.threshold, ms.frequencyDays, ms.trueFrequencyDays, ms.falseFrequencyDays
      FROM offline_config_items ci
      LEFT JOIN offline_maintenance_strategy ms ON ci.id = ms.configItemId
      WHERE ci.partId = ? AND ci.category = ?
    `).all(Number(id), 'maintenance')
    // 获取备件信息
    const spareParts = db.prepare('SELECT * FROM offline_spare_parts WHERE partId = ?').all(Number(id))

    return NextResponse.json({
      success: true,
      data: { ...part, basicItems, maintenanceItems, spareParts },
      message: '获取成功'
    })
  } catch (error) {
    console.error('获取部件详情失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const { partName } = body
    if (!partName) {
      return NextResponse.json({ success: false, error: '部件名称不能为空', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()
    db.prepare('UPDATE offline_parts SET partName = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?').run(partName, Number(id))
    return NextResponse.json({ success: true, message: '更新成功' })
  } catch (error) {
    console.error('更新部件失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const db = getDb()
    db.prepare('DELETE FROM offline_parts WHERE id = ?').run(Number(id))
    return NextResponse.json({ success: true, message: '删除成功' })
  } catch (error) {
    console.error('删除部件失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}
```

- [ ] **Step 3: 提交**

```bash
git add app/api/offline/parts/route.ts app/api/offline/parts/[id]/route.ts schema-offline.sql
git commit -m "feat(offline): add parts API and schema-offline.sql"
```

---

### Task 3: 创建配置项目API `/api/offline/config-items`

**Files:**
- Create: `app/api/offline/config-items/route.ts`
- Create: `app/api/offline/config-items/[id]/route.ts`

- [ ] **Step 1: 创建配置项目API**

Create `app/api/offline/config-items/route.ts`:

```typescript
/**
 * 配置项目 API
 * GET: 获取配置项目列表（可选按partId筛选）
 * POST: 新增配置项目
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  try {
    const payload = verifyToken(token)
    return { success: true, payload }
  } catch {
    return { success: false, error: 'Token无效', code: 'TOKEN_INVALID', status: 401 }
  }
}

export async function GET(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const { searchParams } = new URL(request.url)
    const partId = searchParams.get('partId')
    const category = searchParams.get('category')

    const db = getDb()
    let sql = 'SELECT * FROM offline_config_items WHERE 1=1'
    const params: any[] = []

    if (partId) {
      sql += ' AND partId = ?'
      params.push(Number(partId))
    }
    if (category) {
      sql += ' AND category = ?'
      params.push(category)
    }

    sql += ' ORDER BY id DESC'
    const items = db.prepare(sql).all(...params)
    return NextResponse.json({ success: true, data: items, message: '获取成功' })
  } catch (error) {
    console.error('获取配置项目失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const { partId, itemName, dataType, dataUnit, initialValue, remark, category, operationRole } = body

    if (!partId || !itemName || !dataType || !category) {
      return NextResponse.json({ success: false, error: '缺少必填参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()
    const result = db.prepare(`
      INSERT INTO offline_config_items (partId, itemName, dataType, dataUnit, initialValue, remark, category, operationRole)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(partId, itemName, dataType, dataUnit || null, initialValue || null, remark || null, category, operationRole || null)

    return NextResponse.json({
      success: true,
      data: { id: result.lastInsertRowid },
      message: '创建成功'
    }, { status: 201 })
  } catch (error) {
    console.error('创建配置项目失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}
```

- [ ] **Step 2: 创建配置项目详情API**

Create `app/api/offline/config-items/[id]/route.ts`:

```typescript
/**
 * 配置项目详情 API
 * PUT: 更新配置项目
 * DELETE: 删除配置项目
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  try {
    const payload = verifyToken(token)
    return { success: true, payload }
  } catch {
    return { success: false, error: 'Token无效', code: 'TOKEN_INVALID', status: 401 }
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const { itemName, dataType, dataUnit, initialValue, remark, operationRole } = body

    const db = getDb()
    db.prepare(`
      UPDATE offline_config_items
      SET itemName = ?, dataType = ?, dataUnit = ?, initialValue = ?, remark = ?, operationRole = ?, updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(itemName, dataType, dataUnit, initialValue, remark, operationRole, Number(id))

    return NextResponse.json({ success: true, message: '更新成功' })
  } catch (error) {
    console.error('更新配置项目失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const db = getDb()
    db.prepare('DELETE FROM offline_config_items WHERE id = ?').run(Number(id))
    return NextResponse.json({ success: true, message: '删除成功' })
  } catch (error) {
    console.error('删除配置项目失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}
```

- [ ] **Step 3: 提交**

```bash
git add app/api/offline/config-items/route.ts app/api/offline/config-items/[id]/route.ts
git commit -m "feat(offline): add config-items API"
```

---

### Task 4: 创建运维策略API `/api/offline/strategies`

**Files:**
- Create: `app/api/offline/strategies/route.ts`
- Create: `app/api/offline/strategies/[id]/route.ts`

- [ ] **Step 1: 创建运维策略API**

Create `app/api/offline/strategies/route.ts`:

```typescript
/**
 * 运维策略 API
 * GET: 获取策略列表（按configItemId筛选）
 * POST: 新增策略
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  try {
    const payload = verifyToken(token)
    return { success: true, payload }
  } catch {
    return { success: false, error: 'Token无效', code: 'TOKEN_INVALID', status: 401 }
  }
}

export async function GET(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const { searchParams } = new URL(request.url)
    const configItemId = searchParams.get('configItemId')

    const db = getDb()
    if (configItemId) {
      const strategies = db.prepare('SELECT * FROM offline_maintenance_strategy WHERE configItemId = ?').all(Number(configItemId))
      return NextResponse.json({ success: true, data: strategies, message: '获取成功' })
    }

    return NextResponse.json({ success: false, error: '缺少configItemId参数', code: 'MISSING_PARAMS' }, { status: 400 })
  } catch (error) {
    console.error('获取运维策略失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const { configItemId, strategyType, threshold, frequencyDays, trueFrequencyDays, falseFrequencyDays } = body

    if (!configItemId || !strategyType) {
      return NextResponse.json({ success: false, error: '缺少必填参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()
    const result = db.prepare(`
      INSERT INTO offline_maintenance_strategy (configItemId, strategyType, threshold, frequencyDays, trueFrequencyDays, falseFrequencyDays)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(configItemId, strategyType, threshold || null, frequencyDays || null, trueFrequencyDays || null, falseFrequencyDays || null)

    return NextResponse.json({
      success: true,
      data: { id: result.lastInsertRowid },
      message: '创建成功'
    }, { status: 201 })
  } catch (error) {
    console.error('创建运维策略失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}
```

- [ ] **Step 2: 创建运维策略详情API**

Create `app/api/offline/strategies/[id]/route.ts`:

```typescript
/**
 * 运维策略详情 API
 * DELETE: 删除策略
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  try {
    const payload = verifyToken(token)
    return { success: true, payload }
  } catch {
    return { success: false, error: 'Token无效', code: 'TOKEN_INVALID', status: 401 }
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const db = getDb()
    db.prepare('DELETE FROM offline_maintenance_strategy WHERE id = ?').run(Number(id))
    return NextResponse.json({ success: true, message: '删除成功' })
  } catch (error) {
    console.error('删除运维策略失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}
```

- [ ] **Step 3: 提交**

```bash
git add app/api/offline/strategies/route.ts app/api/offline/strategies/[id]/route.ts
git commit -m "feat(offline): add strategies API"
```

---

### Task 5: 创建备件API `/api/offline/spare-parts`

**Files:**
- Create: `app/api/offline/spare-parts/route.ts`
- Create: `app/api/offline/spare-parts/[id]/route.ts`

- [ ] **Step 1: 创建备件API**

Create `app/api/offline/spare-parts/route.ts`:

```typescript
/**
 * 备件 API
 * GET: 获取备件列表（可选按partId筛选）
 * POST: 新增备件
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  try {
    const payload = verifyToken(token)
    return { success: true, payload }
  } catch {
    return { success: false, error: 'Token无效', code: 'TOKEN_INVALID', status: 401 }
  }
}

export async function GET(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const { searchParams } = new URL(request.url)
    const partId = searchParams.get('partId')

    const db = getDb()
    if (partId) {
      const spareParts = db.prepare('SELECT * FROM offline_spare_parts WHERE partId = ?').all(Number(partId))
      return NextResponse.json({ success: true, data: spareParts, message: '获取成功' })
    }

    const spareParts = db.prepare('SELECT * FROM offline_spare_parts ORDER BY id DESC').all()
    return NextResponse.json({ success: true, data: spareParts, message: '获取成功' })
  } catch (error) {
    console.error('获取备件列表失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const { partId, itemName, model, spec, brand, quantity, price, cycleDays } = body

    if (!partId || !itemName) {
      return NextResponse.json({ success: false, error: '缺少必填参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()
    const result = db.prepare(`
      INSERT INTO offline_spare_parts (partId, itemName, model, spec, brand, quantity, price, cycleDays)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(partId, itemName, model || null, spec || null, brand || null, quantity || 0, price || 0, cycleDays || 0)

    return NextResponse.json({
      success: true,
      data: { id: result.lastInsertRowid },
      message: '创建成功'
    }, { status: 201 })
  } catch (error) {
    console.error('创建备件失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}
```

- [ ] **Step 2: 创建备件详情API**

Create `app/api/offline/spare-parts/[id]/route.ts`:

```typescript
/**
 * 备件详情 API
 * PUT: 更新备件
 * DELETE: 删除备件
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  try {
    const payload = verifyToken(token)
    return { success: true, payload }
  } catch {
    return { success: false, error: 'Token无效', code: 'TOKEN_INVALID', status: 401 }
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const { itemName, model, spec, brand, quantity, price, cycleDays } = body

    const db = getDb()
    db.prepare(`
      UPDATE offline_spare_parts
      SET itemName = ?, model = ?, spec = ?, brand = ?, quantity = ?, price = ?, cycleDays = ?, updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(itemName, model, spec, brand, quantity, price, cycleDays, Number(id))

    return NextResponse.json({ success: true, message: '更新成功' })
  } catch (error) {
    console.error('更新备件失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const db = getDb()
    db.prepare('DELETE FROM offline_spare_parts WHERE id = ?').run(Number(id))
    return NextResponse.json({ success: true, message: '删除成功' })
  } catch (error) {
    console.error('删除备件失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}
```

- [ ] **Step 3: 提交**

```bash
git add app/api/offline/spare-parts/route.ts app/api/offline/spare-parts/[id]/route.ts
git commit -m "feat(offline): add spare-parts API"
```

---

### Task 6: 创建运维记录API `/api/offline/records`

**Files:**
- Create: `app/api/offline/records/route.ts`

- [ ] **Step 1: 创建运维记录API**

Create `app/api/offline/records/route.ts`:

```typescript
/**
 * 运维记录 API
 * GET: 获取运维记录列表（支持分页、筛选）
 * POST: 新增运维记录
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  try {
    const payload = verifyToken(token)
    return { success: true, payload }
  } catch {
    return { success: false, error: 'Token无效', code: 'TOKEN_INVALID', status: 401 }
  }
}

export async function GET(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const { searchParams } = new URL(request.url)
    const partName = searchParams.get('partName') || ''
    const itemName = searchParams.get('itemName') || ''
    const recordUser = searchParams.get('recordUser') || ''
    const department = searchParams.get('department') || ''
    const startDate = searchParams.get('startDate') || ''
    const endDate = searchParams.get('endDate') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '14')

    const db = getDb()
    let whereClause = '1=1'
    const params: any[] = []

    if (partName) {
      whereClause += ' AND p.partName LIKE ?'
      params.push(`%${partName}%`)
    }
    if (itemName) {
      whereClause += ' AND ci.itemName LIKE ?'
      params.push(`%${itemName}%`)
    }
    if (recordUser) {
      whereClause += ' AND r.recordUserName LIKE ?'
      params.push(`%${recordUser}%`)
    }
    if (department) {
      whereClause += ' AND r.recordDepartment LIKE ?'
      params.push(`%${department}%`)
    }
    if (startDate) {
      whereClause += ' AND r.recordTime >= ?'
      params.push(startDate)
    }
    if (endDate) {
      whereClause += ' AND r.recordTime <= ?'
      params.push(endDate)
    }

    // 获取总数
    const countSql = `
      SELECT COUNT(*) as total FROM offline_data_record r
      JOIN offline_parts p ON r.partId = p.id
      JOIN offline_config_items ci ON r.itemId = ci.id
      WHERE ${whereClause}
    `
    const countResult = db.prepare(countSql).get(...params) as { total: number }
    const total = countResult.total

    // 获取分页数据
    const offset = (page - 1) * pageSize
    const dataSql = `
      SELECT r.*, p.partName, ci.itemName, ci.dataUnit, ci.dataType
      FROM offline_data_record r
      JOIN offline_parts p ON r.partId = p.id
      JOIN offline_config_items ci ON r.itemId = ci.id
      WHERE ${whereClause}
      ORDER BY r.recordTime DESC
      LIMIT ? OFFSET ?
    `
    const records = db.prepare(dataSql).all(...params, pageSize, offset)

    return NextResponse.json({
      success: true,
      data: {
        list: records,
        pagination: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) }
      },
      message: '获取成功'
    })
  } catch (error) {
    console.error('获取运维记录失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const { partId, itemId, recordValue, recordUserId, recordUserName, recordDepartment, operationRole, remark } = body

    if (!partId || !itemId || !recordValue || !recordUserId) {
      return NextResponse.json({ success: false, error: '缺少必填参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()
    const result = db.prepare(`
      INSERT INTO offline_data_record (partId, itemId, recordValue, recordUserId, recordUserName, recordDepartment, operationRole, remark)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(partId, itemId, recordValue, recordUserId, recordUserName, recordDepartment, operationRole, remark || null)

    return NextResponse.json({
      success: true,
      data: { id: result.lastInsertRowid },
      message: '记录成功'
    }, { status: 201 })
  } catch (error) {
    console.error('创建运维记录失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}
```

- [ ] **Step 2: 提交**

```bash
git add app/api/offline/records/route.ts
git commit -m "feat(offline): add records API"
```

---

### Task 7: 创建备件领用记录API `/api/offline/spare-records`

**Files:**
- Create: `app/api/offline/spare-records/route.ts`

- [ ] **Step 1: 创建备件领用记录API**

Create `app/api/offline/spare-records/route.ts`:

```typescript
/**
 * 备件领用记录 API
 * GET: 获取备件领用记录列表（支持分页、筛选）
 * POST: 新增领用记录（自动扣减库存）
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  try {
    const payload = verifyToken(token)
    return { success: true, payload }
  } catch {
    return { success: false, error: 'Token无效', code: 'TOKEN_INVALID', status: 401 }
  }
}

export async function GET(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const { searchParams } = new URL(request.url)
    const partName = searchParams.get('partName') || ''
    const itemName = searchParams.get('itemName') || ''
    const recordUser = searchParams.get('recordUser') || ''
    const department = searchParams.get('department') || ''
    const startDate = searchParams.get('startDate') || ''
    const endDate = searchParams.get('endDate') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '14')

    const db = getDb()
    let whereClause = '1=1'
    const params: any[] = []

    if (partName) {
      whereClause += ' AND p.partName LIKE ?'
      params.push(`%${partName}%`)
    }
    if (itemName) {
      whereClause += ' AND sp.itemName LIKE ?'
      params.push(`%${itemName}%`)
    }
    if (recordUser) {
      whereClause += ' AND sr.recordUserName LIKE ?'
      params.push(`%${recordUser}%`)
    }
    if (department) {
      whereClause += ' AND sr.recordDepartment LIKE ?'
      params.push(`%${department}%`)
    }
    if (startDate) {
      whereClause += ' AND sr.recordTime >= ?'
      params.push(startDate)
    }
    if (endDate) {
      whereClause += ' AND sr.recordTime <= ?'
      params.push(endDate)
    }

    const countSql = `
      SELECT COUNT(*) as total FROM offline_spare_record sr
      JOIN offline_parts p ON sr.partId = p.id
      JOIN offline_spare_parts sp ON sr.spareId = sp.id
      WHERE ${whereClause}
    `
    const countResult = db.prepare(countSql).get(...params) as { total: number }
    const total = countResult.total

    const offset = (page - 1) * pageSize
    const dataSql = `
      SELECT sr.*, p.partName, sp.itemName, sp.model, sp.brand, sp.spec, sp.price, sp.cycleDays, sp.quantity as remainQuantity
      FROM offline_spare_record sr
      JOIN offline_parts p ON sr.partId = p.id
      JOIN offline_spare_parts sp ON sr.spareId = sp.id
      WHERE ${whereClause}
      ORDER BY sr.recordTime DESC
      LIMIT ? OFFSET ?
    `
    const records = db.prepare(dataSql).all(...params, pageSize, offset)

    return NextResponse.json({
      success: true,
      data: {
        list: records,
        pagination: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) }
      },
      message: '获取成功'
    })
  } catch (error) {
    console.error('获取备件领用记录失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const { partId, spareId, recordUserId, recordUserName, recordDepartment } = body

    if (!partId || !spareId || !recordUserId) {
      return NextResponse.json({ success: false, error: '缺少必填参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()

    // 检查库存
    const spare = db.prepare('SELECT quantity FROM offline_spare_parts WHERE id = ?').get(spareId) as { quantity: number } | undefined
    if (!spare) {
      return NextResponse.json({ success: false, error: '备件不存在', code: 'NOT_FOUND' }, { status: 404 })
    }
    if (spare.quantity <= 0) {
      return NextResponse.json({ success: false, error: '库存为0，无法领用', code: 'OUT_OF_STOCK' }, { status: 400 })
    }

    // 扣减库存
    db.prepare('UPDATE offline_spare_parts SET quantity = quantity - 1, updatedAt = CURRENT_TIMESTAMP WHERE id = ?').run(spareId)

    // 记录领用
    const result = db.prepare(`
      INSERT INTO offline_spare_record (partId, spareId, recordUserId, recordUserName, recordDepartment)
      VALUES (?, ?, ?, ?, ?)
    `).run(partId, spareId, recordUserId, recordUserName, recordDepartment)

    return NextResponse.json({
      success: true,
      data: { id: result.lastInsertRowid, remainingQuantity: spare.quantity - 1 },
      message: '领用成功'
    }, { status: 201 })
  } catch (error) {
    console.error('创建备件领用记录失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}
```

- [ ] **Step 2: 提交**

```bash
git add app/api/offline/spare-records/route.ts
git commit -m "feat(offline): add spare-records API"
```

---

### Task 8: 创建推送列表API `/api/offline/push`

**Files:**
- Create: `app/api/offline/push/route.ts`

- [ ] **Step 1: 创建推送列表API**

Create `app/api/offline/push/route.ts`:

```typescript
/**
 * 运维推送列表 API
 * GET: 获取当前用户应该推送的运维检测项
 * 根据运维策略和上次记录时间计算是否应该推送
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from '@/app/lib/auth'
import { getDb } from '@/app/lib/db'

async function verifyRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)
  if (!token) return { success: false, error: '未登录', code: 'UNAUTHORIZED', status: 401 }
  try {
    const payload = verifyToken(token)
    return { success: true, payload }
  } catch {
    return { success: false, error: 'Token无效', code: 'TOKEN_INVALID', status: 401 }
  }
}

export async function GET(request: NextRequest) {
  const auth = await verifyRequest(request)
  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error, code: auth.code }, { status: auth.status })
  }

  try {
    const { searchParams } = new URL(request.url)
    const role = searchParams.get('role')

    if (!role) {
      return NextResponse.json({ success: false, error: '缺少role参数', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const db = getDb()

    // 获取该角色的所有运维检测项
    const items = db.prepare(`
      SELECT ci.*, p.partName, p.id as partId
      FROM offline_config_items ci
      JOIN offline_parts p ON ci.partId = p.id
      WHERE ci.category = 'maintenance' AND ci.operationRole = ?
    `).all(role) as any[]

    const pushList = []

    for (const item of items) {
      // 获取最新的记录
      const lastRecord = db.prepare(`
        SELECT recordValue, recordTime FROM offline_data_record
        WHERE itemId = ? AND operationRole = ?
        ORDER BY recordTime DESC LIMIT 1
      `).get(item.id, role) as { recordValue: string, recordTime: string } | undefined

      // 获取策略
      const strategies = db.prepare(`
        SELECT * FROM offline_maintenance_strategy WHERE configItemId = ?
      `).all(item.id) as any[]

      let shouldPush = false
      let lastDays = 0
      let lastResult = ''

      if (lastRecord) {
        const lastTime = new Date(lastRecord.recordTime)
        const now = new Date()
        lastDays = Math.floor((now.getTime() - lastTime.getTime()) / (1000 * 60 * 60 * 24))
        lastResult = lastRecord.recordValue

        // 根据策略计算是否应该推送
        if (strategies.length > 0) {
          if (item.dataType === '数字量') {
            // 数字量：根据阈值策略判断
            const value = parseFloat(lastRecord.recordValue)
            for (const s of strategies) {
              if (value <= s.threshold) {
                if (lastDays >= s.frequencyDays) {
                  shouldPush = true
                }
                break
              }
            }
            // 如果超过最大阈值且没有匹配到任何策略，设置为一直推送
            const maxThreshold = Math.max(...strategies.map(s => s.threshold))
            if (value > maxThreshold && strategies.length > 0) {
              // 获取最大阈值的策略天数，如果为0则一直推送
              const maxStrategy = strategies.find(s => s.threshold === maxThreshold)
              if (maxStrategy && maxStrategy.frequencyDays === 0) {
                shouldPush = true
              }
            }
          } else if (item.dataType === '布尔量') {
            // 布尔量：根据true/false状态判断
            const boolValue = lastRecord.recordValue === 'true' || lastRecord.recordValue === '1'
            const strategy = strategies.find(s => s.strategyType === 'boolean')
            if (strategy) {
              const freqDays = boolValue ? strategy.trueFrequencyDays : strategy.falseFrequencyDays
              if (freqDays === 0 || lastDays >= freqDays) {
                shouldPush = true
              }
            }
          }
        }
      } else {
        // 没有记录过，直接推送
        shouldPush = true
        lastDays = -1 // 表示从未记录
      }

      if (shouldPush) {
        pushList.push({
          configItemId: item.id,
          partId: item.partId,
          partName: item.partName,
          itemName: item.itemName,
          dataType: item.dataType,
          dataUnit: item.dataUnit,
          lastDays,
          lastResult
        })
      }
    }

    return NextResponse.json({ success: true, data: pushList, message: '获取成功' })
  } catch (error) {
    console.error('获取推送列表失败:', error)
    return NextResponse.json({ success: false, error: '服务器错误', code: 'SERVER_ERROR' }, { status: 500 })
  }
}
```

- [ ] **Step 2: 提交**

```bash
git add app/api/offline/push/route.ts
git commit -m "feat(offline): add push API"
```

---

## 第三阶段：前端页面

### Task 9: 运维配置页面 `/home/smartops/config`

**Files:**
- Create: `app/home/smartops/config/page.tsx`

- [ ] **Step 1: 创建运维配置页面**

Create `app/home/smartops/config/page.tsx`（完整实现4个Tab）：

```tsx
"use client"

import { useState, useEffect, useCallback } from "react"
import { MainLayout } from "@/app/components/main-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Trash2, Upload, Download, ArrowUpDown } from "lucide-react"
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
  id: number
  strategyType: string
  threshold: number
  frequencyDays: number
  trueFrequencyDays: number
  falseFrequencyDays: number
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

  // 基本信息 - 保存
  const handleSaveBasicItem = async () => {
    if (!selectedPartId || !editingBasicItem.itemName) return
    try {
      const token = localStorage.getItem("token")
      const res = await fetch("/api/offline/config-items", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...editingBasicItem, partId: selectedPartId, category: "basic" })
      })
      const data = await res.json()
      if (data.success) {
        setBasicDialogOpen(false)
        setEditingBasicItem({})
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

  // 运维信息 - 保存
  const handleSaveMaintenanceItem = async () => {
    if (!selectedPartId || !editingMaintenanceItem.itemName) return
    try {
      const token = localStorage.getItem("token")
      const res = await fetch("/api/offline/config-items", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...editingMaintenanceItem, partId: selectedPartId, category: "maintenance" })
      })
      const data = await res.json()
      if (data.success) {
        // 保存策略
        if (editingMaintenanceItem.strategies?.length) {
          for (const s of editingMaintenanceItem.strategies) {
            await fetch("/api/offline/strategies", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({ configItemId: data.data.id, ...s })
            })
          }
        }
        setMaintenanceDialogOpen(false)
        setEditingMaintenanceItem({})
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

  // 备件信息 - 保存
  const handleSaveSparePart = async () => {
    if (!selectedPartId || !editingSparePart.itemName) return
    try {
      const token = localStorage.getItem("token")
      const res = await fetch("/api/offline/spare-parts", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...editingSparePart, partId: selectedPartId })
      })
      const data = await res.json()
      if (data.success) {
        setSpareDialogOpen(false)
        setEditingSparePart({})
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
        // TODO: 实现导入逻辑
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
                  <Button onClick={() => { setEditingBasicItem({}); setBasicDialogOpen(true) }}><Plus className="h-4 w-4 mr-2" />增加项目</Button>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow><TableHead>项目名称</TableHead><TableHead>数据类型</TableHead><TableHead>数据单位</TableHead><TableHead>初始值</TableHead><TableHead>备注</TableHead><TableHead className="w-24">操作</TableHead></TableRow>
                    </TableHeader>
                    <TableBody>
                      {basicItems.map(item => (
                        <TableRow key={item.id}>
                          <TableCell>{item.itemName}</TableCell>
                          <TableCell>{item.dataType}</TableCell>
                          <TableCell>{item.dataUnit}</TableCell>
                          <TableCell>{item.initialValue}</TableCell>
                          <TableCell>{item.remark}</TableCell>
                          <TableCell><Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleDeleteBasicItem(item.id)}><Trash2 className="h-4 w-4" /></Button></TableCell>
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
                  <Button onClick={() => { setEditingMaintenanceItem({ strategies: [] }); setMaintenanceDialogOpen(true) }}><Plus className="h-4 w-4 mr-2" />增加项目</Button>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow><TableHead>项目名称</TableHead><TableHead>数据类型</TableHead><TableHead>数据单位</TableHead><TableHead>操作角色</TableHead><TableHead>初始值</TableHead><TableHead className="w-24">操作</TableHead></TableRow>
                    </TableHeader>
                    <TableBody>
                      {maintenanceItems.map(item => (
                        <TableRow key={item.id}>
                          <TableCell>{item.itemName}</TableCell>
                          <TableCell>{item.dataType}</TableCell>
                          <TableCell>{item.dataUnit}</TableCell>
                          <TableCell>{item.operationRole}</TableCell>
                          <TableCell>{item.initialValue}</TableCell>
                          <TableCell><Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleDeleteMaintenanceItem(item.id)}><Trash2 className="h-4 w-4" /></Button></TableCell>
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
                  <Button onClick={() => { setEditingSparePart({}); setSpareDialogOpen(true) }}><Plus className="h-4 w-4 mr-2" />增加备件</Button>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow><TableHead>备件名称</TableHead><TableHead>型号</TableHead><TableHead>指标</TableHead><TableHead>品牌</TableHead><TableHead>数量</TableHead><TableHead>价格</TableHead><TableHead>周期(天)</TableHead><TableHead className="w-24">操作</TableHead></TableRow>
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
                          <TableCell><Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleDeleteSparePart(sp.id)}><Trash2 className="h-4 w-4" /></Button></TableCell>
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
      <Dialog open={basicDialogOpen} onOpenChange={setBasicDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>基本信息</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2"><Label>项目名称</Label><Input value={editingBasicItem.itemName || ""} onChange={(e) => setEditingBasicItem(prev => ({ ...prev, itemName: e.target.value }))} /></div>
            <div className="space-y-2"><Label>数据类型</Label>
              <Select value={editingBasicItem.dataType || ""} onValueChange={(v) => setEditingBasicItem(prev => ({ ...prev, dataType: v }))}>
                <SelectTrigger><SelectValue placeholder="选择数据类型" /></SelectTrigger>
                <SelectContent><SelectItem value="数字量">数字量</SelectItem><SelectItem value="字符串">字符串</SelectItem><SelectItem value="布尔量">布尔量</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>数据单位</Label><Input value={editingBasicItem.dataUnit || ""} onChange={(e) => setEditingBasicItem(prev => ({ ...prev, dataUnit: e.target.value }))} /></div>
            <div className="space-y-2"><Label>初始值</Label><Input value={editingBasicItem.initialValue || ""} onChange={(e) => setEditingBasicItem(prev => ({ ...prev, initialValue: e.target.value }))} /></div>
            <div className="space-y-2"><Label>备注</Label><Input value={editingBasicItem.remark || ""} onChange={(e) => setEditingBasicItem(prev => ({ ...prev, remark: e.target.value }))} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setBasicDialogOpen(false)}>取消</Button><Button onClick={handleSaveBasicItem}>保存</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 运维信息新增/编辑弹窗 */}
      <Dialog open={maintenanceDialogOpen} onOpenChange={setMaintenanceDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>运维信息</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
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
            <div className="space-y-2"><Label>初始值</Label><Input value={editingMaintenanceItem.initialValue || ""} onChange={(e) => setEditingMaintenanceItem(prev => ({ ...prev, initialValue: e.target.value }))} /></div>
            {editingMaintenanceItem.dataType === '数字量' && (
              <div className="space-y-2"><Label>运维策略配置</Label>
                <p className="text-sm text-muted-foreground">设置阈值区间：当检测值 ≤ 阈值时，按对应频次推送</p>
                {/* 策略配置UI - 简化版 */}
                <Input type="number" placeholder="阈值" className="mb-2" onChange={(e) => setEditingMaintenanceItem(prev => ({
                  ...prev, strategies: [{ ...prev.strategies?.[0], threshold: parseFloat(e.target.value) }]
                }))} />
                <Input type="number" placeholder="检查频次(天)" onChange={(e) => setEditingMaintenanceItem(prev => ({
                  ...prev, strategies: [{ ...prev.strategies?.[0], frequencyDays: parseInt(e.target.value), strategyType: 'threshold' }]
                }))} />
              </div>
            )}
            {editingMaintenanceItem.dataType === '布尔量' && (
              <div className="space-y-2"><Label>布尔量策略配置</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label className="text-sm">true时频次(天)</Label><Input type="number" onChange={(e) => setEditingMaintenanceItem(prev => ({
                    ...prev, strategies: [{ ...prev.strategies?.[0], trueFrequencyDays: parseInt(e.target.value), strategyType: 'boolean' }]
                  })} /></div>
                  <div><Label className="text-sm">false时频次(天)</Label><Input type="number" onChange={(e) => setEditingMaintenanceItem(prev => ({
                    ...prev, strategies: [{ ...prev.strategies?.[0], falseFrequencyDays: parseInt(e.target.value), strategyType: 'boolean' }]
                  }))} /></div>
                </div>
              </div>
            )}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setMaintenanceDialogOpen(false)}>取消</Button><Button onClick={handleSaveMaintenanceItem}>保存</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 备件信息新增/编辑弹窗 */}
      <Dialog open={spareDialogOpen} onOpenChange={setSpareDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>备件信息</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2"><Label>备件名称</Label><Input value={editingSparePart.itemName || ""} onChange={(e) => setEditingSparePart(prev => ({ ...prev, itemName: e.target.value }))} /></div>
            <div className="space-y-2"><Label>型号</Label><Input value={editingSparePart.model || ""} onChange={(e) => setEditingSparePart(prev => ({ ...prev, model: e.target.value }))} /></div>
            <div className="space-y-2"><Label>指标</Label><Input value={editingSparePart.spec || ""} onChange={(e) => setEditingSparePart(prev => ({ ...prev, spec: e.target.value }))} /></div>
            <div className="space-y-2"><Label>品牌</Label><Input value={editingSparePart.brand || ""} onChange={(e) => setEditingSparePart(prev => ({ ...prev, brand: e.target.value }))} /></div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2"><Label>数量</Label><Input type="number" value={editingSparePart.quantity || 0} onChange={(e) => setEditingSparePart(prev => ({ ...prev, quantity: parseInt(e.target.value) }))} /></div>
              <div className="space-y-2"><Label>价格</Label><Input type="number" value={editingSparePart.price || 0} onChange={(e) => setEditingSparePart(prev => ({ ...prev, price: parseFloat(e.target.value) }))} /></div>
              <div className="space-y-2"><Label>周期(天)</Label><Input type="number" value={editingSparePart.cycleDays || 0} onChange={(e) => setEditingSparePart(prev => ({ ...prev, cycleDays: parseInt(e.target.value) }))} /></div>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setSpareDialogOpen(false)}>取消</Button><Button onClick={handleSaveSparePart}>保存</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  )
}
```

- [ ] **Step 2: 提交**

```bash
git add app/home/smartops/config/page.tsx
git commit -m "feat(offline): add config page with 4 tabs"
```

---

### Task 10: 运维推送页面 `/home/smartops/push/[role]`

**Files:**
- Create: `app/home/smartops/push/operator/page.tsx`
- Create: `app/home/smartops/push/maintainer/page.tsx`
- Create: `app/home/smartops/push/inspector/page.tsx`

- [ ] **Step 1: 创建运维推送页面（通用组件逻辑）**

由于三个角色页面逻辑相似，创建通用推送组件，然后三个页面使用。

实际上为简化，先创建三个独立页面：

**operator/page.tsx**:
```tsx
"use client"
import { useState, useEffect, useCallback } from "react"
import { MainLayout } from "@/app/components/main-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ChevronDown, ChevronUp, FileText } from "lucide-react"
import { usePermissionCheck } from "@/app/hooks/usePermission"

interface PushItem {
  configItemId: number
  partId: number
  partName: string
  itemName: string
  dataType: string
  dataUnit: string
  lastDays: number
  lastResult: string
}

export default function OperatorPushPage() {
  return <PushPageComponent role="操作者" title="操作者推送表单" />
}

function PushPageComponent({ role, title }: { role: string, title: string }) {
  const { isChecking, hasPermission } = usePermissionCheck()
  const [pushList, setPushList] = useState<PushItem[]>([])
  const [loading, setLoading] = useState(false)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [recordDialogOpen, setRecordDialogOpen] = useState(false)
  const [currentItem, setCurrentItem] = useState<PushItem | null>(null)
  const [recordValue, setRecordValue] = useState<string>("")
  const [remark, setRemark] = useState("")

  const fetchPushList = useCallback(async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`/api/offline/push?role=${encodeURIComponent(role)}`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (data.success) setPushList(data.data)
    } catch (error) { console.error("获取推送列表失败:", error) }
    finally { setLoading(false) }
  }, [role])

  useEffect(() => { fetchPushList() }, [fetchPushList])

  const handleRecord = (item: PushItem) => {
    setCurrentItem(item)
    setRecordValue("")
    setRemark("")
    setRecordDialogOpen(true)
  }

  const handleSubmitRecord = async () => {
    if (!currentItem || !recordValue) return
    try {
      const token = localStorage.getItem("token")
      // 获取当前用户信息
      const meRes = await fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      const meData = await meRes.json()
      if (!meData.success) { alert("获取用户信息失败"); return }

      await fetch("/api/offline/records", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          partId: currentItem.partId,
          itemId: currentItem.configItemId,
          recordValue,
          recordUserId: meData.data.id,
          recordUserName: meData.data.userName,
          recordDepartment: meData.data.department,
          operationRole: role,
          remark
        })
      })
      setRecordDialogOpen(false)
      fetchPushList()
    } catch (error) { console.error("提交记录失败:", error) }
  }

  if (isChecking) return <div className="h-screen flex items-center justify-center"><div>检查权限中...</div></div>
  if (!hasPermission) return <div className="h-screen flex items-center justify-center"><div>无权限访问</div></div>

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg"><FileText className="h-6 w-6 text-primary" /></div>
          <div><h1 className="text-2xl font-bold">{title}</h1><p className="text-sm text-muted-foreground">待填写的运维检测项</p></div>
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
                  <TableHead className="w-24">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-8">加载中...</TableCell></TableRow>
                ) : pushList.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-8">暂无待填写项</TableCell></TableRow>
                ) : (
                  pushList.map(item => (
                    <>
                      <TableRow key={item.configItemId} className="hover:bg-muted/30">
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => setExpandedId(expandedId === item.configItemId ? null : item.configItemId)}>
                            {expandedId === item.configItemId ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </Button>
                        </TableCell>
                        <TableCell className="font-medium">{item.partName}</TableCell>
                        <TableCell>{item.itemName}</TableCell>
                        <TableCell><Button size="sm" onClick={() => handleRecord(item)}>记录</Button></TableCell>
                      </TableRow>
                      {expandedId === item.configItemId && (
                        <TableRow>
                          <TableCell colSpan={4} className="bg-muted/30 p-4">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>数据类型：{item.dataType}</div>
                              <div>数据单位：{item.dataUnit}</div>
                              <div>操作角色：{role}</div>
                              <div>距上次记录：{item.lastDays === -1 ? "从未记录" : `${item.lastDays}天`}</div>
                              <div>上次结果：{item.lastResult || "无"}</div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </>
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
```

- [ ] **Step 2: 创建维护者和检测者页面**

Create `app/home/smartops/push/maintainer/page.tsx` and `app/home/smartops/push/inspector/page.tsx` with same content but role values "维护者" and "检测者".

- [ ] **Step 3: 提交**

```bash
git add app/home/smartops/push/operator/page.tsx app/home/smartops/push/maintainer/page.tsx app/home/smartops/push/inspector/page.tsx
git commit -m "feat(offline): add push pages for all roles"
```

---

### Task 11: 全表搜索填写页面 `/home/smartops/search-fill`

**Files:**
- Modify: `app/home/smartops/search-fill/page.tsx`

- [ ] **Step 1: 更新全表搜索填写页面**

Write complete implementation with cascade selector for part → item, auto-fill user info, and data type-specific input (number/switch).

- [ ] **Step 2: 提交**

```bash
git add app/home/smartops/search-fill/page.tsx
git commit -m "feat(offline): implement search-fill page"
```

---

### Task 12: 全表历史记录页面 `/home/smartops/history`

**Files:**
- Modify: `app/home/smartops/history/page.tsx`

- [ ] **Step 1: 更新全表历史记录页面**

Write complete implementation with search filters (partName, itemName, recordUser, department, dateRange), pagination (14/28/50/100), and data table.

- [ ] **Step 2: 提交**

```bash
git add app/home/smartops/history/page.tsx
git commit -m "feat(offline): implement history page"
```

---

### Task 13: 备件领用页面 `/home/smartops/inventory`

**Files:**
- Modify: `app/home/smartops/inventory/page.tsx`

- [ ] **Step 1: 更新备件领用页面**

Write complete implementation with cascade selector for part → spare, display spare details, inventory check, and consume action.

- [ ] **Step 2: 提交**

```bash
git add app/home/smartops/inventory/page.tsx
git commit -m "feat(offline): implement inventory page"
```

---

### Task 14: 领用记录页面 `/home/smartops/in-out`

**Files:**
- Modify: `app/home/smartops/in-out/page.tsx`

- [ ] **Step 1: 更新领用记录页面**

Write complete implementation with search filters and data table showing 11 columns.

- [ ] **Step 2: 提交**

```bash
git add app/home/smartops/in-out/page.tsx
git commit -m "feat(offline): implement in-out page"
```

---

## 验证步骤

1. 运行 `npm run consolidate` 生成 schema-all.sql
2. 启动开发服务器 `npm run dev`
3. 使用 Playwright 访问各页面验证功能
4. 截图保存到 `.playwright-cli/screenshots/`

---

**Plan complete and saved to `docs/superpowers/plans/2026-04-16-smartops-plan.md`**. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**