
"use client"

import { useState } from "react"
import {
  ArrowUpRight,
  Compass,
  Users,
  Sparkles,
  MessageCircle,
} from "lucide-react"

import { PostComposer } from "@/components/feed/PostComposer"
import { FeedList } from "@/components/feed/FeedList"
import { ForYouFeedList } from "@/components/feed/ForYouFeedList"
import { StoryRing } from "@/components/stories/StoryRing"
import { cn } from "@/lib/utils"

type Tab = "for-you" | "following"

const TABS: { key: Tab; label: string }[] = [
  { key: "for-you", label: "Explorar ideias" },
  { key: "following", label: "A acompanhar" },
]

export default function PostsPage() {
  const [tab, setTab] = useState<Tab>("for-you")

  return (
    <main className="min-h-screen space-y-0">

      {/* Community identity */}
      <header className="px-5 pt-7 pb-6 md:px-8">
        <div className="flex items-center justify-between gap-3 mb-7">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black tracking-[0.22em]">
              ENTENDE
            </span>
            <span className="text-muted-foreground">/</span>
            <span className="text-xs tracking-widest text-muted-foreground">
              COMUNIDADE
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-50" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Ideias em circulação
          </div>
        </div>

        <div className="max-w-2xl">
          <div className="flex items-center gap-2 mb-3 text-primary">
            <Sparkles size={17} />
            <span className="text-xs font-semibold uppercase tracking-[0.18em]">
              Um espaço para pensar
            </span>
          </div>

          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Ideias em movimento.
          </h1>

          <p className="mt-3 text-sm md:text-base text-muted-foreground leading-relaxed max-w-lg">
            Partilha pensamentos, descobre outras perspetivas e participa
            em conversas que fazem a diferença.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-7">
          <div className="rounded-xl border p-3">
            <MessageCircle size={17} className="text-primary mb-3" />
            <p className="text-sm font-medium">Conversar</p>
            <p className="text-xs text-muted-foreground mt-1">
              Troca de ideias
            </p>
          </div>

          <div className="rounded-xl border p-3">
            <Compass size={17} className="text-primary mb-3" />
            <p className="text-sm font-medium">Descobrir</p>
            <p className="text-xs text-muted-foreground mt-1">
              Novas perspetivas
            </p>
          </div>

          <div className="rounded-xl border p-3">
            <Users size={17} className="text-primary mb-3" />
            <p className="text-sm font-medium">Participar</p>
            <p className="text-xs text-muted-foreground mt-1">
              Uma comunidade
            </p>
          </div>
        </div>
      </header>

      {/* Stories */}
      <section className="border-y py-4">
        <div className="px-5 md:px-8 mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Agora na comunidade</h2>
          <ArrowUpRight size={16} className="text-muted-foreground" />
        </div>
        <StoryRing />
      </section>

      {/* Feed navigation */}
      <section className="sticky top-12 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="flex px-3 md:px-5">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                "relative flex-1 py-4 text-sm font-medium transition-colors",
                tab === key
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {label}

              {tab === key && (
                <span className="absolute bottom-0 left-1/2 h-0.5 w-12 -translate-x-1/2 rounded-full bg-primary" />
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Publication composer */}
      <section className="border-b">
        <PostComposer />
      </section>

      {/* Community feed */}
      <section className="pt-4 pb-10">
        {tab === "following" ? (
          <FeedList />
        ) : (
          <ForYouFeedList />
        )}
      </section>

    </main>
  )
}
