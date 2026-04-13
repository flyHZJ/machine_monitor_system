# 开发日志 - 2025-04-13

## 本次开发内容

### 7. 创建主页面布局组件 MainLayout
**时间**: 2025-04-13

**需求描述**:
参考用户提供的附图，创建四部分布局的主页面：
1. 左上角系统名称
2. 顶部一级菜单栏
3. 左侧侧边栏（包含二级和三级菜单，随一级菜单变化）
4. 右侧大面积工作区页面

**实现方案**:

### MainLayout 组件结构
```
┌─────────────────────────────────────────────────────────┐
│  🛡️ 机床监控  │  智能运维  │  系统管理      ☀️  R  退出  │  ← 顶部导航栏
├───────────┬─────────────────────────────────────────────┤
│           │                                             │
│ ≡         │                                             │
│           │                                             │
│ 👤 用户管理│                                             │
│ 🔐 角色权限│        右侧工作区内容                       │
│ ⚙️ 系统设置│                                             │
│   基础设置 │                                             │
│   高级设置 │                                             │
│           │                                             │
│  侧边栏    │                                             │
└───────────┴─────────────────────────────────────────────┘
```

### 核心功能

1. **一级菜单** (`topMenus`):
   - 智能运维 (smartops)
   - 系统管理 (system)
   - 点击切换时，侧边栏菜单内容自动变化

2. **侧边栏菜单** (`sidebarMenus`):
   - 二级菜单可点击展开/折叠
   - 三级菜单点击跳转页面
   - 支持折叠按钮隐藏/显示文字

3. **主题切换**:
   - 固定在右上角
   - 支持亮色/暗色模式

4. **响应式设计**:
   - 使用 `max-w-7xl` 限制最大宽度
   - 自适应不同屏幕尺寸

### 菜单数据结构
```typescript
interface MenuItem {
  id: string
  label: string
  icon?: React.ReactNode
  path?: string
  children?: MenuItem[]
}

const sidebarMenus: Record<string, MenuItem[]> = {
  smartops: [
    {
      id: "ops-full",
      label: "运维全表",
      icon: "📋",
      children: [
        { id: "search-fill", label: "全表搜索填写", path: "/home/smartops/search-fill" },
        { id: "history", label: "全表历史记录", path: "/home/smartops/history" },
      ],
    },
    // ...
  ],
  system: [
    // ...
  ],
}
```

### 关键特性

- **状态管理**:
  - `activeTopMenu`: 当前选中的一级菜单
  - `expandedMenus`: 展开的二级菜单ID列表
  - `sidebarCollapsed`: 侧边栏折叠状态

- **路由集成**:
  - 使用 `usePathname` 高亮当前选中的菜单
  - 使用 `useRouter` 进行页面跳转

- **样式特点**:
  - 顶部导航栏: `h-14 bg-card border-b`
  - 侧边栏: `w-56` (展开) / `w-16` (折叠)
  - 工作区: `flex-1 overflow-auto`
  - 选中菜单: `bg-primary/10 text-primary border-r-2 border-primary`

**修改文件**:
- `app/components/main-layout.tsx` (新增)
- `app/home/page.tsx` (更新，使用 MainLayout)
- `app/components/dashboard-layout.tsx` (删除，被替换)

**Git提交**: `ee79470`

---

## 测试结果

### 测试场景1: 一级菜单切换
**步骤**: 点击顶部"系统管理"
**结果**: 侧边栏显示系统管理相关菜单（用户管理、角色权限、系统设置） ✅

### 测试场景2: 二级菜单展开
**步骤**: 点击"运维全表"或"系统设置"
**结果**: 菜单展开显示三级子菜单 ✅

### 测试场景3: 三级菜单跳转
**步骤**: 点击"全表搜索填写"
**结果**: 页面跳转到对应路径，菜单高亮显示 ✅

### 测试场景4: 暗色主题
**步骤**: 点击右上角主题切换按钮
**结果**: 整体界面切换为暗色主题 ✅

### 测试场景5: 响应式布局
**步骤**: 调整浏览器窗口大小至 1200x800
**结果**: 布局自适应，内容区域正常显示 ✅

---

## 使用说明

### 添加新的菜单项

1. **添加一级菜单**:
```typescript
const topMenus = [
  { id: "smartops", label: "智能运维", icon: "🤖" },
  { id: "system", label: "系统管理", icon: "⚙️" },
  { id: "newmenu", label: "新菜单", icon: "📦" },  // 新增
]
```

2. **添加侧边栏菜单**:
```typescript
const sidebarMenus: Record<string, MenuItem[]> = {
  // ... 现有菜单
  newmenu: [  // 新增
    {
      id: "item1",
      label: "菜单项1",
      icon: "📄",
      path: "/home/newmenu/item1",
    },
    {
      id: "item2",
      label: "菜单项2",
      icon: "📁",
      children: [
        { id: "sub1", label: "子菜单1", path: "/home/newmenu/sub1" },
      ],
    },
  ],
}
```

### 在新页面中使用

```tsx
import { MainLayout } from "../components/main-layout"

export default function NewPage() {
  return (
    <MainLayout>
      {/* 页面内容 */}
    </MainLayout>
  )
}
```

---

## 待优化项

- 侧边栏折叠时，菜单项文字应完全隐藏（当前版本已支持，但显示图标）
- 移动端适配（添加汉堡菜单）
- 面包屑导航
- 页面标题动态更新

