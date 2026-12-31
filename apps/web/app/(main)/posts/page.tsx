"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import Link from "next/link"
import {
  ArrowRight, ArrowUpRight, BookOpen, Brain, Compass, Flame, Globe2,
  MessageCircle, Sparkles, Users, Cpu, GraduationCap, Landmark, Palette,
  RefreshCw, Lightbulb, Feather, ChevronRight,
} from "lucide-react"
import { PostComposer } from "@/components/feed/PostComposer"
import { FeedList } from "@/components/feed/FeedList"
import { ForYouFeedList } from "@/components/feed/ForYouFeedList"
import { StoryRing } from "@/components/stories/StoryRing"
import { cn } from "@/lib/utils"

type Tab = "for-you" | "following"

const TABS: { key: Tab; label: string; description: string }[] = [
  { key: "for-you", label: "Para ti", description: "Ideias e conversas que podem abrir novas perspetivas." },
  { key: "following", label: "A acompanhar", description: "O que as pessoas que escolheste acompanhar estão a partilhar." },
]

const TOPICS = [
  { label: "Tecnologia", icon: Cpu, query: "tecnologia", tone: "from-sky-500/20 to-cyan-500/5" },
  { label: "Sociedade", icon: Globe2, query: "sociedade", tone: "from-violet-500/20 to-fuchsia-500/5" },
  { label: "Educação", icon: GraduationCap, query: "educação", tone: "from-amber-500/20 to-orange-500/5" },
  { label: "Ciência", icon: Brain, query: "ciência", tone: "from-emerald-500/20 to-teal-500/5" },
  { label: "Cultura", icon: Palette, query: "cultura", tone: "from-rose-500/20 to-pink-500/5" },
  { label: "Atualidade", icon: Landmark, query: "atualidade", tone: "from-blue-500/20 to-indigo-500/5" },
]

const PROMPTS = [
  { category: "Tecnologia", question: "A inteligência artificial vai ampliar as capacidades humanas ou tornar-nos demasiado dependentes?", a: "Ampliar capacidades", b: "Criar dependência" },
  { category: "Educação", question: "A escola deve avaliar mais a capacidade de resolver problemas do que a memorização?", a: "Sim, competências primeiro", b: "Conhecimento também exige memória" },
  { category: "Sociedade", question: "As redes sociais aproximam pessoas ou tornam as relações mais superficiais?", a: "Aproximam", b: "Tornam superficiais" },
  { category: "Economia", question: "É mais importante aprender a poupar ou aprender a criar novas fontes de rendimento?", a: "Poupar melhor", b: "Criar rendimento" },
  { category: "Cultura", question: "A cultura popular deve ser analisada com o mesmo rigor que a cultura clássica?", a: "Sim, merece o mesmo rigor", b: "Há diferenças importantes" },
]

export default function PostsPage() {
  const { data: session } = useSession()
  const [tab, setTab] = useState<Tab>("for-you")
  const [promptIndex, setPromptIndex] = useState(0)
  const [selectedSide, setSelectedSide] = useState<"A" | "B" | null>(null)
  const activeTab = TABS.find((item) => item.key === tab)!

  // Alterna automaticamente as perguntas em destaque, como um pequeno palco de debate.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setPromptIndex((value) => (value + 1) % PROMPTS.length)
      setSelectedSide(null)
    }, 7000)
    return () => window.clearInterval(timer)
  }, [])
  const prompt = PROMPTS[promptIndex]

  return (
    <div className="min-h-screen bg-background">
      <header className="relative isolate overflow-hidden border-b border-border/70">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_12%_5%,hsl(var(--primary)/.16),transparent_42%),radial-gradient(ellipse_at_90%_75%,hsl(var(--primary)/.09),transparent_38%)]" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-[0.18] [background-image:linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)] [background-size:42px_42px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="mx-auto grid max-w-6xl gap-8 px-5 pb-9 pt-8 md:px-8 md:pb-12 md:pt-12 lg:grid-cols-[1.1fr_.9fr] lg:items-center">
          <div>
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                Fala! · comunidade de ideias
              </span>
              <span className="text-[10px] font-medium uppercase tracking-[.16em] text-muted-foreground">Do universo Me Faça Entender</span>
            </div>
            <h1 className="max-w-3xl text-balance text-[2.65rem] font-semibold leading-[.99] tracking-[-.065em] sm:text-5xl lg:text-[4.15rem]">
              Uma ideia ganha força quando encontra <span className="text-primary">outras perspetivas.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
              Publica o que pensas, participa em conversas, questiona certezas e descobre pessoas que olham para o mundo de outra maneira. Aqui, a curiosidade não termina na leitura.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/search" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:shadow-xl">
                <Compass className="h-4 w-4" /> Explorar a comunidade <ArrowUpRight className="h-4 w-4" />
              </Link>
              <a href="https://me-faca-entender.vercel.app" className="inline-flex items-center gap-2 rounded-full border border-border bg-card/75 px-5 py-3 text-sm font-semibold transition hover:border-primary/40 hover:bg-card">
                Conhecer o projeto principal <ArrowRight className="h-4 w-4" />
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-2"><MessageCircle className="h-4 w-4 text-primary" /> Conversas com contexto</span>
              <span className="inline-flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> Pessoas e comunidades</span>
              <span className="inline-flex items-center gap-2"><Lightbulb className="h-4 w-4 text-primary" /> Ideias em evolução</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[470px]">
            <div className="absolute -inset-5 rounded-[2.5rem] bg-primary/10 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-border/80 bg-card/95 p-5 shadow-2xl shadow-primary/10 sm:p-6 fala-prompt-stage">
              <div className="absolute inset-x-0 top-0 h-[3px] overflow-hidden bg-muted"><div key={promptIndex} className="fala-prompt-progress" /></div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.15em] text-primary"><Flame className="h-4 w-4" /> Pergunta em destaque</div>
                <span className="inline-flex items-center gap-2 rounded-full bg-muted px-2.5 py-1 text-[10px] text-muted-foreground"><i className="fala-live-dot" /> Em rotação</span>
              </div>
              <div key={promptIndex} className="fala-prompt-slide"><p className="mt-6 text-[10px] font-bold uppercase tracking-[.18em] text-muted-foreground">{prompt.category}</p>
              <h2 className="mt-2 text-xl font-semibold leading-snug tracking-tight sm:text-2xl">{prompt.question}</h2>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <button type="button" aria-pressed={selectedSide === "A"} onClick={() => setSelectedSide(selectedSide === "A" ? null : "A")} className={cn("min-w-0 rounded-2xl border p-3 text-left transition", selectedSide === "A" ? "border-primary bg-primary/15 ring-2 ring-primary/30" : "border-primary/25 bg-primary/[.07] hover:border-primary/60")}><span className="text-[9px] font-bold uppercase tracking-wider text-primary">Perspetiva A {selectedSide === "A" ? "· Selecionada" : ""}</span><p className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">{prompt.a}</p></button>
                <button type="button" aria-pressed={selectedSide === "B"} onClick={() => setSelectedSide(selectedSide === "B" ? null : "B")} className={cn("min-w-0 rounded-2xl border p-3 text-left transition", selectedSide === "B" ? "border-primary bg-primary/15 ring-2 ring-primary/30" : "border-border bg-muted/50 hover:border-primary/50")}><span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Perspetiva B {selectedSide === "B" ? "· Selecionada" : ""}</span><p className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">{prompt.b}</p></button>
              </div>
              <div className="mt-5 flex items-center justify-between gap-2 border-t border-border/70 pt-4">
                <button type="button" onClick={() => { setPromptIndex((value) => (value + 1) % PROMPTS.length); setSelectedSide(null) }} className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground transition hover:text-foreground">
                  <RefreshCw className="h-3.5 w-3.5" /> Outra pergunta
                </button>
                <Link href={`/search?q=${encodeURIComponent(prompt.question)}`} className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
                  Explorar argumentos <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">Uma boa discussão começa por ouvir argumentos diferentes. Não precisas de vencer a conversa para aprender com ela.</p></div>
            </div>
            <div className="absolute -bottom-4 -left-3 hidden rounded-2xl border border-border bg-background px-4 py-3 shadow-lg sm:block">
              <p className="text-[9px] font-bold uppercase tracking-[.16em] text-muted-foreground">A ideia central</p>
              <p className="mt-1 text-xs font-semibold">Discordar também pode aproximar.</p>
            </div>
          </div>
        </div>
      </header>

      <section className="fala-conversation-map border-b border-border/70 bg-card/50" aria-label="Como funciona uma boa conversa">
        <div className="mx-auto max-w-6xl px-5 py-7 md:px-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">Uma conversa com propósito</p><h2 className="mt-1 text-xl font-semibold tracking-tight">Da curiosidade à compreensão.</h2></div><span className="text-xs text-muted-foreground">Ouvir · questionar · argumentar · aprender</span></div>
          <div className="fala-conversation-flow">
            <div><span className="fala-flow-icon"><MessageCircle /></span><b>Ouvir</b><small>Dar espaço a outra perspetiva.</small></div><i aria-hidden="true">→</i>
            <div><span className="fala-flow-icon"><Compass /></span><b>Questionar</b><small>Procurar contexto e evidências.</small></div><i aria-hidden="true">→</i>
            <div><span className="fala-flow-icon"><Brain /></span><b>Argumentar</b><small>Explicar por que pensamos assim.</small></div><i aria-hidden="true">→</i>
            <div><span className="fala-flow-icon"><Lightbulb /></span><b>Compreender</b><small>Aprender mesmo quando discordamos.</small></div>
          </div>
        </div>
      </section>
      <section className="border-b border-border/70 bg-card/50">
        <div className="mx-auto max-w-6xl px-5 py-6 md:px-8">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">Explorar por interesse</p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight">Há muitas formas de entrar na conversa.</h2>
            </div>
            <Link href="/search" className="hidden items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-primary sm:inline-flex">Ver tudo <ChevronRight className="h-4 w-4" /></Link>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {TOPICS.map(({ label, icon: Icon, query, tone }) => (
              <Link key={label} href={`/search?q=${encodeURIComponent(query)}`} className={cn("group relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br p-3.5 transition duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg", tone)}>
                <Icon className="h-5 w-5 text-foreground/75 transition group-hover:scale-110 group-hover:text-primary" />
                <p className="mt-4 text-sm font-semibold">{label}</p>
                <span className="absolute right-3 top-3 opacity-0 transition group-hover:opacity-100"><ArrowUpRight className="h-4 w-4" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {session && (
        <section className="border-b border-border/70 py-4">
          <div className="mx-auto mb-3 flex max-w-6xl items-center justify-between px-5 md:px-8">
            <div><p className="text-sm font-semibold">A comunidade em movimento</p><p className="mt-0.5 text-[11px] text-muted-foreground">Pessoas e ideias em circulação</p></div>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-primary">Agora</span>
          </div>
          <StoryRing />
        </section>
      )}

      <section id="feed" className="mx-auto max-w-6xl px-4 pb-16 pt-7 md:px-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">O coração do Fala!</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Ideias, conversas e descobertas</h2>
            <p className="mt-1 text-sm text-muted-foreground">{session ? "Acompanha a comunidade e participa nas conversas." : "Explora publicações públicas. Cria uma conta para participar."}</p>
          </div>
          <Link href="/trending" className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground transition hover:border-primary/40 hover:text-primary">
            <Flame className="h-4 w-4" /> Em destaque
          </Link>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            {session && (
              <div className="mb-4 rounded-2xl border border-border/80 bg-card p-3 shadow-sm sm:p-4">
                <PostComposer />
              </div>
            )}

            <div className="sticky top-14 z-30 mb-4 rounded-2xl border border-border/80 bg-background/90 px-2 shadow-sm backdrop-blur-xl">
              <div className="flex">
                {(session ? TABS : TABS.slice(0, 1)).map(({ key, label }) => (
                  <button key={key} type="button" onClick={() => setTab(key)} aria-pressed={tab === key} className={cn("relative flex-1 py-3.5 text-sm font-semibold transition-colors", tab === key ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                    {label}
                    {tab === key && <span className="absolute bottom-0 left-1/2 h-[3px] w-10 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_12px_hsl(var(--primary)/.35)]" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-3 flex items-center justify-between px-1">
              <p className="text-xs font-medium text-muted-foreground">{activeTab.description}</p>
              <span className="text-[9px] font-bold uppercase tracking-[.16em] text-primary">Fala! / Feed</span>
            </div>
            {!session ? <FeedList /> : tab === "following" ? <FeedList /> : <ForYouFeedList />}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-20">
            <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-sm">
              <div className="flex items-center gap-2"><Compass className="h-4 w-4 text-primary" /><h3 className="text-sm font-semibold">Descobrir</h3></div>
              <div className="mt-3 space-y-1">
                <Link href="/search" className="flex items-center justify-between rounded-xl px-2.5 py-2.5 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"><span>Encontrar pessoas e ideias</span><ArrowUpRight className="h-4 w-4" /></Link>
                <Link href="/trending" className="flex items-center justify-between rounded-xl px-2.5 py-2.5 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"><span>Conversas em destaque</span><ArrowUpRight className="h-4 w-4" /></Link>
                {session && <Link href="/collections" className="flex items-center justify-between rounded-xl px-2.5 py-2.5 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"><span>As minhas coleções</span><ArrowUpRight className="h-4 w-4" /></Link>}
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card p-4">
              <div className="flex items-center gap-2 text-primary"><BookOpen className="h-4 w-4" /><span className="text-[10px] font-bold uppercase tracking-[.16em]">Aprender e conversar</span></div>
              <h3 className="mt-3 text-lg font-semibold leading-snug">Uma boa leitura pode ser o início de um grande debate.</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Descobre explicações, artigos e temas no Me Faça Entender. Depois, traz as tuas perguntas para a comunidade.</p>
              <a href="https://me-faca-entender.vercel.app" className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-primary hover:underline">Visitar Me Faça Entender <ArrowUpRight className="h-3.5 w-3.5" /></a>
            </div>

            <div className="rounded-2xl border border-border/80 bg-card p-4">
              <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /><h3 className="text-sm font-semibold">O espírito Fala!</h3></div>
              <ul className="mt-3 space-y-3 text-xs leading-relaxed text-muted-foreground">
                <li className="flex gap-2"><MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>Argumenta com ideias, não com ataques pessoais.</span></li>
                <li className="flex gap-2"><Users className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>Escuta perspetivas diferentes antes de responder.</span></li>
                <li className="flex gap-2"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>Mudar de opinião perante bons argumentos também é evoluir.</span></li>
              </ul>
            </div>

            <div className="rounded-2xl border border-border/70 bg-muted/35 p-4">
              <div className="flex items-center gap-2 text-muted-foreground"><Feather className="h-4 w-4" /><span className="text-[10px] font-bold uppercase tracking-[.16em]">Uma comunidade em construção</span></div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">O Fala! liga pessoas, ideias e debates num espaço aberto à descoberta. A participação completa é reservada a contas registadas.</p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  )
}
