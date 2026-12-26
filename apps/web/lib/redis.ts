import Redis from "ioredis"

const globalForRedis = globalThis as unknown as {
  redis: Redis | undefined
}

const redisConfigured = Boolean(process.env.REDIS_URL || process.env.REDIS_SENTINELS)

/**
 * Vercel/serverless environments must not silently fall back to localhost.
 * When Redis is not provisioned, keep database-backed features available and
 * make cache invalidation / realtime fan-out a safe no-op. Configure REDIS_URL
 * (or Redis Sentinel) to enable shared Redis functionality.
 */
function createDisabledRedis(): Redis {
  const pipeline = {
    del: () => pipeline,
    publish: () => pipeline,
    zremrangebyscore: () => pipeline,
    zadd: () => pipeline,
    zcard: () => pipeline,
    expire: () => pipeline,
    exec: async () => [],
  }

  return {
    status: "end",
    del: async () => 0,
    publish: async () => 0,
    get: async () => null,
    set: async () => "OK",
    setex: async () => "OK",
    pipeline: () => pipeline,
  } as unknown as Redis
}

function createRedisClient(): Redis {
  if (!redisConfigured) return createDisabledRedis()

  // Sentinel mode for production HA
  if (process.env.REDIS_SENTINELS) {
    const sentinels = process.env.REDIS_SENTINELS.split(",").map((s) => {
      const [host, port] = s.trim().split(":")
      return { host, port: parseInt(port ?? "26379", 10) }
    })
    return new Redis({
      sentinels,
      name: process.env.REDIS_SENTINEL_MASTER ?? "mymaster",
      maxRetriesPerRequest: 3,
      lazyConnect: true,
    })
  }

  return new Redis(process.env.REDIS_URL!, {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
  })
}

export const redis = globalForRedis.redis ?? createRedisClient()

if (process.env.NODE_ENV !== "production") globalForRedis.redis = redis
