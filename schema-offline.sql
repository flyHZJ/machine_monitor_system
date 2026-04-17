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
