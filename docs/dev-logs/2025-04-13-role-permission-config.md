# 开发日志 - 2025-04-13

## 本次开发内容

### 10. 角色权限配置系统 + 部门字段修复
**时间**: 2025-04-13

---

## 1. 部门字段修复

**问题**: 用户管理页面中，部门字段使用了下拉选择，但数据库中 department 字段是 TEXT 类型，应该是任意输入。

**修改文件**: `app/home/system/users/page.tsx`

**修改内容**:
- 将新增/编辑用户弹窗中的部门字段从 `<Select>` 改为 `<Input>`
- 删除 `departmentOptions` 常量
- 部门现在是任意文本输入，不能为空

---

## 2. 角色权限配置系统

**需求**:
1. 创建角色权限配置界面，只有管理者可以进入
2. 可以配置每个菜单模块（一级、二级、三级）的角色准入权限
3. 双视角配置：
   - 模块视角：为每个模块选择允许的角色
   - 角色视角：查看每个角色能访问的模块
4. 管理者始终拥有所有权限，不可修改

---

### 实现方案

#### 2.1 数据库设计

**新增表 `menu_permissions`**:
```sql
CREATE TABLE IF NOT EXISTS menu_permissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    moduleId TEXT NOT NULL,           -- 模块ID
    modulePath TEXT,                  -- 模块路径
    menuType TEXT NOT NULL,           -- 菜单类型：top/sidebar/submenu
    parentId TEXT,                    -- 父菜单ID
    requiredRoles TEXT NOT NULL,      -- 允许的角色（JSON数组）
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(moduleId, menuType)
);
```

**初始化数据**:
- 用户管理: `["管理者"]`
- 角色权限: `["管理者"]`
- 系统设置: `["管理者", "维护者"]`
  - 基础设置: `["管理者", "维护者"]`
  - 高级设置: `["管理者"]`
- 运维全表: `["操作者", "维护者", "检测者", "管理者"]`
  - 全表搜索填写: `["操作者", "维护者", "检测者", "管理者"]`
  - 全表历史记录: `["维护者", "检测者", "管理者"]`
- 备品备件: `["维护者", "管理者"]`
  - 库存管理: `["维护者", "管理者"]`
  - 出入库记录: `["维护者", "管理者"]`

#### 2.2 API 接口

**文件**: `app/api/permissions/route.ts`

| 方法 | 说明 |
|------|------|
| GET | 获取权限配置树（包含一级、二级、三级菜单） |
| POST | 保存权限配置（批量更新） |
| PUT | 初始化权限数据（从默认配置导入） |

**权限验证**: 所有接口仅允许 `role === '管理者'` 访问

#### 2.3 角色权限配置页面

**文件**: `app/home/system/roles/page.tsx`

**功能**:

**模块视角** (`Tabs` 切换):
- 树形展示所有菜单模块（一级/二级/三级）
- 每个模块显示四个角色的复选框
- 管理者复选框禁用（始终勾选）
- 勾选/取消勾选即时更新状态

**角色视角** (`Tabs` 切换):
- 四个卡片分别展示四个角色
- 每个卡片列出该角色可访问的所有模块
- 显示模块数量统计

**操作按钮**:
- 初始化权限数据（数据库为空时可用）
- 保存配置（有修改时可用）

**数据同步**:
- 两种视角使用同一个 `roleStates` Map 存储状态
- 在模块视角修改会自动反映在角色视角
- 保存时统一提交所有修改

#### 2.4 权限配置系统更新

**文件**: `app/config/permissions.ts`

**新增功能**:
- `loadPermissionsFromDB()`: 从数据库动态加载权限配置
- `getDefaultPermissions()`: 获取默认权限配置（数据库为空时使用）
- `convertToRoleView()`: 模块视角转角色视角
- `convertToModuleView()`: 角色视角转模块视角
- `ALL_ROLES`: 所有角色常量数组

---

## 3. 目录结构

```
app/
├── config/
│   └── permissions.ts           # 更新：支持动态加载、双视角转换
├── api/
│   └── permissions/
│       └── route.ts             # 权限配置API ⭐新增
├── home/
│   └── system/
│       └── roles/
│           └── page.tsx         # 角色权限配置页面 ⭐新增
schema.sql                        # 更新：添加 menu_permissions 表
```

---

## 4. 使用说明

### 首次使用
1. 以管理者身份登录
2. 进入 系统管理 → 角色权限
3. 点击"初始化权限数据"按钮
4. 系统会从默认配置导入权限数据

### 配置权限
1. **模块视角**：展开菜单树，勾选/取消勾选角色
2. **角色视角**：查看每个角色当前可访问的模块
3. 点击"保存配置"使修改生效

### 权限生效
- 配置保存后立即影响用户的菜单显示
- 无权限的用户无法看到对应的菜单项
- 直接访问无权限的URL会返回403

---

## 5. 双视角设计说明

### 数据结构
```typescript
// 模块视角（树形结构）
interface ModulePermission {
  moduleId: string
  requiredRoles: UserRole[]
  children?: ModulePermission[]
}

// 角色视角（扁平列表）
type RoleView = Record<UserRole, ModulePermission[]>
```

### 数据转换
```typescript
// Map 存储: moduleId -> Set<roles>
const roleStates = new Map<string, Set<UserRole>>()

// 模块视角修改
handleRoleToggle(moduleId, role, checked) {
  roleStates.get(moduleId).add/delete(role)
}

// 角色视角显示
// 遍历所有模块，筛选出包含该角色的模块
```

### 统一性保证
- 两种视角都读取同一个 `roleStates` Map
- 修改操作都调用同一个 `handleRoleToggle` 函数
- 保存时统一提交 `roleStates` 中的所有数据

---

## 6. 安全设计

1. **API 权限验证**: 仅管理者可调用权限配置API
2. **页面访问控制**: 角色权限页面仅对管理者显示
3. **数据完整性**: 管理者角色始终包含在所有模块的权限中
4. **事务处理**: 批量更新使用数据库事务，确保数据一致性

---

## 7. Git 提交

```bash
git add .
git commit -m "feat: 角色权限配置系统 + 部门字段修复

- 修复用户管理页面：部门改为任意文本输入
- 创建 menu_permissions 数据表存储权限配置
- 创建权限配置API：获取/保存/初始化权限
- 创建角色权限配置页面，支持双视角配置
- 模块视角：树形结构配置每个模块的角色权限
- 角色视角：查看每个角色可访问的模块
- 管理者始终拥有所有权限，不可修改
- 更新权限配置系统，支持动态加载和双视角转换"
```

---

## 8. 待优化项

- [ ] 权限变更日志记录（记录谁在什么时候修改了什么权限）
- [ ] 权限预览功能（模拟某个角色的菜单显示）
- [ ] 批量权限模板（快速应用常用权限配置）
- [ ] 权限继承（子菜单自动继承父菜单的权限）
