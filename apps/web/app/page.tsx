
"use client"

import { useState } from "react"

import { PostComposer } from "@/components/feed/PostComposer"
import { FeedList } from "@/components/feed/FeedList"
import { ForYouFeedList } from "@/components/feed/ForYouFeedList"
import { StoryRing } from "@/components/stories/StoryRing"
import { cn } from "@/lib/utils"

type Tab = "discover" | "following"

const TABS: { key: Tab; label: string }[] = [
  { key: "discover", label: "Explorar ideias" },
  { key: "following", label: "A acompanhar" },
]

export default function PostsPage() {
  const [tab, setTab] = useState<Tab>("discover")

  return (
    <div className="min-h-screen">
      <section className="px-5 pt-8 pb-6 md:px-8">
        <div className="flex items-center gap-2 mb-4">
          <span className="h-2 w-2 rounded-full bg-primary" />
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            ENTENDE / COMUNIDADE
          </span>
        </div>

        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">
              Ideias em movimento.
            </h1>
            <p className="mt-2 text-sm md:text-base text-muted-foreground max-w-lg">
              Um espaço para descobrir perspectivas, partilhar conhecimento
              e participar em conversas que fazem pensar.
            </p>
          </div>
          <span className="hidden sm:block text-xs text-muted-foreground">
            Pensa. Partilha. Entende.
          </span>
        </div>
      </section>

      <div className="border-y">
        <div className="px-5 md:px-8 py-3">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold">Pessoas e ideias</h2>
              <p className="text-xs text-muted-foreground">
                Descobre o que a comunidade está a partilhar.
              </p>
            </div>
          </div>
          <StoryRing />
        </div>
      </div>

      <section>
        <div className="sticky top-12 z-30 border-b bg-background/95 backdrop-blur-md">
          <div className="flex px-5 md:px-8 gap-8">
            {TABS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={cn(
                  "relative py-4 text-sm font-medium transition-colors",
                  tab === key
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {label}
                {tab === key && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-primary" />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="border-b">
          <div className="px-3 md:px-5 py-3">
            <PostComposer />
          </div>
        </div>

        <div className="pt-4 pb-10">
          {tab === "following" ? (
            <FeedList />
          ) : (
            <ForYouFeedList />
          )}
        </div>
      </section>
    </div>
  )
}
