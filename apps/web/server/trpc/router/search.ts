import { z } from "zod"
import { router, authedProcedure } from "../trpc"
import { RATE_LIMITS } from "@/lib/rate-limit"
import {
  searchSimilarPosts,
  searchSimilarUsers,
  getRecommendedPosts,
  getRecommendedUsers,
} from "@/server/services/embedding.service"
import {
  getExcludedUserIds,
  batchGetInteractions,
  authorSelect,
  countSelect,
} from "@/server/services/social-graph.service"

export const searchRouter = router({
  // Private per-account search history. Never exposed in public profiles or feeds.
  getHistory: authedProcedure.query(async ({ ctx }) => {
    return ctx.db.searchHistory.findMany({
      where: { userId: ctx.session.user.id },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: { id: true, query: true, tab: true, createdAt: true },
    })
  }),

  recordHistory: authedProcedure
    .input(z.object({
      query: z.string().trim().min(2).max(120),
      tab: z.enum(["people", "posts", "hashtags", "questions"]).default("people"),
    }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id
      const query = input.query.replace(/\s+/g, " ").trim()
      const recent = await ctx.db.searchHistory.findFirst({
        where: { userId, query, tab: input.tab, createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) } },
        select: { id: true },
      })
      if (recent) {
        return ctx.db.searchHistory.update({ where: { id: recent.id }, data: { createdAt: new Date() } })
      }
      const saved = await ctx.db.searchHistory.create({
        data: { userId, query, tab: input.tab },
        select: { id: true, query: true, tab: true, createdAt: true },
      })
      const oldEntries = await ctx.db.searchHistory.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        skip: 100,
        select: { id: true },
      })
      if (oldEntries.length) {
        await ctx.db.searchHistory.deleteMany({ where: { id: { in: oldEntries.map((entry) => entry.id) }, userId } })
      }
      return saved
    }),

  deleteHistoryItem: authedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.searchHistory.deleteMany({ where: { id: input.id, userId: ctx.session.user.id } })
      return { success: true }
    }),

  clearHistory: authedProcedure.mutation(async ({ ctx }) => {
    await ctx.db.searchHistory.deleteMany({ where: { userId: ctx.session.user.id } })
    return { success: true }
  }),


  semanticPosts: authedProcedure
    .input(z.object({ query: z.string().min(1).max(500), limit: z.number().min(1).max(50).default(20) }))
    .query(async ({ ctx, input }) => {
      const userId = ctx.session.user.id
      await RATE_LIMITS.readFeed(userId)

      const excludedIds = await getExcludedUserIds(ctx.db, ctx.redis, userId)
      const results = await searchSimilarPosts(ctx.db, input.query, { limit: input.limit })

      const postIds = results.map((r) => r.entityId)
      if (postIds.length === 0) return { posts: [] }

      const posts = await ctx.db.post.findMany({
        where: { id: { in: postIds }, authorId: { notIn: excludedIds } },
        include: {
          author: { select: authorSelect },
          _count: { select: countSelect },
        },
      })

      const interactions = await batchGetInteractions(ctx.db, userId, posts.map((p) => p.id))

      // Preserve similarity ordering
      const postMap = new Map(posts.map((p) => [p.id, p]))
      const ordered = postIds
        .map((id) => postMap.get(id))
        .filter(Boolean)
        .map((p) => ({
          ...p!,
          ...(interactions.get(p!.id) ?? { isLiked: false, isShared: false, isBookmarked: false }),
        }))

      return { posts: ordered }
    }),

  semanticUsers: authedProcedure
    .input(z.object({ query: z.string().min(1).max(500), limit: z.number().min(1).max(50).default(20) }))
    .query(async ({ ctx, input }) => {
      const userId = ctx.session.user.id
      await RATE_LIMITS.readProfile(userId)

      const excludedIds = await getExcludedUserIds(ctx.db, ctx.redis, userId)
      const results = await searchSimilarUsers(ctx.db, input.query, {
        limit: input.limit,
        excludeUserIds: [userId, ...excludedIds],
      })

      const userIds = results.map((r) => r.entityId)
      if (userIds.length === 0) return { users: [] }

      const users = await ctx.db.user.findMany({
        where: { id: { in: userIds } },
        select: { ...authorSelect, bio: true, location: true },
      })

      const userMap = new Map(users.map((u) => [u.id, u]))
      const ordered = userIds.map((id) => userMap.get(id)).filter(Boolean)

      return { users: ordered }
    }),

  personalizedPosts: authedProcedure
    .input(z.object({ limit: z.number().min(1).max(30).default(12) }))
    .query(async ({ ctx, input }) => {
      const userId = ctx.session.user.id
      const history = await ctx.db.searchHistory.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { query: true },
      })
      const interests = await ctx.db.savedSearch.findMany({
        where: { userId, name: "interest" },
        select: { query: true },
        take: 12,
      })
      const personalQuery = [
        ...interests.map((item) => item.query.replace(/^interest:/, "")),
        ...history.map((item) => item.query),
      ].join(" ")
      const results = personalQuery
        ? await searchSimilarPosts(ctx.db, personalQuery, { limit: input.limit })
        : await getRecommendedPosts(ctx.db, userId, { limit: input.limit })
      if (!results.length) return { posts: [] }
      const excludedIds = await getExcludedUserIds(ctx.db, ctx.redis, userId)
      const ids = results.map((item) => item.entityId)
      const posts = await ctx.db.post.findMany({
        where: { id: { in: ids }, authorId: { notIn: excludedIds }, visibility: "PUBLIC" },
        include: { author: { select: authorSelect }, _count: { select: countSelect } },
      })
      const interactions = await batchGetInteractions(ctx.db, userId, posts.map((post) => post.id))
      const byId = new Map(posts.map((post) => [post.id, post]))
      return {
        posts: ids.map((id) => byId.get(id)).filter(Boolean).map((post) => ({
          ...post!,
          ...(interactions.get(post!.id) ?? { isLiked: false, isShared: false, isBookmarked: false }),
        })),
      }
    }),

  recommendedPosts: authedProcedure
    .input(z.object({ limit: z.number().min(1).max(50).default(20) }))
    .query(async ({ ctx, input }) => {
      const userId = ctx.session.user.id
      await RATE_LIMITS.readFeed(userId)

      const excludedIds = await getExcludedUserIds(ctx.db, ctx.redis, userId)
      const results = await getRecommendedPosts(ctx.db, userId, { limit: input.limit })

      const postIds = results.map((r) => r.entityId)
      if (postIds.length === 0) return { posts: [] }

      const posts = await ctx.db.post.findMany({
        where: { id: { in: postIds }, authorId: { notIn: excludedIds }, visibility: "PUBLIC" },
        include: {
          author: { select: authorSelect },
          _count: { select: countSelect },
        },
      })

      const interactions = await batchGetInteractions(ctx.db, userId, posts.map((p) => p.id))

      const postMap = new Map(posts.map((p) => [p.id, p]))
      const ordered = postIds
        .map((id) => postMap.get(id))
        .filter(Boolean)
        .map((p) => ({
          ...p!,
          ...(interactions.get(p!.id) ?? { isLiked: false, isShared: false, isBookmarked: false }),
        }))

      return { posts: ordered }
    }),

  recommendedUsers: authedProcedure
    .input(z.object({ limit: z.number().min(1).max(50).default(20) }))
    .query(async ({ ctx, input }) => {
      const userId = ctx.session.user.id
      await RATE_LIMITS.readProfile(userId)

      const excludedIds = await getExcludedUserIds(ctx.db, ctx.redis, userId)
      const results = await getRecommendedUsers(ctx.db, userId, {
        limit: input.limit,
        excludeUserIds: excludedIds,
      })

      const userIds = results.map((r) => r.entityId)
      if (userIds.length === 0) return { users: [] }

      const users = await ctx.db.user.findMany({
        where: { id: { in: userIds } },
        select: { ...authorSelect, bio: true, location: true },
      })

      const userMap = new Map(users.map((u) => [u.id, u]))
      const ordered = userIds.map((id) => userMap.get(id)).filter(Boolean)

      return { users: ordered }
    }),
})
