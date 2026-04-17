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

-- 登录尝试记录表（用于防暴力破解）
CREATE TABLE IF NOT EXISTS login_attempts (
    userName TEXT PRIMARY KEY,
    attempts INTEGER DEFAULT 0,
    lastAttempt DATETIME,
    lockedUntil DATETIME
);

-- 初始化权限数据（默认与代码配置一致）
INSERT OR IGNORE INTO menu_permissions (moduleId, modulePath, menuType, parentId, requiredRoles) VALUES
-- 系统管理模块
('user-mgmt', '/home/system/users', 'sidebar', 'system', '["管理者"]'),
('role-mgmt', '/home/system/roles', 'sidebar', 'system', '["管理者"]'),
('settings', NULL, 'sidebar', 'system', '["管理者", "维护者"]'),
('basic-settings', '/home/system/settings/basic', 'submenu', 'settings', '["管理者", "维护者"]'),
('advanced-settings', '/home/system/settings/advanced', 'submenu', 'settings', '["管理者"]'),
-- 智能运维模块
-- 运维配置
('ops-config', '/home/smartops/config', 'sidebar', 'smartops', '["管理者", "维护者"]'),
-- 运维推送
('ops-push', NULL, 'sidebar', 'smartops', '["操作者", "维护者", "检测者", "管理者"]'),
('push-operator', '/home/smartops/push/operator', 'submenu', 'ops-push', '["操作者", "维护者", "检测者", "管理者"]'),
('push-maintainer', '/home/smartops/push/maintainer', 'submenu', 'ops-push', '["维护者", "检测者", "管理者"]'),
('push-inspector', '/home/smartops/push/inspector', 'submenu', 'ops-push', '["检测者", "管理者"]'),
-- 运维全表
('ops-full', NULL, 'sidebar', 'smartops', '["操作者", "维护者", "检测者", "管理者"]'),
('search-fill', '/home/smartops/search-fill', 'submenu', 'ops-full', '["操作者", "维护者", "检测者", "管理者"]'),
('history', '/home/smartops/history', 'submenu', 'ops-full', '["维护者", "检测者", "管理者"]'),
-- 备品备件
('spare-parts', NULL, 'sidebar', 'smartops', '["维护者", "管理者"]'),
('inventory', '/home/smartops/inventory', 'submenu', 'spare-parts', '["维护者", "管理者"]'),
('in-out', '/home/smartops/in-out', 'submenu', 'spare-parts', '["维护者", "管理者"]');
