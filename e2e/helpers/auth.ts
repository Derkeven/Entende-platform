import type { Page } from "@playwright/test"

/** Redirect localhost:3080 navigations back to localhost:3000 (NEXTAUTH_URL mismatch in Docker) */
async function patchNextAuthRedirects(page: Page) {
  await page.route("**", (route) => {
    const url = route.request().url()
    if (url.startsWith("http://localhost:3080/")) {
      route.continue({ url: url.replace("http://localhost:3080/", "http://localhost:3000/") })
    } else {
      route.continue()
    }
  })
}

/** Login as Alice (seeded user) and return to the feed */
export async function loginAsAlice(page: Page) {
  await patchNextAuthRedirects(page)
  await page.goto("http://localhost:3000/login")
  await page.locator("#email").fill("alice@example.com")
  await page.locator("#password").fill("Password1")
  await page.getByRole("button", { name: /entrar na comunidade/i }).click()
  // Sign-in goes /login -> /feed -> /posts; wait until we have left the login page.
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 20_000 })
  // Seeded users may have an incomplete optional profile. Dismiss the onboarding
  // dialog in E2E so it does not cover the feature under test.
  const onboarding = page.getByRole("dialog", { name: /vamos preparar o teu espaço/i })
  try {
    await onboarding.waitFor({ state: "visible", timeout: 10_000 })
    const close = onboarding.locator('[aria-label="Fechar por agora"]')
    if (await close.isVisible().catch(() => false)) {
      await close.click({ force: true })
    } else {
      await onboarding.getByRole("button", { name: /fazer mais tarde/i }).click({ force: true })
    }
    await onboarding.waitFor({ state: "hidden", timeout: 5_000 })
  } catch {
    // A completed profile has no onboarding dialog. If present, it must not block feature tests.
    await page.keyboard.press("Escape").catch(() => undefined)
  }
}

/** Login as Bob (seeded user) */
export async function loginAsBob(page: Page) {
  await patchNextAuthRedirects(page)
  await page.goto("http://localhost:3000/login")
  await page.locator("#email").fill("bob@example.com")
  await page.locator("#password").fill("Password1")
  await page.getByRole("button", { name: /entrar na comunidade/i }).click()
  // Sign-in goes /login -> /feed -> /posts; wait until we have left the login page.
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 20_000 })
  // Seeded users may have an incomplete optional profile. Dismiss the onboarding
  // dialog in E2E so it does not cover the feature under test.
  const onboarding = page.getByRole("dialog", { name: /vamos preparar o teu espaço/i })
  try {
    await onboarding.waitFor({ state: "visible", timeout: 10_000 })
    await onboarding.getByRole("button", { name: /fazer mais tarde|fechar por agora/i }).first().click()
  } catch {
    // The dialog is optional and may not appear for a completed profile.
  }
}
