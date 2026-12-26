import { beforeEach, describe, expect, it, vi } from "vitest"

describe("Auth.js cookie configuration", () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubEnv("AUTH_URL", "https://fala-me-facam.vercel.app")
    vi.stubEnv("NEXTAUTH_URL", "")
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "")
  })

  it("uses secure host-only cookies when AUTH_URL is HTTPS", async () => {
    const { default: config } = await import("@/auth.config")

    expect(config.cookies?.csrfToken?.name).toBe("__Host-next-auth.csrf-token")
    expect(config.cookies?.csrfToken?.options?.secure).toBe(true)
  })
})
