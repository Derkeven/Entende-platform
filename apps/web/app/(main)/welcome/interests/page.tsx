"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Check, Sparkles, ArrowRight } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { Button } from "@/components/ui/button"

const groups = [
  { title: "Tecnologia e ciência", items: ["Tecnologia", "Inteligência artificial", "Ciência", "Programação", "Telecomunicações"] },
  { title: "Cultura e entretenimento", items: ["Anime e manga", "Filmes e séries", "Música", "Jogos", "Arte e criatividade"] },
  { title: "Sociedade e ideias", items: ["Atualidade", "Política", "História", "Filosofia", "Debates sociais"] },
  { title: "Vida e desenvolvimento", items: ["Empreendedorismo", "Dinheiro e economia", "Educação", "Desporto", "Saúde e fitness"] },
]

export default function InterestsWelcomePage() {
  const router = useRouter()
  const [selected, setSelected] = useState<string[]>([])
  const [error, setError] = useState("")
  const save = trpc.user.saveInterests.useMutation({
    onSuccess: () => { router.replace("/posts"); router.refresh() },
    onError: () => setError("Não foi possível guardar as tuas escolhas. Tenta novamente.")
  })
  const toggle = (item: string) => setSelected((current) => current.includes(item) ? current.filter((value) => value !== item) : [...current, item])
  return (
    <main className="mx-auto max-w-3xl space-y-7 px-4 py-10 md:py-16">
      <header className="space-y-3 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary"><Sparkles className="h-6 w-6" /></div>
        <p className="text-xs font-bold uppercase tracking-[.2em] text-primary">Vamos conhecer os teus gostos</p>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">O que gostas de explorar?</h1>
        <p className="mx-auto max-w-xl text-sm leading-6 text-muted-foreground">Escolhe pelo menos três temas. Vamos usar estas preferências para melhorar as sugestões e as conversas que aparecem no teu Fala! Podes alterá-las mais tarde.</p>
        <p className="text-xs font-semibold text-muted-foreground">{selected.length} temas escolhidos</p>
      </header>
      <div className="space-y-5">
        {groups.map((group) => (
          <section key={group.title} className="rounded-2xl border bg-card p-4 md:p-5">
            <h2 className="mb-3 text-sm font-semibold">{group.title}</h2>
            <div className="flex flex-wrap gap-2">
              {group.items.map((item) => {
                const active = selected.includes(item)
                return <button key={item} type="button" aria-pressed={active} onClick={() => toggle(item)} className={"inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm transition-all "+(active?"border-primary bg-primary/10 text-foreground shadow-sm":"border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground")}>{active&&<Check className="h-3.5 w-3.5"/>}{item}</button>
              })}
            </div>
          </section>
        ))}
      </div>
      {error && <p role="alert" className="text-center text-sm text-destructive">{error}</p>}
      <div className="flex flex-col items-center gap-3">
        <Button className="h-12 min-w-56 gap-2" disabled={selected.length<3||save.isPending} onClick={()=>save.mutate({interests:selected})}>{save.isPending?"A guardar as tuas escolhas…":"Guardar e entrar no Fala!"}<ArrowRight className="h-4 w-4"/></Button>
        <button type="button" className="text-xs text-muted-foreground underline underline-offset-4" onClick={()=>router.replace("/posts")}>Faço isto mais tarde</button>
      </div>
    </main>
  )
}
