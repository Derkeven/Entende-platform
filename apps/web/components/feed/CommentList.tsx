"use client"

import { useState } from "react"
import { Loader2, MessageCircle, Sparkles } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { Button } from "@/components/ui/button"
import { CommentCard } from "./CommentCard"
import { Skeleton } from "@/components/ui/skeleton"

function CommentSkeleton() {
  return (
    <div className="flex gap-3 py-3">
      <Skeleton className="h-8 w-8 rounded-full shrink-0" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </div>
  )
}

interface CommentListProps {
  postId: string
}

export function CommentList({ postId }: CommentListProps) {
  const [sort, setSort] = useState<"top" | "newest" | "oldest">("top")
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    trpc.post.getComments.useInfiniteQuery(
      { postId, limit: 20, sort },
      { getNextPageParam: (last) => last.nextCursor }
    )

  const allComments = data?.pages.flatMap((p) =>
    p.comments.map((c) => ({ ...c, postId }))
  ) ?? []

  if (isLoading) {
    return (
      <div className="space-y-0 divide-y">
        <CommentSkeleton />
        <CommentSkeleton />
        <CommentSkeleton />
      </div>
    )
  }

  if (allComments.length === 0) {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <MessageCircle className="h-8 w-8 text-muted-foreground/30 mb-2" />
        <p className="text-sm text-muted-foreground">
          Ainda não há comentários. Inicia a conversa.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">A conversa</h3>
        </div>
        <div className="flex items-center gap-1 rounded-xl bg-muted/70 p-1" aria-label="Ordenar comentários">
          {([
            ["top", "Em destaque"],
            ["newest", "Recentes"],
            ["oldest", "Desde o início"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setSort(value)}
              aria-pressed={sort === value}
              className={`rounded-lg px-2.5 py-1.5 text-[10px] font-semibold transition-colors ${sort === value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {allComments.map((comment) => (
        <CommentCard
          key={comment.id}
          comment={comment}
          onDeleted={() => {}} // deletion handled via query invalidation inside CommentCard
        />
      ))}

      {hasNextPage && (
        <div className="flex justify-center pt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="text-primary text-sm"
          >
            {isFetchingNextPage
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : "Carregar mais comentários"}
          </Button>
        </div>
      )}
    </div>
  )
}
