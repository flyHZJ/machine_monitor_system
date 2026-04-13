# 用户认证接口文档

**版本**: v1.0  
**日期**: 2025-04-13

## 接口概览

| 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|
| POST | /api/auth/login | 否 | 用户登录 |
| POST | /api/auth/verify-admin | 否 | 验证管理员身份 |
| POST | /api/auth/register | 否 | 注册新用户 |
| GET | /api/auth/me | 是 | 获取当前用户信息 |

## 通用响应格式

### 成功响应
```json
{
  "success": true,
  "data": { ... },
  "message": "操作成功"
}
```

### 错误响应
```json
{
  "success": false,
  "error": "错误描述",
  "code": "ERROR_CODE"
}
```

## 1. 用户登录

### 请求
```http
POST /api/auth/login
Content-Type: application/json

{
  "userName": "ROOT",
  "password": "SUNRISE1"
}
```

### 成功响应 (200)
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": 1,
      "userName": "ROOT",
      "role": "管理者",
      "department": "系统内置"
    }
  },
  "message": "登录成功"
}
```

## 2. 验证管理员身份

### 请求
```http
POST /api/auth/verify-admin
Content-Type: application/json

{
  "userName": "ROOT",
  "password": "SUNRISE1"
}
```

### 成功响应 (200)
```json
{
  "success": true,
  "data": {
    "verified": true,
    "adminName": "ROOT",
    "adminRole": "管理者"
  },
  "message": "管理员验证成功"
}
```

## 3. 注册新用户

### 请求
```http
POST /api/auth/register
Content-Type: application/json

{
  "adminName": "ROOT",
  "newUser": {
    "userName": "zhangsan",
    "password": "password123",
    "role": "操作者",
    "department": "生产部"
  }
}
```

### 成功响应 (201)
```json
{
  "success": true,
  "data": {
    "id": 2,
    "userName": "zhangsan",
    "role": "操作者",
    "department": "生产部"
  },
  "message": "用户注册成功"
}
```

## 4. 获取当前用户信息

### 请求
```http
GET /api/auth/me
Authorization: Bearer <token>
```

### 成功响应 (200)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "userName": "ROOT",
    "role": "管理者",
    "department": "系统内置"
  },
  "message": "获取成功"
}
```

## 错误码对照表

| 错误码 | 说明 | HTTP状态码 |
|--------|------|-----------|
| MISSING_CREDENTIALS | 缺少用户名或密码 | 400 |
| INVALID_CREDENTIALS | 用户名或密码错误 | 401 |
| MISSING_TOKEN | 缺少认证令牌 | 401 |
| INVALID_TOKEN | 令牌无效或已过期 | 401 |
| NOT_ADMIN | 非管理者角色 | 403 |
| USERNAME_EXISTS | 用户名已存在 | 409 |

## 测试账号

- 用户名: ROOT
- 密码: SUNRISE1
- 角色: 管理者
