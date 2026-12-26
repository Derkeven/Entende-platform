"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowUpRight, MessagesSquare, Sparkles, Users, Brain, Cpu, GraduationCap, Globe2, Landmark, Palette } from "lucide-react"
import { cn } from "@/lib/utils"

const DEBATES = [
  { id:"ia-humanidade", category:"Tecnologia", question:"A inteligência artificial vai ampliar as capacidades humanas ou tornar-nos demasiado dependentes?", context:"O desafio não é apenas o que a tecnologia consegue fazer, mas como escolhemos utilizá-la.", a:"Ampliar capacidades", b:"Criar dependência", icon:Cpu },
  { id:"educacao", category:"Educação", question:"A escola deve avaliar mais a capacidade de resolver problemas do que a memorização?", context:"Conhecimento, pensamento crítico e capacidade de aplicar o que aprendemos podem complementar-se.", a:"Competências primeiro", b:"Memória também importa", icon:GraduationCap },
  { id:"redes-sociais", category:"Sociedade", question:"As redes sociais aproximam pessoas ou tornam as relações mais superficiais?", context:"A mesma plataforma pode criar comunidades e, ao mesmo tempo, incentivar interações rápidas.", a:"Aproximam", b:"Tornam superficiais", icon:Users },
  { id:"dinheiro", category:"Economia", question:"É mais importante aprender a poupar ou aprender a criar novas fontes de rendimento?", context:"A estabilidade financeira envolve gestão, oportunidades, risco e contexto.", a:"Poupar melhor", b:"Criar rendimento", icon:Landmark },
  { id:"cultura", category:"Cultura", question:"A cultura popular merece o mesmo rigor de análise que a cultura clássica?", context:"Cinema, música, anime, memes e literatura refletem épocas, identidades e escolhas.", a:"Sim, merece", b:"Há diferenças", icon:Palette },
  { id:"ambiente", category:"Ambiente", question:"A responsabilidade ambiental deve começar pelas escolhas individuais ou pelas grandes instituições?", context:"Há decisões pessoais importantes, mas também sistemas de energia, transporte, produção e políticas públicas.", a:"Começar por cada pessoa", b:"Mudar os sistemas", icon:Globe2 },
  { id:"privacidade", category:"Tecnologia", question:"A segurança digital justifica limitar algumas formas de recolha de dados?", context:"Personalização, conveniência, privacidade e segurança nem sempre apontam na mesma direção.", a:"Privacidade primeiro", b:"Equilibrar conveniência", icon:Brain },
  { id:"cidade", category:"Sociedade", question:"O crescimento das cidades melhora oportunidades ou aumenta desigualdades?", context:"Emprego, habitação, transportes, serviços e planeamento influenciam a experiência urbana.", a:"Mais oportunidades", b:"Mais desigualdades", icon:Globe2 },
]

const CATEGORIES = ["Todos", ...Array.from(new Set(DEBATES.map((item) => item.category)))]

export default function DebatesPage() {
  const [category, setCategory] = useState("Todos")
  const visible = useMemo(() => DEBATES.filter((item) => category === "Todos" || item.category === category), [category])

  return (
    <main className="min-h-screen px-4 pb-16 pt-7 md:px-8">
      <div className="mx-auto max-w-5xl">
        <section className="relative overflow-hidden rounded-[2rem] border border-border bg-card px-5 py-8 shadow-sm sm:px-8 sm:py-10">
          <div aria-hidden="true" className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-primary"><MessagesSquare className="h-3.5 w-3.5" /> Ideias em confronto</p>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.02] tracking-[-.06em] sm:text-5xl">Debater não é vencer. É <span className="text-primary">compreender melhor.</span></h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">Encontra perguntas que merecem mais do que uma resposta rápida. Explora perspetivas, procura argumentos e leva a conversa para a comunidade.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/posts" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition hover:-translate-y-0.5">Partilhar uma perspetiva <ArrowUpRight className="h-4 w-4" /></Link>
              <Link href="/trending" className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-semibold transition hover:border-primary/40">Ver conversas em destaque</Link>
            </div>
          </div>
        </section>

        <section className="mt-9">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">Perguntas abertas</p><h2 className="mt-1 text-2xl font-semibold tracking-tight">Escolhe um tema para explorar</h2><p className="mt-1 text-sm text-muted-foreground">Estas perguntas são pontos de partida; os argumentos e respostas pertencem à comunidade.</p></div>
            <span className="inline-flex items-center gap-2 text-xs text-muted-foreground"><Sparkles className="h-4 w-4 text-primary" /> {DEBATES.length} temas sugeridos</span>
          </div>
          <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
            {CATEGORIES.map((item) => <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item} className={cn("shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition", category === item ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground")}>{item}</button>)}
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {visible.map((item, index) => {
              const Icon = item.icon
              const search = `/search?q=${encodeURIComponent(item.question)}`
              return (
                <article key={item.id} className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm transition hover:-translate-y-1 hover:border-primary/35 hover:shadow-lg">
                  <div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.16em] text-primary"><Icon className="h-4 w-4" /> {item.category}</span><span className="text-[10px] tabular-nums text-muted-foreground">TEMA {String(index+1).padStart(2,"0")}</span></div>
                  <h3 className="mt-4 text-lg font-semibold leading-snug tracking-tight">{item.question}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.context}</p>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <div className="rounded-xl border border-primary/20 bg-primary/[.06] p-3"><span className="text-[9px] font-bold uppercase tracking-wider text-primary">Perspetiva A</span><p className="mt-1 text-sm font-semibold">{item.a}</p></div>
                    <div className="rounded-xl border border-border bg-muted/40 p-3"><span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Perspetiva B</span><p className="mt-1 text-sm font-semibold">{item.b}</p></div>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-border/70 pt-4">
                    <Link href={search} className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">Procurar argumentos <ArrowUpRight className="h-3.5 w-3.5" /></Link>
                    <Link href="/posts" className="text-xs font-semibold text-muted-foreground transition hover:text-foreground">Levar à comunidade</Link>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
        <section className="mt-8 rounded-2xl border border-border bg-muted/30 p-5 sm:p-6">
          <div className="flex gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Users className="h-5 w-5" /></div><div><h2 className="font-semibold">A comunidade faz o debate</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Nesta fase, podes encontrar publicações e partilhar a tua perspetiva no feed. As salas de debate ao vivo, com lados, moderação, turnos de fala, áudio/vídeo e arquivo, fazem parte da evolução planeada do Dorvan — não são apresentadas como funcionalidades já ativas.</p></div></div>
        </section>
      </div>
    </main>
  )
}
