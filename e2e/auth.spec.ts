import { test, expect } from "@playwright/test"

const TIMESTAMP = Date.now()
const TEST_USER = {
  name: "E2E Test User",
  username: `e2etest${TIMESTAMP}`,
  email: `e2e${TIMESTAMP}@test.com`,
  password: "TestPass123!",
}

test.describe("Autenticação", () => {
  test("regista uma nova conta", async ({ page }) => {
    await page.goto("/register")

    await page.getByLabel(/como te chamas/i).fill(TEST_USER.name)
    await page.getByLabel(/nome de utilizador/i).fill(TEST_USER.username)
    await page.getByLabel(/endereço de e-mail/i).fill(TEST_USER.email)
    await page.getByLabel(/^palavra-passe$/i).fill(TEST_USER.password)
    await page.getByLabel(/repete a palavra-passe/i).fill(TEST_USER.password)
    await page.getByRole("button", { name: /criar conta no fala/i }).click()

    await expect(page).toHaveURL(/\/posts/, { timeout: 15_000 })
  })

  test("inicia sessão com credenciais existentes", async ({ page }) => {
    await page.goto("/login")

    await page.getByLabel(/endereço de e-mail/i).fill("alice@example.com")
    await page.getByLabel(/palavra-passe/i).fill("Password1")
    await page.getByRole("button", { name: /entrar na comunidade/i }).click()

    await expect(page).toHaveURL(/\/posts/, { timeout: 15_000 })
  })

  test("redireciona utilizadores não autenticados para o login", async ({ page }) => {
    await page.goto("/feed")
    await expect(page).toHaveURL(/\/login/)
  })

  test("redireciona utilizadores autenticados para a página de publicações", async ({ page }) => {
    await page.goto("/login")
    await page.getByLabel(/endereço de e-mail/i).fill("alice@example.com")
    await page.getByLabel(/palavra-passe/i).fill("Password1")
    await page.getByRole("button", { name: /entrar na comunidade/i }).click()
    await expect(page).toHaveURL(/\/posts/, { timeout: 15_000 })

    await page.goto("/login")
    await expect(page).toHaveURL(/\/posts/)
  })
})
