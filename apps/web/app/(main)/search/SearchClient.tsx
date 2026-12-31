"use client"

import { useState, useEffect, useRef } from "react"
import { useSession } from "next-auth/react"
import { useSearchParams, useRouter } from "next/navigation"
import { Search, Loader2, Hash, TrendingUp, Users, Clock, X } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { UserCard } from "@/components/social/UserCard"
import { PostCard } from "@/components/feed/PostCard"
import { useDebounce } from "@/hooks/useDebounce"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { UserCardSkeleton, PostCardSkeleton, Skeleton } from "@/components/ui/skeleton"

type Tab = "people" | "posts" | "hashtags" | "questions"
const TABS: { key: Tab; label: string }[] = [
  { key: "people", label: "Pessoas" },
  { key: "posts", label: "Publicações" },
  { key: "hashtags", label: "Hashtags" },
  { key: "questions", label: "Perguntas" },
]

export function SearchClient() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { data: session } = useSession()

  const [query, setQuery] = useState(searchParams.get("q") ?? "")
  const [tab, setTab] = useState<Tab>((searchParams.get("tab") as Tab) ?? "people")
  const debouncedQuery = useDebounce(query, 300)
  const inputRef = useRef<HTMLInputElement>(null)
  const utils = trpc.useUtils()
  const history = trpc.search.getHistory.useQuery(undefined, { enabled: !!session?.user?.id, staleTime: 15_000 })
  const recordSearch = trpc.search.recordHistory.useMutation({ onSuccess: () => utils.search.getHistory.invalidate() })
  const recordSearchMutation = recordSearch.mutate
  const clearHistory = trpc.search.clearHistory.useMutation({ onSuccess: () => utils.search.getHistory.invalidate() })
  const deleteHistoryItem = trpc.search.deleteHistoryItem.useMutation({ onSuccess: () => utils.search.getHistory.invalidate() })

  useEffect(() => {
    const value = debouncedQuery.trim()
    if (session?.user?.id && value.length >= 2) recordSearchMutation({ query: value, tab })
  }, [debouncedQuery, tab, session?.user?.id, recordSearchMutation])

  // Sync state → URL
  useEffect(() => {
    const params = new URLSearchParams()
    if (debouncedQuery) params.set("q", debouncedQuery)
    if (tab !== "people") params.set("tab", tab)
    const qs = params.toString()
    router.replace(qs ? `/search?${qs}` : "/search", { scroll: false })
  }, [debouncedQuery, tab, router])

  const handleHashtagClick = (name: string) => {
    setQuery(`#${name}`)
    setTab("posts")
    inputRef.current?.focus()
  }

  return (
    <div className="space-y-4">
      {/* Search input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          ref={inputRef}
          type="text"
          placeholder="Pesquisar pessoas, publicações ou #hashtags…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 text-sm border rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          autoFocus
        />
        {query && (
          <button
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
            onClick={() => setQuery("")}
          >
            ✕
          </button>
        )}
      </div>

      {session?.user?.id && !debouncedQuery && (
        <section className="rounded-xl border bg-card p-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Clock className="h-4 w-4 text-muted-foreground" />
              Pesquisas recentes
              <span className="text-xs font-normal text-muted-foreground">Só tu podes ver</span>
            </div>
            {!!history.data?.length && <button onClick={() => clearHistory.mutate()} disabled={clearHistory.isPending} className="text-xs text-muted-foreground hover:text-destructive">Apagar tudo</button>}
          </div>
          {history.isLoading ? <p className="text-xs text-muted-foreground">A carregar histórico…</p> : history.data?.length ? (
            <div className="flex flex-wrap gap-2">
              {history.data.map((item) => (
                <div key={item.id} className="inline-flex items-center gap-1 rounded-full border bg-background pl-3 pr-1 py-1">
                  <button className="text-xs hover:text-primary" onClick={() => { setQuery(item.query); setTab(item.tab as Tab); inputRef.current?.focus() }}>{item.query}</button>
                  <button aria-label="Apagar pesquisa" onClick={() => deleteHistoryItem.mutate({ id: item.id })} className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-destructive"><X className="h-3 w-3" /></button>
                </div>
              ))}
            </div>
          ) : <p className="text-xs text-muted-foreground">As pesquisas que fizeres aparecerão aqui, de forma privada.</p>}
        </section>
      )}

      {/* Tabs */}
      <div className="flex border-b">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              "flex-1 py-2.5 text-sm font-medium transition-colors relative",
              tab === key
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
            {tab === key && (
              <span className="absolute bottom-0 left-2 right-2 h-[3px] rounded-full bg-primary" />
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "people" && <PeopleTab query={debouncedQuery} />}
      {tab === "posts" && <PostsTab query={debouncedQuery} />}
      {tab === "hashtags" && (
        <HashtagsTab query={debouncedQuery} onHashtagClick={handleHashtagClick} />
      )}
      {tab === "questions" && <QuestionsTab query={debouncedQuery} />}
    </div>
  )
}

// ─── People tab ───────────────────────────────────────────────────────────────

function PeopleTab({ query }: { query: string }) {
  const { data: results, isLoading: searching } = trpc.user.search.useQuery(
    { q: query },
    { enabled: query.length >= 1, staleTime: 60_000 }
  )
  const { data: suggestions } = trpc.user.getSuggestions.useQuery(undefined, {
    enabled: query.length === 0, staleTime: 60_000,
  })

  if (query.length === 0) {
    return (
      <Section title="Pessoas sugeridas para ti">
        {suggestions?.length ? (
          suggestions.map((u) => <UserCard key={u.id} user={u} />)
        ) : (
          <EmptyState icon={Users} text="Ainda não há sugestões." />
        )}
      </Section>
    )
  }

  if (searching) {
    return (
      <div className="rounded-xl border bg-card divide-y">
        <UserCardSkeleton />
        <UserCardSkeleton />
        <UserCardSkeleton />
      </div>
    )
  }

  return (
    <Section title={`Resultados para "${query}"`}>
      {results?.length ? (
        results.map((u) => <UserCard key={u.id} user={u} />)
      ) : (
        <EmptyState icon={Users} text="Não foram encontrados utilizadores." />
      )}
    </Section>
  )
}

// ─── Posts tab ────────────────────────────────────────────────────────────────

function PostsTab({ query }: { query: string }) {
  const isHashtag = query.startsWith("#")
  const q = isHashtag ? query.slice(1) : query

  if (!q) return <PersonalizedPosts />

  if (isHashtag) return <HashtagPostFeed tag={q} />
  return <KeywordPostFeed q={q} />
}

function PersonalizedPosts() {
  const { data: session } = useSession()
  const { data, isLoading } = trpc.search.personalizedPosts.useQuery({ limit: 12 }, { enabled: !!session?.user?.id, staleTime: 60_000 })
  if (!session?.user?.id) return <div className="py-12 text-center text-sm text-muted-foreground">Entra na tua conta para receber sugestões personalizadas.</div>
  if (isLoading) return <div className="rounded-xl border bg-card divide-y"><PostCardSkeleton /><PostCardSkeleton /></div>
  const posts = data?.posts ?? []
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold">Sugestões para ti</h3>
        <p className="text-xs text-muted-foreground">Ajustadas com base nas tuas pesquisas privadas e nos teus interesses.</p>
      </div>
      {posts.length ? (
        <div className="rounded-xl border bg-card divide-y">
          {posts.map((post) => <PostCard key={post.id} post={{ ...post, parentPost: null }} />)}
        </div>
      ) : (
        <div className="py-12 text-center space-y-2">
          <Search className="mx-auto h-6 w-6 text-muted-foreground" />
          <p className="text-sm font-medium">Começa por pesquisar um assunto</p>
          <p className="text-xs text-muted-foreground">À medida que exploras o Fala!, vamos ajustar estas sugestões aos teus interesses.</p>
        </div>
      )}
    </section>
  )
}
function KeywordPostFeed({ q }: { q: string }) {
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    trpc.post.search.useInfiniteQuery(
      { q, limit: 10 },
      { getNextPageParam: (last) => last.nextCursor, staleTime: 60_000 }
    )
  const posts = data?.pages.flatMap((p) => p.posts) ?? []

  if (isLoading) {
    return (
      <div className="rounded-xl border bg-card divide-y">
        <PostCardSkeleton />
        <PostCardSkeleton />
        <PostCardSkeleton />
      </div>
    )
  }
  if (!posts.length) return <EmptyState icon={Search} text={`Não foram encontradas publicações para "${q}".`} />

  return <PostFeed posts={posts} onLoadMore={fetchNextPage} hasMore={!!hasNextPage} loading={isFetchingNextPage} />
}

function HashtagPostFeed({ tag }: { tag: string }) {
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    trpc.post.searchByHashtag.useInfiniteQuery(
      { tag, limit: 10 },
      { getNextPageParam: (last) => last.nextCursor, staleTime: 60_000 }
    )
  const posts = data?.pages.flatMap((p) => p.posts) ?? []

  if (isLoading) {
    return (
      <div className="rounded-xl border bg-card divide-y">
        <PostCardSkeleton />
        <PostCardSkeleton />
        <PostCardSkeleton />
      </div>
    )
  }
  if (!posts.length) return <EmptyState icon={Hash} text={`Ainda não há publicações com #${tag}.`} />

  return (
    <>
      <p className="text-xs text-muted-foreground px-1">
        A mostrar publicações com <span className="font-semibold text-primary">#{tag}</span>
      </p>
      <PostFeed posts={posts} onLoadMore={fetchNextPage} hasMore={!!hasNextPage} loading={isFetchingNextPage} />
    </>
  )
}

function PostFeed({
  posts,
  onLoadMore,
  hasMore,
  loading,
}: {
  posts: React.ComponentProps<typeof PostCard>["post"][]
  onLoadMore: () => void
  hasMore: boolean
  loading: boolean
}) {
  return (
    <div className="rounded-xl border bg-card divide-y">
      {posts.map((p, i) => <PostCard key={p.id} post={p} style={{ animationDelay: `${Math.min(i, 5) * 50}ms` }} />)}
      {hasMore && (
        <div className="flex justify-center py-3">
          <Button variant="ghost" size="sm" onClick={onLoadMore} disabled={loading} className="text-primary">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ver mais"}
          </Button>
        </div>
      )}
    </div>
  )
}

function QuestionsTab({ query }: { query: string }) {
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    trpc.post.searchQuestions.useInfiniteQuery(
      { q: query || "?", limit: 10 },
      { enabled: query.trim().length >= 1, getNextPageParam: (last) => last.nextCursor, staleTime: 30_000 }
    )
  const posts = data?.pages.flatMap((page) => page.posts) ?? []
  if (!query.trim()) return <EmptyState icon={Search} text="Escreve um tema ou uma dúvida para encontrar perguntas da comunidade." />
  if (isLoading) return <div className="rounded-xl border bg-card divide-y"><PostCardSkeleton /><PostCardSkeleton /></div>
  if (!posts.length) return <EmptyState icon={Search} text={`Ainda não encontrámos perguntas sobre "${query}". Experimenta palavras mais simples ou um tema relacionado.`} />
  return <PostFeed posts={posts} onLoadMore={fetchNextPage} hasMore={!!hasNextPage} loading={isFetchingNextPage} />
}

// ─── Hashtags tab ─────────────────────────────────────────────────────────────

function HashtagsTab({
  query,
  onHashtagClick,
}: {
  query: string
  onHashtagClick: (name: string) => void
}) {
  const q = query.startsWith("#") ? query.slice(1) : query

  const { data: trending, isLoading: loadingTrend } = trpc.hashtag.getTrending.useQuery(
    { limit: 20 },
    { enabled: q.length === 0, staleTime: 60_000 }
  )
  const { data: searched, isLoading: loadingSearch } = trpc.hashtag.search.useQuery(
    { q },
    { enabled: q.length > 0, staleTime: 60_000 }
  )

  const tags = q ? searched : trending
  const isLoading = q ? loadingSearch : loadingTrend

  if (isLoading) {
    return (
      <div className="rounded-xl border bg-card divide-y">
        <div className="flex items-center gap-2 px-4 py-3">
          <Skeleton className="h-3.5 w-3.5 rounded" />
          <Skeleton className="h-3.5 w-40" />
        </div>
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4 rounded" />
              <Skeleton className="h-3.5 w-24" />
            </div>
            <Skeleton className="h-3 w-12" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="rounded-xl border bg-card divide-y">
      <div className="flex items-center gap-2 px-4 py-2.5">
        {q ? (
          <><Search className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground">Resultados para &ldquo;{q}&rdquo;</span></>
        ) : (
          <><TrendingUp className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground">Em destaque nas últimas 48 horas</span></>
        )}
      </div>

      {tags && tags.length > 0 ? (
        tags.map((tag) => (
          <button
            key={tag.name}
            onClick={() => onHashtagClick(tag.name)}
            className="w-full flex items-center justify-between px-4 py-3 hover:bg-accent/50 transition-colors text-left"
          >
            <div className="flex items-center gap-2">
              <Hash className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">#{tag.name}</span>
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              {tag.count.toLocaleString()} {tag.count === 1 ? "publicação" : "publicações"}
            </span>
          </button>
        ))
      ) : (
        <EmptyState icon={Hash} text={q ? `Não foram encontradas hashtags para "${q}".` : "Ainda não há hashtags em destaque."} />
      )}
    </div>
  )
}

// ─── Shared UI helpers ────────────────────────────────────────────────────────

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-xl border bg-card">
      <div className="flex items-center justify-between px-3 py-2 border-b">
        <p className="text-xs font-medium text-muted-foreground">{title}</p>
      </div>
      {children}
    </div>
  )
}

function EmptyState({ icon: Icon, text }: { icon: React.ComponentType<{ className?: string }>; text: string }) {
  return (
    <div className="flex flex-col items-center py-10 text-center px-3">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  )
}
