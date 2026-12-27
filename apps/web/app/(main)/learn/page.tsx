"use client"

import { useState } from "react"
import { BookOpenText, Brain, ClipboardList, Lightbulb, Loader2, Sparkles, WandSparkles } from "lucide-react"
import { Button } from "@/components/ui/button"

type Mode = "summarize" | "explain" | "memorize" | "questions"
type Style = "short" | "simple" | "detailed"

const modes: { value: Mode; title: string; description: string; icon: typeof Sparkles }[] = [
  { value: "summarize", title: "Resumir", description: "Fica com as ideias essenciais.", icon: BookOpenText },
  { value: "explain", title: "Explicar", description: "Entende o texto por palavras simples.", icon: Lightbulb },
  { value: "memorize", title: "Memorizar", description: "Cria associações e um plano de revisão.", icon: Brain },
  { value: "questions", title: "Testar conhecimentos", description: "Transforma o texto em perguntas.", icon: ClipboardList },
]

export default function LearnPage() {
  const [text, setText] = useState("")
  const [mode, setMode] = useState<Mode>("summarize")
  const [style, setStyle] = useState<Style>("simple")
  const [result, setResult] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setResult("")
    setLoading(true)
    try {
      const response = await fetch("/api/learning/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, mode, style })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? "Não foi possível trabalhar o texto.")
      setResult(data.result)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro. Tenta novamente.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fala-study-shell mx-auto max-w-4xl space-y-6 px-4 py-7 md:px-6">
      <header className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/15 via-card to-card p-6 md:p-9">
        <div className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full border border-primary/20" />
        <div className="pointer-events-none absolute -right-2 top-10 h-28 w-28 rounded-full border border-primary/20" />
        <div className="relative flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-primary"><Sparkles className="h-4 w-4" /> Laboratório de aprendizagem</div>
        <h1 className="relative mt-3 max-w-2xl text-3xl font-bold tracking-tight md:text-4xl">Não leias apenas. <span className="text-primary">Compreende.</span></h1>
        <p className="relative mt-3 max-w-2xl text-sm leading-6 text-muted-foreground md:text-base">Cola um texto de uma matéria, artigo ou apontamento. Escolhe como queres trabalhar a informação e transforma a leitura em conhecimento.</p>
      </header>

      <form onSubmit={handleSubmit} className="fala-study-card space-y-5 rounded-2xl border bg-card p-4 shadow-sm md:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          {modes.map(({ value, title, description, icon: Icon }) => (
            <button key={value} type="button" onClick={() => setMode(value)} aria-pressed={mode === value}
              className={`flex min-h-20 items-start gap-3 rounded-xl border p-3 text-left transition-all ${mode === value ? "border-primary bg-primary/10 shadow-sm" : "border-border hover:border-primary/40 hover:bg-muted/50"}`}>
              <span className="mt-0.5 rounded-lg bg-background p-2"><Icon className="h-5 w-5 text-primary" /></span>
              <span><strong className="block text-sm">{title}</strong><span className="mt-1 block text-xs leading-5 text-muted-foreground">{description}</span></span>
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <label htmlFor="study-text" className="text-sm font-semibold">O texto que queres compreender</label>
          <textarea id="study-text" value={text} onChange={(e) => setText(e.target.value)} rows={10} maxLength={16000}
            placeholder="Cola aqui o texto da tua matéria, apontamento, artigo ou leitura…"
            className="w-full resize-y rounded-xl border bg-background p-4 text-sm leading-6 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15" />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Entre 80 e 16 000 caracteres. Evita colar dados pessoais.</span>
            <span>{text.length.toLocaleString("pt-PT")} / 16 000</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm font-medium" htmlFor="study-style">Como preferes?</label>
          <select id="study-style" value={style} onChange={(e) => setStyle(e.target.value as Style)} className="rounded-lg border bg-background px-3 py-2 text-sm">
            <option value="short">Muito resumido</option>
            <option value="simple">Simples e claro</option>
            <option value="detailed">Mais detalhado</option>
          </select>
          <span className="ml-auto" />
          <Button type="submit" disabled={loading || text.trim().length < 80} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <WandSparkles className="h-4 w-4" />}
            {loading ? "A trabalhar o texto…" : "Compreender texto"}
          </Button>
        </div>
        {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        {result && <section className="space-y-3 rounded-2xl border border-primary/25 bg-primary/5 p-4 md:p-5" aria-live="polite">
          <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" /> Resultado do teu estudo</div>
          <div className="whitespace-pre-wrap text-sm leading-7">{result}</div>
          <div className="flex justify-end"><Button type="button" variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(result)}>Copiar resultado</Button></div>
        </section>}
      </form>

      <section className="grid gap-3 sm:grid-cols-3">
        <article className="fala-study-card rounded-2xl border bg-card p-4"><BookOpenText className="mb-3 h-5 w-5 text-primary" /><h2 className="text-sm font-semibold">Ler com intenção</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Procura a ideia principal, identifica conceitos e liga-os ao que já sabes.</p></article>
        <article className="fala-study-card rounded-2xl border bg-card p-4"><Brain className="mb-3 h-5 w-5 text-primary" /><h2 className="text-sm font-semibold">Rever para memorizar</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Fecha o texto, tenta explicar com as tuas palavras e volta aos pontos difíceis.</p></article>
        <article className="fala-study-card rounded-2xl border bg-card p-4"><Lightbulb className="mb-3 h-5 w-5 text-primary" /><h2 className="text-sm font-semibold">Aprender a explicar</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Se conseguires ensinar uma ideia de forma simples, estás mais perto de a dominar.</p></article>
      </section>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div><p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Continua a descoberta</p><h2 className="mt-1 text-xl font-bold">Aprender também é explorar.</h2></div>
          <span className="text-xs text-muted-foreground">Fontes abertas e oficiais</span>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <a className="fala-study-card group rounded-2xl border bg-card p-4 transition hover:-translate-y-1 hover:border-primary/40" href="https://www.gutenberg.org/browse/languages/pt" target="_blank" rel="noreferrer">
            <BookOpenText className="mb-3 h-5 w-5 text-primary transition-transform group-hover:-rotate-6 group-hover:scale-110" />
            <h3 className="text-sm font-semibold">Biblioteca aberta</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Explora livros em português disponibilizados gratuitamente pelo Project Gutenberg.</p>
            <span className="mt-3 block text-xs font-semibold text-primary">Explorar livros ↗</span>
          </a>
          <a className="fala-study-card group rounded-2xl border bg-card p-4 transition hover:-translate-y-1 hover:border-primary/40" href="https://www.khanacademy.org/" target="_blank" rel="noreferrer">
            <Brain className="mb-3 h-5 w-5 text-primary transition-transform group-hover:-rotate-6 group-hover:scale-110" />
            <h3 className="text-sm font-semibold">Desenvolver competências</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Descobre aulas gratuitas de matemática, ciência, programação e outras áreas.</p>
            <span className="mt-3 block text-xs font-semibold text-primary">Encontrar aulas ↗</span>
          </a>
          <a className="fala-study-card group rounded-2xl border bg-card p-4 transition hover:-translate-y-1 hover:border-primary/40" href="https://charts.youtube.com/" target="_blank" rel="noreferrer">
            <Sparkles className="mb-3 h-5 w-5 text-primary transition-transform group-hover:rotate-6 group-hover:scale-110" />
            <h3 className="text-sm font-semibold">Música em destaque</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Consulta tendências musicais por mercado e descobre sons de diferentes países e línguas.</p>
            <span className="mt-3 block text-xs font-semibold text-primary">Ver tendências ↗</span>
          </a>
        </div>
      </section>

      <blockquote className="fala-study-card rounded-2xl border border-primary/25 bg-primary/5 p-5 md:p-6">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Uma pausa para pensar</p>
        <p className="mt-3 text-xl font-semibold leading-snug md:text-2xl">“A compreensão começa quando temos coragem de fazer a pergunta que ainda não sabemos responder.”</p>
        <p className="mt-3 text-xs text-muted-foreground">Uma reflexão do Me Faça Entender.</p>
      </blockquote>
    </div>
  )
}
