import { eventBus } from "../event-bus"
import { db } from "@/lib/db"
import { redis } from "@/lib/redis"
import { logger } from "@/lib/logger"

async function broadcastActivityToFollowers(authorId: string, payload: object, notification: { type: "POST_PUBLISHED" | "LIKE_POST" | "SHARE" | "COMMENT"; entityType: string; entityId: string }) {
  try {
    const followers = await db.follow.findMany({
      where: { followingId: authorId },
      select: { followerId: true },
      take: 500,
    })
    if (!followers.length) return
    const now = new Date()
    await db.notification.createMany({
      data: followers.filter(({ followerId }) => followerId !== (payload as { actorId?: string }).actorId).map(({ followerId }) => ({
        recipientId: followerId,
        actorId: (payload as { actorId?: string }).actorId ?? authorId,
        type: notification.type,
        entityType: notification.entityType,
        entityId: notification.entityId,
        data: { activity: true },
        createdAt: now,
      })),
    })
    const pipeline = redis.pipeline()
    for (const { followerId } of followers) pipeline.publish(`activity:${followerId}`, JSON.stringify(payload))
    await pipeline.exec()
  } catch (err) {
    logger.error({ err, authorId }, "Activity broadcast failed")
  }
}

export function registerActivityHandlers() {
  eventBus.on("post.created", async ({ postId, authorId }) => {
    const post = await db.post.findUnique({
      where: { id: postId },
      select: { content: true, author: { select: { name: true, username: true, avatarUrl: true, isVerified: true } } },
    })
    if (!post) return
    await broadcastActivityToFollowers(authorId, {
      id: `post-${postId}`, type: "post", actorId: authorId,
      actorName: post.author.name, actorUsername: post.author.username,
      actorAvatar: post.author.avatarUrl, actorVerified: post.author.isVerified,
      text: post.content?.slice(0, 80) ?? "", postId, createdAt: new Date().toISOString(),
    }, { type: "POST_PUBLISHED", entityType: "post", entityId: postId })
  })

  eventBus.on("post.liked", async ({ postId, actorId }) => {
    const [actor, post] = await Promise.all([
      db.user.findUnique({ where: { id: actorId }, select: { name: true, username: true, avatarUrl: true, isVerified: true } }),
      db.post.findUnique({ where: { id: postId }, select: { content: true } }),
    ])
    if (!actor || !post) return
    await broadcastActivityToFollowers(actorId, {
      id: `like-${actorId}-${postId}`, type: "like", actorId,
      actorName: actor.name, actorUsername: actor.username, actorAvatar: actor.avatarUrl,
      actorVerified: actor.isVerified, text: post.content?.slice(0, 60) ?? "",
      postId, createdAt: new Date().toISOString(),
    }, { type: "LIKE_POST", entityType: "post", entityId: postId })
  })

  eventBus.on("post.shared", async ({ postId, actorId }) => {
    const actor = await db.user.findUnique({ where: { id: actorId }, select: { name: true, username: true, avatarUrl: true, isVerified: true } })
    if (!actor) return
    await broadcastActivityToFollowers(actorId, {
      id: `share-${actorId}-${postId}`, type: "share", actorId,
      actorName: actor.name, actorUsername: actor.username, actorAvatar: actor.avatarUrl,
      actorVerified: actor.isVerified, postId, createdAt: new Date().toISOString(),
    }, { type: "SHARE", entityType: "post", entityId: postId })
  })

  eventBus.on("comment.created", async ({ commentId, postId, actorId }) => {
    const actor = await db.user.findUnique({ where: { id: actorId }, select: { name: true, username: true, avatarUrl: true, isVerified: true } })
    if (!actor) return
    await broadcastActivityToFollowers(actorId, {
      id: `comment-${commentId}`, type: "comment", actorId,
      actorName: actor.name, actorUsername: actor.username, actorAvatar: actor.avatarUrl,
      actorVerified: actor.isVerified, postId, createdAt: new Date().toISOString(),
    }, { type: "COMMENT", entityType: "post", entityId: postId })
  })
}
