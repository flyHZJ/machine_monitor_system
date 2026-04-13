import { test, expect } from '@playwright/test'

test.describe('用户认证流程', () => {
  test('登录页面应正确显示', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL('/login')
    await expect(page.getByText('机床感知调控系统')).toBeVisible()
    await expect(page.getByLabel('用户名')).toBeVisible()
    await expect(page.getByLabel('密码')).toBeVisible()
  })

  test('使用超级管理员账号登录成功', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('用户名').fill('ROOT')
    await page.getByLabel('密码').fill('SUNRISE1')
    await page.getByRole('button', { name: '登录' }).click()
    await expect(page).toHaveURL('/home')
    await expect(page.getByText('欢迎回来，ROOT')).toBeVisible()
  })

  test('使用错误密码登录失败', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('用户名').fill('ROOT')
    await page.getByLabel('密码').fill('wrongpassword')
    await page.getByRole('button', { name: '登录' }).click()
    await expect(page.getByText('用户名或密码错误')).toBeVisible()
  })

  test('注册新用户流程', async ({ page }) => {
    const testUserName = `testuser_${Date.now()}`

    await page.goto('/register')
    await page.getByLabel('管理员用户名').fill('ROOT')
    await page.getByLabel('管理员密码').fill('SUNRISE1')
    await page.getByRole('button', { name: '验证管理员身份' }).click()

    await expect(page.getByText('注册新用户')).toBeVisible()
    await page.getByLabel('用户名').fill(testUserName)
    await page.getByLabel('密码', { exact: true }).fill('testpass123')
    await page.getByLabel('确认密码').fill('testpass123')
    await page.getByLabel('部门').fill('测试部门')

    page.on('dialog', dialog => dialog.accept())
    await page.getByRole('button', { name: '注册' }).click()

    await expect(page).toHaveURL('/login')
  })

  test('退出登录功能', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('用户名').fill('ROOT')
    await page.getByLabel('密码').fill('SUNRISE1')
    await page.getByRole('button', { name: '登录' }).click()
    await expect(page).toHaveURL('/home')

    await page.getByRole('button', { name: '退出' }).click()
    await expect(page).toHaveURL('/login')
  })
})
