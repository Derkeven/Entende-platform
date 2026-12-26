"use client"

import { useState } from "react"
import { ArrowUpRight, MessageCircle, Sparkles, Users, Compass } from "lucide-react"
import Link from "next/link"
import { PostComposer } from "@/components/feed/PostComposer"
import { FeedList } from "@/components/feed/FeedList"
import { ForYouFeedList } from "@/components/feed/ForYouFeedList"
import { StoryRing } from "@/components/stories/StoryRing"
import { cn } from "@/lib/utils"

type Tab = "following" | "for-you"

const TABS: { key: Tab; label: string; description: string }[] = [
  { key: "for-you", label: "Para ti", description: "Ideias que podem despertar a tua curiosidade." },
  { key: "following", label: "A acompanhar", description: "O que as pessoas que segues estão a pensar." },
]

export default function PostsPage() {
  const [tab, setTab] = useState<Tab>("for-you")
  const activeTab = TABS.find((item) => item.key === tab)!

  return (
    <div className="min-h-screen">
      <header className="relative overflow-hidden border-b border-border/70 px-5 pb-6 pt-7 md:px-8 md:pt-9">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-primary/[0.07] blur-3xl" />
        <div className="relative">
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className="entende-eyebrow inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Comunidade aberta
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">Entende / 01</span>
          </div>

          <h1 className="max-w-2xl text-balance text-[2rem] font-semibold leading-[1.08] tracking-[-0.055em] md:text-[3.25rem]">
            Uma ideia pode <span className="text-primary">mudar</span> uma conversa.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
            Partilha o que pensas. Questiona o que sabes. Descobre perspetivas que ainda não tinhas considerado.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Link href="/search" className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-sm shadow-primary/20 transition-transform hover:-translate-y-0.5">
              <Compass className="h-4 w-4" /> Explorar ideias <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <span className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/70 px-3.5 py-2.5 text-xs font-medium text-muted-foreground">
              <MessageCircle className="h-3.5 w-3.5 text-primary" /> Conversas com propósito
            </span>
          </div>

          <div className="mt-7 grid max-w-xl grid-cols-3 gap-2">
            <div className="rounded-xl border border-border/70 bg-card/70 p-3">
              <MessageCircle className="mb-2 h-4 w-4 text-primary" />
              <p className="text-xs font-bold">Conversar</p>
              <p className="mt-1 text-[10px] leading-snug text-muted-foreground">Trocar argumentos</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-card/70 p-3">
              <Sparkles className="mb-2 h-4 w-4 text-primary" />
              <p className="text-xs font-bold">Descobrir</p>
              <p className="mt-1 text-[10px] leading-snug text-muted-foreground">Novas perspetivas</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-card/70 p-3">
              <Users className="mb-2 h-4 w-4 text-primary" />
              <p className="text-xs font-bold">Evoluir</p>
              <p className="mt-1 text-[10px] leading-snug text-muted-foreground">Pensar em conjunto</p>
            </div>
          </div>
        </div>
      </header>

      <section className="border-b border-border/70 py-4">
        <div className="mb-3 flex items-center justify-between px-5 md:px-8">
          <div>
            <p className="text-sm font-semibold">Acontece agora</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Pessoas e ideias em circulação</p>
          </div>
          <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
        </div>
        <StoryRing />
      </section>

      <section className="sticky top-14 z-30 border-b border-border/70 bg-background/90 backdrop-blur-xl">
        <div className="flex px-3 md:px-5">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              aria-pressed={tab === key}
              className={cn(
                "relative flex-1 py-4 text-sm font-semibold transition-colors",
                tab === key ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
              {tab === key && <span className="absolute bottom-0 left-1/2 h-[3px] w-10 -translate-x-1/2 rounded-full bg-primary" />}
            </button>
          ))}
        </div>
      </section>

      <section className="border-b border-border/70">
        <PostComposer />
      </section>

      <section className="pb-12 pt-4">
        <div className="mb-3 px-5 md:px-8">
          <p className="text-xs font-semibold text-foreground">{activeTab.description}</p>
        </div>
        {tab === "following" ? <FeedList /> : <ForYouFeedList />}
      </section>
    </div>
  )
}
