# 2026-04-16-智能运维问题修复

## 日期时间
2026-04-16

## 开发模块
智能运维 - 问题修复

## 实现功能

### 1. 修复侧边栏顺序
- **问题**: 侧边栏顺序为 运维配置、运维推送、运维全表、备品备件（错误）
- **原因**: schema.sql 中 INSERT 顺序不对
- **解决**: 调整 schema.sql 中智能运维模块的 INSERT 顺序，同时直接修改数据库中的 id 值
- **数据库更新**: 使用事务将 id 临时设为负数避免唯一约束冲突

### 2. 修复数据类型输入组件
- **问题**: 所有数据类型都使用相同的输入框
- **解决**: 根据 dataType 显示不同输入组件
  - 数字量: `<Input type="number" step="any">` (支持浮点)
  - 布尔量: `<Switch>` 组件 (类似开关)
  - 字符串: 普通 `<Input>`

### 3. 添加编辑功能和重名检查
- **问题**: 运维配置只能删除不能编辑，且没有重名检查
- **解决**:
  - 添加编辑按钮 (Pencil 图标)
  - 新增/编辑使用同一个弹窗，通过 editingId 判断
  - API 层面添加重名检查:
    - `config-items/route.ts` POST: 同一部件同类目下项目名唯一
    - `config-items/[id]/route.ts` PUT: 更新时检查重名（排除自己）
    - `spare-parts/route.ts` POST: 同一部件下备件名称唯一
    - `spare-parts/[id]/route.ts` PUT: 更新时检查重名（排除自己）
  - 前端弹窗标题根据 editingId 区分"新增"/"编辑"

### 4. 支持多区间运维策略
- **问题**: 数字量只能配置单个阈值
- **解决**: 数字量可添加多个阈值区间
  - 点击"增加区间"按钮添加新行
  - 每行: 阈值 ≤ X, 检查频次 Y 天
  - 可删除除第一行外的其他行
  - 布尔量保持两种状态配置

### 5. 单位下拉选择与布尔量策略标签修复
- **问题1**: 单位输入应该改为下拉选择
- **解决**: 创建完整的工程单位选项数组（约30个分类），数字量可选所有单位
- **问题2**: 布尔量策略标签显示"频次"而非"天"
- **解决**: 布尔量策略的true/false配置标签改为"检查周期"+"天"
- **问题3**: 布尔量和字符串类型不应该有单位选项
- **解决**: 非数字量类型强制显示"无单位（布尔量和字符串不支持单位）"的禁用状态

### 6. 修复单位下拉空值错误
- **问题**: 选择数字量时 Select.Item 出现空值错误
- **原因**: shadcn/ui 的 Select.Item 不允许 value 为空字符串
- **解决**: 将空单位选项从 `value: ''` 改为 `value: '无'`，编辑时也将空值规范化为 '无'

### 7. 初始值必填与备件非负数验证
- **问题1**: 初始值没有必填校验
- **解决**: 初始值 label 改为"初始值（必填）"，保存时增加验证
- **问题2**: 备件信息价格标签不是"价格（元）"
- **解决**: 将标签改为"价格（元）"
- **问题3**: 数量、价格、周期可以为负数
- **解决**: 增加 min=0 限制，保存时校验不能为负

## Git提交记录
- `aa75ad7` fix(smartops): add edit, duplicate check, multi-range strategies, type-specific inputs
- `334bffe` fix(smartops): unit dropdown, boolean strategy label, duplicate check
- `9dce6c3` chore: regenerate schema-all.sql after consolidation
- `32a6cd1` fix(smartops): replace empty string unit value with '无'
- `3ca4fb2` fix(smartops): add required validation for initial values and non-negative for spare parts
