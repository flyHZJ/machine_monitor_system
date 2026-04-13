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
