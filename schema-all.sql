-- =====================================================
-- 完整 Schema（自动生成，请勿手动编辑）
-- 生成时间: 2026-04-16T07:17:34.181Z
-- 合并文件: schema.sql, schema-equipment.sql
-- =====================================================

-- ====== 来源: schema.sql ======
-- 用户信息表
CREATE TABLE IF NOT EXISTS user_info (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userName TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('操作者', '维护者', '检测者', '管理者')),
    department TEXT NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 创建更新时间触发器
CREATE TRIGGER IF NOT EXISTS update_user_info_timestamp
AFTER UPDATE ON user_info
BEGIN
    UPDATE user_info SET updatedAt = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- 创建用户名索引（提高查询效率）
CREATE INDEX IF NOT EXISTS idx_user_name ON user_info(userName);

-- 菜单权限配置表
-- 存储每个菜单模块允许哪些角色访问
CREATE TABLE IF NOT EXISTS menu_permissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    moduleId TEXT NOT NULL,           -- 模块ID（如 user-mgmt, ops-full）
    modulePath TEXT,                  -- 模块路径（用于前端匹配）
    menuType TEXT NOT NULL CHECK(menuType IN ('top', 'sidebar', 'submenu')),  -- 菜单类型
    parentId TEXT,                    -- 父菜单ID（一级菜单为空）
    requiredRoles TEXT NOT NULL,      -- 允许访问的角色，JSON数组格式
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(moduleId, menuType)        -- 唯一约束
);

-- 创建模块ID索引
CREATE INDEX IF NOT EXISTS idx_module_id ON menu_permissions(moduleId);

-- 初始化权限数据（默认与代码配置一致）
INSERT OR IGNORE INTO menu_permissions (moduleId, modulePath, menuType, parentId, requiredRoles) VALUES
-- 系统管理模块
('user-mgmt', '/home/system/users', 'sidebar', 'system', '["管理者"]'),
('role-mgmt', '/home/system/roles', 'sidebar', 'system', '["管理者"]'),
('settings', NULL, 'sidebar', 'system', '["管理者", "维护者"]'),
('basic-settings', '/home/system/settings/basic', 'submenu', 'settings', '["管理者", "维护者"]'),
('advanced-settings', '/home/system/settings/advanced', 'submenu', 'settings', '["管理者"]'),
-- 智能运维模块
('ops-full', NULL, 'sidebar', 'smartops', '["操作者", "维护者", "检测者", "管理者"]'),
('search-fill', '/home/smartops/search-fill', 'submenu', 'ops-full', '["操作者", "维护者", "检测者", "管理者"]'),
('history', '/home/smartops/history', 'submenu', 'ops-full', '["维护者", "检测者", "管理者"]'),
('spare-parts', NULL, 'sidebar', 'smartops', '["维护者", "管理者"]'),
('inventory', '/home/smartops/inventory', 'submenu', 'spare-parts', '["维护者", "管理者"]'),
('in-out', '/home/smartops/in-out', 'submenu', 'spare-parts', '["维护者", "管理者"]');


-- ====== 来源: schema-equipment.sql ======
-- ============================================================
-- 设备管理模块权限数据初始化
-- ============================================================
-- 说明：本文件定义设备管理模块的默认权限配置
-- 使用方式：在数据库中执行以下 INSERT 语句
-- 或在 schema.sql 中添加对应内容
-- ============================================================

-- 设备台账 - 直接可点击的二级菜单
INSERT OR IGNORE INTO menu_permissions (moduleId, modulePath, menuType, parentId, requiredRoles) VALUES
('equipment-ledger', '/home/equipment/ledger', 'sidebar', 'equipment', '["操作者","维护者","检测者","管理者"]');

-- 设备巡检 - 分组标题
INSERT OR IGNORE INTO menu_permissions (moduleId, modulePath, menuType, parentId, requiredRoles) VALUES
('equipment-inspection', NULL, 'sidebar', 'equipment', '["维护者","检测者","管理者"]');

-- 巡检记录 - 三级菜单
INSERT OR IGNORE INTO menu_permissions (moduleId, modulePath, menuType, parentId, requiredRoles) VALUES
('inspection-records', '/home/equipment/inspection/records', 'submenu', 'equipment-inspection', '["维护者","检测者","管理者"]');

-- 巡检计划 - 三级菜单
INSERT OR IGNORE INTO menu_permissions (moduleId, modulePath, menuType, parentId, requiredRoles) VALUES
('inspection-plan', '/home/equipment/inspection/plan', 'submenu', 'equipment-inspection', '["维护者","管理者"]');
