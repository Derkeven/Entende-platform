"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"
import { ArrowUpRight, MessageCircle, Sparkles, Users, Compass, Feather } from "lucide-react"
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

const PILLARS = [
  { icon: MessageCircle, title: "Conversar", detail: "Trocar argumentos, não ataques." },
  { icon: Sparkles, title: "Descobrir", detail: "Encontrar ângulos inesperados." },
  { icon: Users, title: "Evoluir", detail: "Mudar de ideias também é avançar." },
]

export default function PostsPage() {
  const { data: session } = useSession()
  const [tab, setTab] = useState<Tab>("for-you")
  const activeTab = TABS.find((item) => item.key === tab)!

  return (
    <div className="min-h-screen">
      <header className="relative isolate overflow-hidden border-b border-border/70 px-5 pb-8 pt-7 md:px-8 md:pb-10 md:pt-10">
        <div aria-hidden="true" className="entende-soft-grid pointer-events-none absolute inset-0 -z-10 opacity-70" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 -z-10 h-80 w-80 rounded-full bg-primary/[0.09] blur-3xl" />

        <div className="relative mx-auto grid max-w-5xl items-center gap-8 lg:grid-cols-[1.2fr_.8fr]">
          <div>
            <div className="mb-5 flex items-center gap-3">
              <span className="entende-eyebrow inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                Um espaço para pensar em conjunto
              </span>
              <span className="hidden text-[10px] font-medium tracking-[0.16em] text-muted-foreground sm:inline">DORVAN · ME FAÇA ENTENDER</span>
            </div>

            <h1 className="max-w-2xl text-balance text-[2.35rem] font-semibold leading-[1.02] tracking-[-0.065em] md:text-[3.7rem]">
              As melhores ideias começam com uma <span className="relative inline-block text-primary">pergunta<span aria-hidden="true" className="absolute -bottom-1 left-0 h-[3px] w-full -rotate-2 rounded-full bg-primary/45" /></span>.
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-[1.8] text-muted-foreground md:text-base">
              Um lugar para partilhar o que pensas, pôr certezas à prova e descobrir perspetivas que ainda não tinhas considerado.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <Link href={session ? "/search" : "/trending"} className="group inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-xs font-bold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/25">
                <Compass className="h-4 w-4" /> {session ? "Explorar ideias" : "Ver em destaque"} <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
              <span className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/75 px-4 py-3 text-xs font-medium text-muted-foreground backdrop-blur">
                <Feather className="h-3.5 w-3.5 text-primary" /> Ideias em movimento
              </span>
            </div>
          </div>

          <div aria-hidden="true" className="relative mx-auto hidden aspect-square w-full max-w-[270px] lg:grid">
            <div className="entende-orbit absolute inset-0">
              <div className="relative grid h-36 w-36 place-items-center rounded-[2.4rem] border border-primary/20 bg-card/85 shadow-2xl shadow-primary/10 backdrop-blur">
                <span className="entende-wordmark text-[5.5rem] leading-none text-primary">e.</span>
                <span className="absolute -bottom-3 rounded-full border border-border bg-background px-3 py-1 text-[9px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Ideias em movimento</span>
              </div>
              <span className="absolute left-[12%] top-[22%] h-3 w-3 rounded-full bg-primary shadow-[0_0_0_7px_hsl(var(--primary)/.12)]" />
              <span className="absolute bottom-[20%] right-[13%] h-2.5 w-2.5 rounded-full bg-foreground/50" />
              <span className="absolute right-[18%] top-[13%] h-1.5 w-1.5 rounded-full bg-primary/60" />
            </div>
            <div className="absolute -bottom-1 -left-8 rounded-2xl border border-border/70 bg-card/90 px-4 py-3 shadow-lg backdrop-blur">
              <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-primary">Curiosidade aberta</p>
              <p className="mt-1 text-xs font-semibold">Toda perspetiva conta.</p>
            </div>
          </div>
        </div>

        <div className="relative mx-auto mt-9 grid max-w-5xl grid-cols-3 gap-2.5">
          {PILLARS.map(({ icon: Icon, title, detail }, index) => (
            <div key={title} className="entende-editorial-card min-w-0 p-3.5 md:p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span>
                <span className="text-[9px] font-bold tabular-nums text-muted-foreground/70">0{index + 1}</span>
              </div>
              <p className="text-xs font-bold md:text-sm">{title}</p>
              <p className="mt-1 hidden text-[11px] leading-relaxed text-muted-foreground sm:block">{detail}</p>
            </div>
          ))}
        </div>
      </header>

      <section className="border-b border-border/70 bg-card/70 px-5 py-3 md:px-8">\n        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">\n          <p className="text-xs text-muted-foreground">Dorvan é a comunidade do universo <strong className="font-semibold text-foreground">Me Faça Entender</strong>.</p>\n          <a href={process.env.NEXT_PUBLIC_MAIN_SITE_URL || "https://me-faca-entender-me-facam.vercel.app"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition-opacity hover:opacity-75">Conhecer o projeto principal <ArrowUpRight className="h-3.5 w-3.5" /></a>\n        </div>\n      </section>\n\n      {session && <section className="border-b border-border/70 py-4">
        <div className="mb-3 flex items-center justify-between px-5 md:px-8">
          <div>
            <p className="text-sm font-semibold">Acontece agora</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Pessoas e ideias em circulação</p>
          </div>
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-primary">Em comunidade</span>
        </div>
        <StoryRing />
      </section>}

      <section className="sticky top-14 z-30 border-b border-border/70 bg-background/90 backdrop-blur-xl">
        <div className="flex px-3 md:px-5">
          {TABS.filter(({ key }) => !!session || key === "for-you").map(({ key, label }) => (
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
              {tab === key && <span className="absolute bottom-0 left-1/2 h-[3px] w-10 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_12px_hsl(var(--primary)/.35)]" />}
            </button>
          ))}
        </div>
      </section>

      <section className="border-b border-border/70">
        <PostComposer />
      </section>

      <section className="pb-12 pt-5">
        <div className="mb-4 flex items-center justify-between px-5 md:px-8">
          <div>
            <p className="text-xs font-bold text-foreground">{activeTab.description}</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.15em] text-muted-foreground">A conversa continua</p>
          </div>
          <span className="text-[10px] font-semibold text-primary">DORVAN / FEED</span>
        </div>
        {tab === "following" ? <FeedList /> : <ForYouFeedList />}
      </section>
    </div>
  )
}
