import { beforeEach, describe, expect, it, vi } from "vitest"

const { RedisMock } = vi.hoisted(() => ({ RedisMock: vi.fn() }))
vi.mock("ioredis", () => ({ default: RedisMock }))

describe("Redis fallback", () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
    vi.stubEnv("REDIS_URL", "")
    vi.stubEnv("REDIS_SENTINELS", "")
    delete (globalThis as unknown as { redis?: unknown }).redis
  })

  it("does not try localhost when Redis is not configured", async () => {
    const { redis } = await import("@/lib/redis")

    expect(RedisMock).not.toHaveBeenCalled()
    await expect(redis.del("cache:test")).resolves.toBe(0)
    await expect(redis.publish("activity:test", "{}")).resolves.toBe(0)
    await expect(redis.pipeline().exec()).resolves.toEqual([])
  })
})
