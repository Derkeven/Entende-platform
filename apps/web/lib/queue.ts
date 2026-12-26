import { Queue, Worker, type JobsOptions } from "bullmq"
import IORedis from "ioredis"

let _connection: IORedis | undefined

export function getQueueConnection(): IORedis {
  if (!process.env.REDIS_URL && !process.env.REDIS_SENTINELS) {
    throw new Error("REDIS_URL is required to run the Dorvan background worker.")
  }

  if (!_connection) {
    if (process.env.REDIS_SENTINELS) {
      const sentinels = process.env.REDIS_SENTINELS.split(",").map((s) => {
        const [host, port] = s.trim().split(":")
        return { host, port: parseInt(port ?? "26379", 10) }
      })
      _connection = new IORedis({
        sentinels,
        name: process.env.REDIS_SENTINEL_MASTER ?? "mymaster",
        maxRetriesPerRequest: null,
      })
    } else {
      _connection = new IORedis(process.env.REDIS_URL!, { maxRetriesPerRequest: null })
    }
  }

  return _connection
}

const defaultJobOptions: JobsOptions = {
  attempts: 3,
  backoff: { type: "exponential", delay: 1000 },
  removeOnComplete: { count: 1000 },
  removeOnFail: { count: 5000 },
}

// The web app can still render before Redis is connected. Background jobs are
// safely disabled until REDIS_URL is configured; the worker itself fails fast.
const disabledQueue = {
  add: async () => null,
} as unknown as Queue

export function createQueue(name: string): Queue {
  if (!process.env.REDIS_URL && !process.env.REDIS_SENTINELS) {
    return disabledQueue
  }

  return new Queue(name, {
    connection: getQueueConnection(),
    defaultJobOptions,
  })
}

export { Worker }
export type { JobsOptions }
