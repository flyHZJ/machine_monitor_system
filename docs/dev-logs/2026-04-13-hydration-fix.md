# 开发日志 - 2026-04-13

## 问题修复

### 4. 修复 Hydration Mismatch 和 Script Tag 警告
**时间**: 2026-04-13

**问题描述**:
控制台出现两个错误：
1. `Encountered a script tag while rendering React component` - ThemeProvider 相关
2. `Hydration failed because the server rendered HTML didn't match the client` - 服务端和客户端渲染不匹配

**根本原因**:
- `next-themes` 的 `theme` 值在服务端渲染时为默认值（或 undefined）
- 客户端渲染时从 localStorage 读取实际主题值
- 导致服务端和客户端渲染的 HTML 不一致（主题切换按钮的图标和 title 不同）

**解决方案**:
使用 `useEffect` + `mounted` 状态，确保主题相关的 UI 只在客户端挂载后才渲染：

```tsx
const [mounted, setMounted] = useState(false)

useEffect(() => {
  setMounted(true)
}, [])

// 主题切换按钮
<button
  ...
  suppressHydrationWarning
>
  {mounted ? (
    theme === 'dark' ? (
      <Sun className="h-5 w-5 text-yellow-500" />
    ) : (
      <Moon className="h-5 w-5 text-slate-600" />
    )
  ) : (
    <div className="h-5 w-5" />  // 占位符，避免布局抖动
  )}
</button>
```

**修改文件**:
- `app/login/page.tsx`
- `app/register/page.tsx`

**关键改动**:
1. 添加 `useEffect` 设置 `mounted` 状态
2. 条件渲染：只在 `mounted` 为 true 时显示主题图标
3. 未挂载时显示空白占位符，避免布局抖动
4. 添加 `suppressHydrationWarning` 属性到按钮

**测试结果**:
- 登录页：控制台无 hydration 错误 ✅
- 注册页：控制台无 hydration 错误 ✅
- 主题切换功能正常 ✅

**截图记录**:
- `.playwright-cli/screenshots/login-fixed.png`
- `.playwright-cli/screenshots/login-dark-fixed.png`
- `.playwright-cli/screenshots/register-fixed.png`

---

## 技术说明

### 什么是 Hydration Mismatch
Next.js 先进行服务端渲染(SSR)发送 HTML，然后在客户端"激活"(hydrate)React。如果服务端和客户端渲染的 HTML 不一致，React 会报错并重新渲染整个页面，影响性能。

### next-themes 的特殊性
`next-themes` 需要访问浏览器的 localStorage 来获取主题偏好，这在服务端是不可用的。因此服务端和客户端首次渲染的主题可能不同。

### 解决方案对比
| 方案 | 优点 | 缺点 |
|------|------|------|
| mounted 检查 | 简单可靠，无布局抖动 | 首次渲染有短暂空白 |
| suppressHydrationWarning | 简单 | 只是隐藏警告，问题仍存在 |
| resolvedTheme | 官方推荐 | 仍需要配合 mounted 使用 |

当前采用的 mounted 检查是最稳妥的方案。

