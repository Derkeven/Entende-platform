import { redis } from "./redis"
import { TRPCError } from "@trpc/server"

interface RateLimitOptions {
  /** Unique identifier for the bucket (e.g. userId + action) */
  key: string
  /** Max requests allowed within the window */
  limit: number
  /** Window size in seconds */
  windowSecs: number
}

const globalForRateLimit = globalThis as unknown as {
  rateLimitBuckets?: Map<string, number[]>
}
const localBuckets = globalForRateLimit.rateLimitBuckets ?? new Map<string, number[]>()
if (process.env.NODE_ENV !== "production") globalForRateLimit.rateLimitBuckets = localBuckets

function localRateLimit(key: string, limit: number, windowSecs: number, now: number): number {
  const windowStart = now - windowSecs * 1000
  const recent = (localBuckets.get(key) ?? []).filter((timestamp) => timestamp > windowStart)
  recent.push(now)
  localBuckets.set(key, recent)

  if (recent.length > limit) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: `Too many requests. Try again in ${windowSecs} seconds.`,
    })
  }

  return limit - recent.length
}

/**
 * Redis sliding-window limiter. When Redis is not configured yet, use a
 * best-effort per-instance fallback so the app can still build and run.
 * Configure REDIS_URL for shared, production-grade limits across instances.
 */
export async function rateLimit({ key, limit, windowSecs }: RateLimitOptions): Promise<number> {
  const now = Date.now()

  if (!process.env.REDIS_URL && !process.env.REDIS_SENTINELS) {
    return localRateLimit(key, limit, windowSecs, now)
  }

  const redisKey = `rl:${key}`
  const windowStart = now - windowSecs * 1000

  try {
    const pipeline = redis.pipeline()
    pipeline.zremrangebyscore(redisKey, 0, windowStart)
    pipeline.zadd(redisKey, now, `${now}-${Math.random()}`)
    pipeline.zcard(redisKey)
    pipeline.expire(redisKey, windowSecs + 1)

    const results = await pipeline.exec()
    const count = (results?.[2]?.[1] as number) ?? 1

    if (count > limit) {
      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message: `Too many requests. Try again in ${windowSecs} seconds.`,
      })
    }

    return limit - count
  } catch (error) {
    if (error instanceof TRPCError) throw error
    return localRateLimit(key, limit, windowSecs, now)
  }
}

/** Preset rate limiters for common actions */
export const RATE_LIMITS = {
  /** Post creation: 10 per minute */
  createPost: (userId: string) => rateLimit({ key: `${userId}:post`, limit: 10, windowSecs: 60 }),
  /** Comment: 30 per minute */
  comment: (userId: string) => rateLimit({ key: `${userId}:comment`, limit: 30, windowSecs: 60 }),
  /** Like: 60 per minute */
  like: (userId: string) => rateLimit({ key: `${userId}:like`, limit: 60, windowSecs: 60 }),
  /** Follow: 20 per minute */
  follow: (userId: string) => rateLimit({ key: `${userId}:follow`, limit: 20, windowSecs: 60 }),
  /** Showcase add (book/movie/place/goal): 30 per minute */
  showcaseAdd: (userId: string) => rateLimit({ key: `${userId}:showcase`, limit: 30, windowSecs: 60 }),
  /** Search (geocode, book search, etc.): 30 per minute */
  search: (userId: string) => rateLimit({ key: `${userId}:search`, limit: 30, windowSecs: 60 }),
  /** Direct message: 30 per minute */
  message: (userId: string) => rateLimit({ key: `${userId}:message`, limit: 30, windowSecs: 60 }),
  /** Feed reads: 60 per minute */
  readFeed: (userId: string) => rateLimit({ key: `${userId}:r:feed`, limit: 60, windowSecs: 60 }),
  /** Profile reads: 120 per minute */
  readProfile: (userId: string) => rateLimit({ key: `${userId}:r:profile`, limit: 120, windowSecs: 60 }),
  /** Notification reads: 60 per minute */
  readNotifications: (userId: string) => rateLimit({ key: `${userId}:r:notif`, limit: 60, windowSecs: 60 }),
} as const
