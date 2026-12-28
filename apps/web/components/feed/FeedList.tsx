"use client"

import { useEffect, useRef } from "react"
import { Loader2, Feather } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { PostCard } from "./PostCard"
import { PostCardSkeleton } from "@/components/ui/skeleton"

export function FeedList() {
  const bottomRef = useRef<HTMLDivElement>(null)

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError } =
    trpc.post.getFeed.useInfiniteQuery(
      { limit: 20 },
      {
        getNextPageParam: (lastPage) => lastPage.nextCursor,
        initialCursor: undefined,
        staleTime: 5_000,
        refetchInterval: 15_000,
        refetchIntervalInBackground: false,
      }
    )

  // Infinite scroll via IntersectionObserver
  useEffect(() => {
    const el = bottomRef.current
    if (!el || !hasNextPage) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isFetchingNextPage) {
          fetchNextPage()
        }
      },
      { threshold: 0.1 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  if (isLoading) {
    return (
      <div className="rounded-xl border bg-card divide-y">
        <PostCardSkeleton />
        <PostCardSkeleton />
        <PostCardSkeleton />
        <PostCardSkeleton />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-8 text-center text-sm text-destructive">
        Não foi possível carregar as publicações. Actualiza a página e tenta novamente.
      </div>
    )
  }

  const posts = data?.pages.flatMap((page) => page.posts) ?? []

  if (posts.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-16 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Feather className="h-7 w-7 text-primary" />
        </div>
        <p className="font-medium">Ainda não há publicações</p>
        <p className="text-sm text-muted-foreground mt-1">Segue pessoas ou partilha uma ideia para começares!</p>
      </div>
    )
  }

  return (
    <div className="fala-feed-list rounded-xl border bg-card divide-y">
      {posts.map((post, i) => (
        <PostCard key={post.id} post={post} style={{ animationDelay: `${Math.min(i, 5) * 50}ms` }} />
      ))}

      <div ref={bottomRef} className="py-4 flex justify-center">
        {isFetchingNextPage && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
        {!hasNextPage && posts.length > 0 && (
          <p className="text-xs text-muted-foreground">Já viste todas as publicações</p>
        )}
      </div>
    </div>
  )
}
