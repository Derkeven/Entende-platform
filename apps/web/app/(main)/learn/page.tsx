"use client"

import { useState } from "react"
import {
  BookOpenText, Brain, CalendarDays, CheckCircle2, ClipboardList, Clock3,
  Lightbulb, Loader2, Map, Repeat, Sparkles, Target, Timer, WandSparkles
} from "lucide-react"
import { Button } from "@/components/ui/button"

type Mode = "ask" | "summarize" | "explain" | "memorize" | "questions"
type Style = "short" | "simple" | "detailed"

const modes: { value: Mode; title: string; description: string; icon: typeof Sparkles }[] = [
  { value: "ask", title: "Fazer uma pergunta", description: "Pergunta qualquer coisa. Não precisas de colar um texto.", icon: Lightbulb },
  { value: "explain", title: "Explicar", description: "Compreende conceitos e textos por etapas.", icon: BookOpenText },
  { value: "summarize", title: "Resumir", description: "Encontra as ideias essenciais.", icon: ClipboardList },
  { value: "memorize", title: "Memorizar", description: "Cria associações e um plano de revisão.", icon: Brain },
  { value: "questions", title: "Testar conhecimentos", description: "Transforma o conteúdo em perguntas.", icon: Target },
]

const techniques = [
  { id: "active", title: "Recuperação ativa", tag: "Memória", icon: Brain, summary: "Tenta recordar antes de voltares a consultar.", steps: ["Estuda uma pequena parte.", "Fecha o material e escreve tudo o que recordas.", "Compara com a fonte e corrige as lacunas.", "Repete com perguntas diferentes."], example: "Depois de estudar as leis de Newton, explica-as sem olhar para o caderno." },
  { id: "spacing", title: "Repetição espaçada", tag: "Memória", icon: CalendarDays, summary: "Revê em vários dias, em vez de estudar tudo de uma vez.", steps: ["Faz a primeira revisão no próprio dia.", "Volta ao tema no dia seguinte.", "Revê alguns dias depois.", "Aumenta os intervalos se estiveres a recordar bem."], example: "Usa cartões de memória hoje, amanhã, daqui a três dias e na semana seguinte." },
  { id: "pomodoro", title: "Pomodoro", tag: "Foco", icon: Timer, summary: "Divide o trabalho em blocos concentrados e pausas.", steps: ["Escolhe uma tarefa pequena e concreta.", "Concentra-te durante 25 minutos.", "Faz uma pausa de 5 minutos.", "Após quatro blocos, faz uma pausa maior."], example: "Um bloco para compreender circuitos, outro para resolver exercícios. Ajusta os tempos ao teu ritmo." },
  { id: "feynman", title: "Técnica Feynman", tag: "Compreensão", icon: Lightbulb, summary: "Ensina a ideia como se estivesses a explicá-la a alguém.", steps: ["Escolhe um conceito.", "Explica-o com palavras simples.", "Identifica onde ficaste confuso.", "Volta à fonte e simplifica a explicação."], example: "Explica a diferença entre tensão e corrente a uma pessoa que nunca estudou eletrónica." },
  { id: "palace", title: "Palácio da memória", tag: "Memória", icon: Map, summary: "Associa informações a lugares que conheces bem.", steps: ["Escolhe um espaço familiar, como a tua casa.", "Define um percurso com lugares fixos.", "Cria imagens marcantes para cada informação.", "Percorre mentalmente os lugares para recordar."], example: "Coloca cada etapa de um processo numa divisão diferente da casa." },
  { id: "interleave", title: "Prática intercalada", tag: "Compreensão", icon: Repeat, summary: "Alterna assuntos ou tipos de exercícios relacionados.", steps: ["Escolhe dois ou três tópicos próximos.", "Resolve um exercício de cada tópico.", "Mistura a ordem dos exercícios.", "Compara os métodos e percebe quando usar cada um."], example: "Alterna exercícios de resistências em série, paralelo e circuitos mistos." },
  { id: "dual", title: "Codificação dupla", tag: "Visual", icon: Sparkles, summary: "Combina palavras com imagens, esquemas ou diagramas.", steps: ["Lê a explicação.", "Desenha um esquema com as relações principais.", "Liga cada elemento visual a uma frase curta.", "Tenta reconstruir o esquema sem consultar."], example: "Desenha o caminho de um pacote de dados entre o telemóvel, router e servidor." },
  { id: "chunking", title: "Agrupamento", tag: "Memória", icon: ClipboardList, summary: "Divide informação grande em unidades menores com sentido.", steps: ["Identifica partes que pertencem ao mesmo grupo.", "Dá um nome simples a cada grupo.", "Aprende primeiro os grupos.", "Liga os grupos para reconstruir o conjunto."], example: "Divide um tema de biologia em sistemas, órgãos e funções." },
  { id: "blurting", title: "Blurting", tag: "Revisão", icon: BookOpenText, summary: "Despeja no papel tudo o que sabes e encontra o que falta.", steps: ["Escolhe um tema e define alguns minutos.", "Escreve tudo o que te lembras sem consultar.", "Abre os apontamentos e usa outra cor para completar.", "Transforma as lacunas em perguntas de revisão."], example: "Escreve tudo o que sabes sobre ondas eletromagnéticas antes de abrir o manual." },
  { id: "cornell", title: "Método Cornell", tag: "Organização", icon: ClipboardList, summary: "Organiza apontamentos, pistas e um resumo numa página.", steps: ["Reserva uma coluna larga para apontamentos.", "Cria uma coluna estreita para perguntas e palavras-chave.", "No fundo, escreve um resumo com as tuas palavras.", "Usa a coluna de pistas para te testares."], example: "Durante uma aula, regista conceitos à direita e perguntas de revisão à esquerda." },
  { id: "mnemonic", title: "Mnemónicas", tag: "Memória", icon: Sparkles, summary: "Cria frases, iniciais, ritmos ou imagens para recordar sequências.", steps: ["Identifica uma lista ou sequência.", "Escolhe iniciais ou associações fáceis.", "Cria uma frase ou imagem memorável.", "Confirma que a associação não altera a informação."], example: "Cria uma frase curta para recordar a ordem de etapas de um processo." },
  { id: "elaboration", title: "Interrogação elaborativa", tag: "Compreensão", icon: Lightbulb, summary: "Pergunta por que razão uma ideia faz sentido e como se relaciona.", steps: ["Lê uma afirmação ou conceito.", "Pergunta 'porquê?' e 'como sei?'.", "Liga a resposta a algo que já conheces.", "Procura um exemplo e um contraexemplo."], example: "Porque é que aumentar a resistência altera a corrente num circuito?" },
]

export default function LearnPage() {
  const [text, setText] = useState("")
  const [mode, setMode] = useState<Mode>("ask")
  const [style, setStyle] = useState<Style>("simple")
  const [result, setResult] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [selectedTechnique, setSelectedTechnique] = useState("active")

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setResult("")
    setLoading(true)
    try {
      const response = await fetch("/api/learning/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text, text, mode, style })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? "Não foi possível concluir o pedido.")
      setResult(data.result)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro. Tenta novamente.")
    } finally {
      setLoading(false)
    }
  }

  const activeTechnique = techniques.find((item) => item.id === selectedTechnique) ?? techniques[0]
  const needsLongText = mode !== "ask"

  return (
    <div className="fala-study-shell mx-auto max-w-5xl space-y-7 px-4 py-7 md:px-6">
      <header className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/15 via-card to-card p-6 md:p-9">
        <div className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full border border-primary/20" />
        <div className="pointer-events-none absolute -right-2 top-10 h-28 w-28 rounded-full border border-primary/20" />
        <div className="relative flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-primary"><Sparkles className="h-4 w-4" /> Laboratório de aprendizagem</div>
        <h1 className="relative mt-3 max-w-2xl text-3xl font-bold tracking-tight md:text-4xl">Não leias apenas. <span className="text-primary">Compreende.</span></h1>
        <p className="relative mt-3 max-w-2xl text-sm leading-6 text-muted-foreground md:text-base">Faz uma pergunta, explora uma ideia ou transforma os teus apontamentos num plano de estudo. Aprende de uma forma que faça sentido para ti.</p>
      </header>

      <form onSubmit={handleSubmit} className="fala-study-card space-y-5 rounded-2xl border bg-card p-4 shadow-sm md:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          {modes.map(({ value, title, description, icon: Icon }) => (
            <button key={value} type="button" onClick={() => { setMode(value); setError(""); }} aria-pressed={mode === value}
              className={`flex min-h-20 items-start gap-3 rounded-xl border p-3 text-left transition-all ${mode === value ? "border-primary bg-primary/10 shadow-sm" : "border-border hover:border-primary/40 hover:bg-muted/50"}`}>
              <span className="mt-0.5 rounded-lg bg-background p-2"><Icon className="h-5 w-5 text-primary" /></span>
              <span><strong className="block text-sm">{title}</strong><span className="mt-1 block text-xs leading-5 text-muted-foreground">{description}</span></span>
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <label htmlFor="study-text" className="text-sm font-semibold">{mode === "ask" ? "Qual é a tua pergunta?" : "O conteúdo que queres trabalhar"}</label>
          <textarea id="study-text" value={text} onChange={(e) => setText(e.target.value)} rows={7} maxLength={16000}
            placeholder={mode === "ask" ? "Ex.: Porque é que o céu é azul? Explica-me a diferença entre tensão e corrente. Como posso memorizar melhor?" : "Escreve ou cola aqui o texto da tua matéria, apontamento ou artigo…"}
            className="w-full resize-y rounded-xl border bg-background p-4 text-sm leading-6 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15" />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{needsLongText ? "Para resumir, explicar ou criar exercícios, inclui o conteúdo que estás a estudar." : "Podes perguntar com as tuas próprias palavras. Não precisas de colar um artigo."}</span>
            <span>{text.length.toLocaleString("pt-PT")} / 16 000</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm font-medium" htmlFor="study-style">Estilo da resposta</label>
          <select id="study-style" value={style} onChange={(e) => setStyle(e.target.value as Style)} className="rounded-lg border bg-background px-3 py-2 text-sm">
            <option value="short">Direto ao essencial</option>
            <option value="simple">Simples e claro</option>
            <option value="detailed">Mais detalhado</option>
          </select>
          <span className="ml-auto" />
          <Button type="submit" disabled={loading || text.trim().length < 5 || (needsLongText && text.trim().length < 20)} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <WandSparkles className="h-4 w-4" />}
            {loading ? "A preparar a resposta…" : mode === "ask" ? "Perguntar" : "Trabalhar conteúdo"}
          </Button>
        </div>
        {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        {result && <section className="space-y-3 rounded-2xl border border-primary/25 bg-primary/5 p-4 md:p-5" aria-live="polite">
          <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" /> Vamos compreender</div>
          <div className="whitespace-pre-wrap text-sm leading-7">{result}</div>
          <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" size="sm" onClick={() => setText("")}>Nova pergunta</Button><Button type="button" variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(result)}>Copiar resultado</Button></div>
        </section>}
      </form>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Caixa de ferramentas</p><h2 className="mt-1 text-2xl font-bold">Experimenta uma técnica.</h2><p className="mt-1 text-sm text-muted-foreground">Não existe um método único para todos os assuntos. Experimenta e adapta.</p></div><span className="hidden text-xs text-muted-foreground sm:block">12 técnicas</span></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {techniques.map(({ id, title, tag, icon: Icon, summary }) => (
            <button key={id} type="button" onClick={() => setSelectedTechnique(id)} aria-pressed={selectedTechnique === id}
              className={`fala-study-card rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:border-primary/50 ${selectedTechnique === id ? "border-primary bg-primary/5 shadow-sm" : "bg-card"}`}>
              <span className="mb-3 inline-flex rounded-xl bg-primary/10 p-2"><Icon className="h-5 w-5 text-primary" /></span>
              <span className="block text-xs font-semibold uppercase tracking-wide text-primary">{tag}</span>
              <strong className="mt-1 block text-sm">{title}</strong>
              <span className="mt-1 block text-xs leading-5 text-muted-foreground">{summary}</span>
            </button>
          ))}
        </div>
        <article className="fala-study-card rounded-2xl border border-primary/25 bg-primary/5 p-5 md:p-6" aria-live="polite">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-primary"><activeTechnique.icon className="h-4 w-4" /> Guia prático</div>
          <h3 className="mt-2 text-xl font-bold">{activeTechnique.title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{activeTechnique.summary}</p>
          <ol className="mt-4 grid gap-2 sm:grid-cols-2">
            {activeTechnique.steps.map((step, index) => <li key={step} className="flex gap-3 rounded-xl bg-background/80 p-3 text-sm"><span className="font-bold text-primary">{index + 1}.</span><span>{step}</span></li>)}
          </ol>
          <p className="mt-4 rounded-xl border bg-background/70 p-3 text-sm"><strong>Exemplo:</strong> {activeTechnique.example}</p>
        </article>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <article className="fala-study-card rounded-2xl border bg-card p-4"><Clock3 className="mb-3 h-5 w-5 text-primary" /><h2 className="text-sm font-semibold">Protege o teu foco</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Define uma tarefa pequena, reduz distrações e faz pausas reais.</p></article>
        <article className="fala-study-card rounded-2xl border bg-card p-4"><Brain className="mb-3 h-5 w-5 text-primary" /><h2 className="text-sm font-semibold">Treina a memória</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Recorda sem consultar, revê em intervalos e explica com as tuas palavras.</p></article>
        <article className="fala-study-card rounded-2xl border bg-card p-4"><CheckCircle2 className="mb-3 h-5 w-5 text-primary" /><h2 className="text-sm font-semibold">Mede a compreensão</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Resolve problemas novos e aplica a ideia fora do exemplo original.</p></article>
      </section>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Continua a descoberta</p><h2 className="mt-1 text-xl font-bold">Aprender também é explorar.</h2></div><span className="text-xs text-muted-foreground">Recursos abertos</span></div>
        <div className="grid gap-3 md:grid-cols-3">
          <a className="fala-study-card group rounded-2xl border bg-card p-4 transition hover:-translate-y-1 hover:border-primary/40" href="https://www.gutenberg.org/browse/languages/pt" target="_blank" rel="noreferrer"><BookOpenText className="mb-3 h-5 w-5 text-primary transition-transform group-hover:-rotate-6 group-hover:scale-110" /><h3 className="text-sm font-semibold">Biblioteca aberta</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">Explora livros em português disponibilizados gratuitamente pelo Project Gutenberg.</p><span className="mt-3 block text-xs font-semibold text-primary">Explorar livros ↗</span></a>
          <a className="fala-study-card group rounded-2xl border bg-card p-4 transition hover:-translate-y-1 hover:border-primary/40" href="https://www.khanacademy.org/" target="_blank" rel="noreferrer"><Brain className="mb-3 h-5 w-5 text-primary transition-transform group-hover:-rotate-6 group-hover:scale-110" /><h3 className="text-sm font-semibold">Desenvolver competências</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">Descobre aulas gratuitas de matemática, ciência, programação e outras áreas.</p><span className="mt-3 block text-xs font-semibold text-primary">Encontrar aulas ↗</span></a>
          <a className="fala-study-card group rounded-2xl border bg-card p-4 transition hover:-translate-y-1 hover:border-primary/40" href="https://charts.youtube.com/" target="_blank" rel="noreferrer"><Sparkles className="mb-3 h-5 w-5 text-primary transition-transform group-hover:rotate-6 group-hover:scale-110" /><h3 className="text-sm font-semibold">Música em destaque</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">Consulta tendências musicais e descobre sons de diferentes países e línguas.</p><span className="mt-3 block text-xs font-semibold text-primary">Ver tendências ↗</span></a>
        </div>
      </section>
    </div>
  )
}
