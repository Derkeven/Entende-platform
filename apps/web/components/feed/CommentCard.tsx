"use client"

import { useState, memo } from "react"
import Link from "next/link"
import { ChevronDown, ChevronUp, Pin } from "lucide-react"
import { useSession } from "next-auth/react"
import { trpc } from "@/lib/trpc/client"
import { formatRelativeTime } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/common/UserAvatar"
import { CommentComposer } from "./CommentComposer"

const REACTION_OPTIONS = [
  { type: "DESTAQUE", emoji: "👆🏾", label: "Destacar", description: "Dar visibilidade a esta ideia." },
  { type: "AGRADECER", emoji: "🙏🏽", label: "Agradecer", description: "Reconhecer o contributo." },
  { type: "REFLETIR", emoji: "✍🏼", label: "Refletir", description: "Uma ideia que merece reflexão." },
  { type: "APOIAR", emoji: "🫶🏾", label: "Apoiar", description: "Mostrar apoio." },
  { type: "IRONIA", emoji: "🙃", label: "Ironia", description: "Receber com ironia ou humor." },
  { type: "DISCORDAR", emoji: "😑", label: "Discordar", description: "Mostrar desacordo." },
  { type: "INDICAR", emoji: "👇🏻", label: "Indicar", description: "Recomendar a outras pessoas." },
  { type: "APLAUSO", emoji: "👏🏿", label: "Aplaudir", description: "Aplaudir esta contribuição." },
] as const

const LEGACY_REACTIONS: Record<string, { emoji: string; label: string }> = {
  LIKE: { emoji: "👍", label: "Gostei" },
  LOVE: { emoji: "❤️", label: "Adorei" },
  CELEBRATE: { emoji: "🎉", label: "Incrível" },
  INSIGHTFUL: { emoji: "💡", label: "Inteligente" },
  CURIOUS: { emoji: "🤔", label: "Interessante" },
}

type ReactionType = typeof REACTION_OPTIONS[number]["type"] | keyof typeof LEGACY_REACTIONS

export interface CommentData {
  id: string
  content: string
  createdAt: Date | string
  postId: string
  author: {
    id: string
    name: string
    username: string
    avatarUrl: string | null
  }
  _count: { likes: number; replies: number }
  isLiked: boolean
  reactionType?: string | null
  reactionCounts?: Record<string, number>
  isPinned?: boolean
}

interface CommentCardProps {
  comment: CommentData
  onDeleted: (id: string) => void
}

export const CommentCard = memo(function CommentCard({ comment, onDeleted }: CommentCardProps) {
  const { data: session } = useSession()
  const [reactionType, setReactionType] = useState<string | null>(
    comment.reactionType ?? (comment.isLiked ? "LIKE" : null)
  )
  const [reactionCounts, setReactionCounts] = useState<Record<string, number>>(comment.reactionCounts ?? {})
  const [likeCount, setLikeCount] = useState(comment._count.likes)
  const [showPicker, setShowPicker] = useState(false)
  const [showReplies, setShowReplies] = useState(false)
  const [showReplyComposer, setShowReplyComposer] = useState(false)
  const [replyCount, setReplyCount] = useState(comment._count.replies)

  const utils = trpc.useUtils()

  const toggleReaction = trpc.post.toggleCommentReaction.useMutation({
    onMutate: ({ reactionType: nextType }) => {
      const previous = { reactionType, reactionCounts, likeCount }
      const next = reactionType === nextType ? null : (nextType ?? null)
      setReactionCounts((current) => {
        const updated = { ...current }
        if (reactionType) updated[reactionType] = Math.max(0, (updated[reactionType] ?? 0) - 1)
        if (next) updated[next] = (updated[next] ?? 0) + 1
        return updated
      })
      setReactionType(next)
      setLikeCount((count) => Math.max(0, count + (reactionType ? (next ? 0 : -1) : 1)))
      setShowPicker(false)
      return previous
    },
    onError: (_error, _variables, previous) => {
      if (!previous) return
      setReactionType(previous.reactionType)
      setReactionCounts(previous.reactionCounts)
      setLikeCount(previous.likeCount)
    },
    onSettled: () => {
      utils.post.getComments.invalidate({ postId: comment.postId })
    },
  })

  const deleteComment = trpc.post.deleteComment.useMutation({
    onSuccess: () => {
      utils.post.getComments.invalidate({ postId: comment.postId })
      utils.post.getById.invalidate({ id: comment.postId })
      onDeleted(comment.id)
    },
  })

  const isOwner = session?.user?.id === comment.author.id
  const selected = REACTION_OPTIONS.find((item) => item.type === reactionType)
  const legacy = reactionType ? LEGACY_REACTIONS[reactionType] : null
  const activeEmoji = selected?.emoji ?? legacy?.emoji ?? "👆🏾"
  const activeLabel = selected?.label ?? legacy?.label ?? "Reagir"
  const isReacted = reactionType !== null

  return (
    <div className={`flex gap-2.5 ${comment.isPinned ? "rounded-xl bg-primary/[0.035] p-2 -mx-2" : ""}`}>
      <Link href={`/profile/${comment.author.username}`} className="shrink-0 mt-0.5">
        <Avatar className="h-8 w-8">
          <AvatarImage src={comment.author.avatarUrl ?? ""} alt={comment.author.name} />
          <AvatarFallback className="text-xs">{comment.author.name[0].toUpperCase()}</AvatarFallback>
        </Avatar>
      </Link>

      <div className="flex-1 min-w-0">
        <div className="bg-muted/80 rounded-2xl px-3 py-2 inline-block max-w-full">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Link
              href={`/profile/${comment.author.username}`}
              className="text-xs font-semibold hover:underline"
            >
              {comment.author.name}
            </Link>
            {comment.isPinned && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold text-primary">
                <Pin className="h-2.5 w-2.5" /> Em destaque
              </span>
            )}
          </div>
          <p className="text-sm mt-0.5 whitespace-pre-wrap break-words leading-relaxed">{comment.content}</p>
        </div>

        <div className="flex items-center gap-2.5 mt-1 ml-1 flex-wrap">
          <span className="text-[11px] text-muted-foreground">{formatRelativeTime(comment.createdAt)}</span>

          <div className="relative" onMouseEnter={() => setShowPicker(true)} onMouseLeave={() => setShowPicker(false)}>
            {showPicker && session && (
              <div className="absolute bottom-full left-0 z-50 mb-2 w-[min(92vw,390px)] rounded-2xl border border-border/80 bg-popover/95 p-2 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-2 duration-150">
                <p className="px-2 pb-2 text-[10px] text-muted-foreground">Que valor tem este contributo?</p>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1">
                  {REACTION_OPTIONS.map((item) => {
                    const active = reactionType === item.type
                    return (
                      <button
                        key={item.type}
                        type="button"
                        title={item.description}
                        aria-label={item.label}
                        aria-pressed={active}
                        disabled={toggleReaction.isPending}
                        onClick={() => toggleReaction.mutate({ commentId: comment.id, reactionType: item.type })}
                        className={`group flex min-w-0 flex-col items-center gap-1 rounded-xl px-1 py-2 transition-all hover:-translate-y-0.5 hover:bg-accent ${active ? "bg-primary/10 ring-1 ring-primary/30" : ""}`}
                      >
                        <span className="text-[23px] leading-none transition-transform group-hover:scale-125">{item.emoji}</span>
                        <span className="w-full truncate text-center text-[9px] font-semibold text-muted-foreground">{item.label}</span>
                        {(reactionCounts[item.type] ?? 0) > 0 && (
                          <span className="text-[9px] tabular-nums text-muted-foreground">{reactionCounts[item.type]}</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
            <button
              type="button"
              className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] font-semibold transition-colors ${isReacted ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-primary hover:bg-accent"}`}
              onClick={() => toggleReaction.mutate({ commentId: comment.id, reactionType: "DESTAQUE" })}
              disabled={!session || toggleReaction.isPending}
              aria-label={isReacted ? `Alterar reação: ${activeLabel}` : "Escolher reação"}
              aria-expanded={showPicker}
            >
              <span className="text-sm">{isReacted ? activeEmoji : "＋"}</span>
              {likeCount > 0 ? likeCount : isReacted ? activeLabel : "Reagir"}
            </button>
            <button
              type="button"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              onClick={() => setShowPicker((value) => !value)}
              disabled={!session || toggleReaction.isPending}
              aria-label="Escolher outra reação"
              title="Escolher outra reação"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>

          {session && (
            <button
              className="text-[11px] font-semibold text-muted-foreground hover:text-foreground"
              onClick={() => setShowReplyComposer((p) => !p)}
            >
              Responder
            </button>
          )}

          {isOwner && (
            <button
              className="text-[11px] font-medium text-muted-foreground hover:text-destructive"
              onClick={() => deleteComment.mutate({ commentId: comment.id })}
              disabled={deleteComment.isPending}
            >
              Apagar
            </button>
          )}
        </div>

        {replyCount > 0 && (
          <button
            className="flex items-center gap-1 mt-1 ml-1 text-[11px] font-semibold text-primary hover:text-primary/80"
            onClick={() => setShowReplies((p) => !p)}
          >
            {showReplies ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            {showReplies ? "Ocultar" : "Ver"} {replyCount} {replyCount === 1 ? "resposta" : "respostas"}
          </button>
        )}

        {showReplyComposer && (
          <div className="mt-2">
            <CommentComposer
              postId={comment.postId}
              parentId={comment.id}
              placeholder={`Responder a ${comment.author.name}…`}
              onSuccess={() => {
                setReplyCount((p) => p + 1)
                setShowReplies(true)
                setShowReplyComposer(false)
              }}
              compact
            />
          </div>
        )}

        {showReplies && (
          <div className="mt-2 space-y-3 pl-3 border-l-2 border-primary/15">
            <RepliesList postId={comment.postId} parentId={comment.id} />
          </div>
        )}
      </div>
    </div>
  )
})

function RepliesList({ postId, parentId }: { postId: string; parentId: string }) {
  const { data, isLoading } = trpc.post.getComments.useQuery({ postId, parentId })

  if (isLoading) return null

  return (
    <>
      {(data?.comments ?? []).map((reply) => (
        <CommentCard
          key={reply.id}
          comment={{ ...reply, postId }}
          onDeleted={() => {}}
        />
      ))}
    </>
  )
}
