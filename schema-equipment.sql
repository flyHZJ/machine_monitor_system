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
