import { test, expect } from "@playwright/test"
import { loginAsAlice } from "./helpers/auth"

test.describe("Profile", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAlice(page)
  })

  test("navigate to own profile", async ({ page }) => {
    await page.goto("/profile/alice")
    // The sidebar user chip also shows "@alice"; assert on the profile header inside <main>
    await expect(page.getByRole("main").getByText("@alice", { exact: true })).toBeVisible()
  })

  test("profile shows books tab link", async ({ page }) => {
    await page.goto("/profile/alice")
    // The sidebar has a Books link too; check the showcase card inside <main>
    const booksLink = page.getByRole("main").getByRole("link", { name: /livros/i })
    await expect(booksLink).toBeVisible()
  })

  test("books page loads", async ({ page }) => {
    await page.goto("/profile/alice/books")
    // Should show BookShelf or "My Books" heading
    await expect(page.getByText(/livros/i).first()).toBeVisible({ timeout: 8_000 })
  })

  test("movies page loads", async ({ page }) => {
    await page.goto("/profile/alice/movies")
    await expect(page.getByText(/watchlist|movies/i).first()).toBeVisible({ timeout: 8_000 })
  })

  test("places page loads", async ({ page }) => {
    await page.goto("/profile/alice/places")
    await expect(page.getByText(/places/i).first()).toBeVisible({ timeout: 8_000 })
  })

  test("goals page loads", async ({ page }) => {
    await page.goto("/profile/alice/goals")
    await expect(page.getByText(/goals/i).first()).toBeVisible({ timeout: 8_000 })
  })

  test("add a goal", async ({ page }) => {
    await page.goto("/profile/alice/goals")

    const addButton = page.getByRole("button", { name: /adicionar objetivo/i })
    await expect(addButton).toBeVisible({ timeout: 8_000 })
    await addButton.click()

    // Modal should open
    await expect(page.getByRole("heading", { name: /adicionar objetivo/i })).toBeVisible()

    // Fill form
    await page.getByPlaceholder(/completar uma maratona|ex\./i).fill("Complete E2E test suite")
    await page.getByRole("button", { name: /adicionar objetivo/i }).click()

    // Goal should appear
    await expect(page.getByText("Complete E2E test suite")).toBeVisible({ timeout: 5_000 })
  })

  test("add a place (without Mapbox)", async ({ page }) => {
    await page.goto("/profile/alice/places")

    const addButton = page.getByRole("button", { name: /adicionar lugar/i })
    await expect(addButton).toBeVisible({ timeout: 8_000 })
    await addButton.click()

    await expect(page.getByRole("heading", { name: /adicionar lugar/i })).toBeVisible()

    // Cancel button should work
    await page.getByRole("button", { name: /cancelar/i }).click()
    await expect(page.getByRole("heading", { name: /adicionar lugar/i })).not.toBeVisible()
  })
})
