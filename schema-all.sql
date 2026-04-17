-- =====================================================
-- 完整 Schema（自动生成，请勿手动编辑）
-- 生成时间: 2026-04-17T07:36:44.123Z
-- 合并文件: schema.sql, schema-equipment.sql, schema-offline.sql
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


-- ====== 来源: schema-offline.sql ======
-- ============================================================
-- 智能运维模块数据库 Schema
-- 模块说明：离线智能运维，包含部件管理、配置项目、运维策略、备件管理、运维数据记录、备件领用记录
-- 创建时间：2026-04-16
-- ============================================================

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
    dataType TEXT NOT NULL CHECK (dataType IN ('数字量', '字符串', '布尔量')),
    dataUnit TEXT,
    initialValue TEXT,
    remark TEXT,
    category TEXT NOT NULL CHECK (category IN ('basic', 'maintenance')),
    operationRole TEXT CHECK (operationRole IN ('操作者', '维护者', '检测者', '管理者')),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (partId) REFERENCES offline_parts(id) ON DELETE CASCADE,
    UNIQUE(partId, category, itemName)
);

-- 运维策略表
CREATE TABLE IF NOT EXISTS offline_maintenance_strategy (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    configItemId INTEGER NOT NULL,
    strategyType TEXT NOT NULL CHECK (strategyType IN ('threshold', 'boolean')),
    threshold REAL,
    frequencyDays INTEGER,
    defaultFrequencyDays INTEGER,
    trueFrequencyDays INTEGER,
    falseFrequencyDays INTEGER,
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
    FOREIGN KEY (partId) REFERENCES offline_parts(id) ON DELETE CASCADE,
    UNIQUE(partId, itemName)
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
    FOREIGN KEY (recordUserId) REFERENCES user_info(id) ON DELETE CASCADE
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
    FOREIGN KEY (recordUserId) REFERENCES user_info(id) ON DELETE CASCADE
);

-- ============================================================
-- 索引：优化查询性能
-- ============================================================

-- 配置项目表索引
CREATE INDEX IF NOT EXISTS idx_config_items_partId ON offline_config_items(partId);
CREATE INDEX IF NOT EXISTS idx_config_items_category ON offline_config_items(category);
CREATE INDEX IF NOT EXISTS idx_config_items_role ON offline_config_items(operationRole);

-- 运维策略表索引
CREATE INDEX IF NOT EXISTS idx_strategy_configItemId ON offline_maintenance_strategy(configItemId);

-- 运维数据记录表索引
CREATE INDEX IF NOT EXISTS idx_records_partId ON offline_data_record(partId);
CREATE INDEX IF NOT EXISTS idx_records_itemId ON offline_data_record(itemId);
CREATE INDEX IF NOT EXISTS idx_records_time ON offline_data_record(recordTime);

-- 备件领用记录表索引
CREATE INDEX IF NOT EXISTS idx_spare_records_partId ON offline_spare_record(partId);
CREATE INDEX IF NOT EXISTS idx_spare_records_time ON offline_spare_record(recordTime);
