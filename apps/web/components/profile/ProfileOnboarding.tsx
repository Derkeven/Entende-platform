"use client"

import { useEffect, useMemo, useState } from "react"
import { CalendarDays, MapPin, Phone, Sparkles, X } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { Button } from "@/components/ui/button"

const OPTIONS = [
  "Tecnologia", "Ciência", "Negócios", "Empreendedorismo", "Educação",
  "Política e sociedade", "Saúde", "Artes e cultura", "História",
  "Desporto", "Finanças", "Carreira", "Ambiente", "Entretenimento",
]

export function ProfileOnboarding() {
  const utils = trpc.useUtils()
  const { data: me, isLoading } = trpc.user.me.useQuery()
  const [dismissed, setDismissed] = useState(false)
  const [birthDate, setBirthDate] = useState("")
  const [phone, setPhone] = useState("")
  const [location, setLocation] = useState("")
  const [interests, setInterests] = useState<string[]>([])
  const [error, setError] = useState("")

  useEffect(() => {
    if (!me) return
    if (me.birthDate) setBirthDate(new Date(me.birthDate).toISOString().slice(0, 10))
    if (me.phone) setPhone(me.phone)
    if (me.location) setLocation(me.location)
    if (Array.isArray(me.interests)) setInterests(me.interests)
  }, [me])

  const save = trpc.user.saveOnboarding.useMutation({
    onSuccess: async () => {
      await utils.user.me.invalidate()
      setDismissed(true)
    },
    onError: (err) => setError(err.message || "Não foi possível guardar. Tenta novamente."),
  })

  const needsSetup = !!me && (!me.birthDate || !me.interests || me.interests.length === 0)
  const maxDate = useMemo(() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() - 13)
    return d.toISOString().slice(0, 10)
  }, [])

  useEffect(() => {
    if (!needsSetup || dismissed) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true)
    }
    window.addEventListener("keydown", closeOnEscape)
    return () => window.removeEventListener("keydown", closeOnEscape)
  }, [needsSetup, dismissed])

  if (isLoading || dismissed || !needsSetup) return null

  const toggleInterest = (interest: string) => {
    setInterests((current) => current.includes(interest)
      ? current.filter((item) => item !== interest)
      : current.length < 8 ? [...current, interest] : current)
  }

  const submit = () => {
    setError("")
    if (!birthDate) { setError("Indica a tua data de nascimento."); return }
    if (interests.length === 0) { setError("Escolhe pelo menos um tema de interesse."); return }
    save.mutate({
      birthDate: new Date(`${birthDate}T12:00:00.000Z`).toISOString(),
      phone: phone.trim(),
      location: location.trim(),
      interests,
    })
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-3 sm:p-6">
      <section role="dialog" aria-modal="true" aria-labelledby="profile-setup-title" className="w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-2xl border bg-background shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b p-5 sm:p-6">
          <div>
            <div className="mb-2 flex items-center gap-2 text-primary"><Sparkles className="h-4 w-4" /><span className="text-xs font-semibold uppercase tracking-wider">Personaliza o Fala!</span></div>
            <h2 id="profile-setup-title" className="text-xl font-bold">Vamos preparar o teu espaço</h2>
            <p className="mt-1 text-sm text-muted-foreground">Só algumas informações úteis para proteger a conta e mostrar assuntos do teu interesse.</p>
          </div>
          <button type="button" onClick={() => setDismissed(true)} aria-label="Fechar por agora" className="rounded-full p-2 hover:bg-muted"><X className="h-5 w-5" /></button>
        </header>

        <div className="space-y-5 p-5 sm:p-6">
          <div>
            <label htmlFor="setup-birthdate" className="mb-1.5 flex items-center gap-2 text-sm font-medium"><CalendarDays className="h-4 w-4" />Data de nascimento <span className="text-destructive">*</span></label>
            <input id="setup-birthdate" type="date" value={birthDate} max={maxDate} onChange={(e) => setBirthDate(e.target.value)} className="w-full rounded-xl border bg-background px-3 py-2.5 text-sm" />
            <p className="mt-1 text-xs text-muted-foreground">É privada e serve apenas para confirmar a idade mínima da plataforma.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="setup-phone" className="mb-1.5 flex items-center gap-2 text-sm font-medium"><Phone className="h-4 w-4" />Telefone <span className="text-muted-foreground">(opcional)</span></label>
              <input id="setup-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+244 ..." className="w-full rounded-xl border bg-background px-3 py-2.5 text-sm" />
              <p className="mt-1 text-xs text-muted-foreground">Não será mostrado no teu perfil.</p>
            </div>
            <div>
              <label htmlFor="setup-location" className="mb-1.5 flex items-center gap-2 text-sm font-medium"><MapPin className="h-4 w-4" />Cidade ou país <span className="text-muted-foreground">(opcional)</span></label>
              <input id="setup-location" type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Ex.: Huambo, Angola" className="w-full rounded-xl border bg-background px-3 py-2.5 text-sm" />
              <p className="mt-1 text-xs text-muted-foreground">A localização escolhida aparece no perfil e pode ser alterada depois.</p>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="text-sm font-semibold">Que assuntos gostas de acompanhar? <span className="text-destructive">*</span></label>
              <span className="text-xs text-muted-foreground">{interests.length}/8</span>
            </div>
            <p className="mb-3 text-xs text-muted-foreground">Escolhe pelo menos um. Vamos usar estas preferências para ordenar recomendações — podes alterá-las mais tarde.</p>
            <div className="flex flex-wrap gap-2">
              {OPTIONS.map((interest) => {
                const active = interests.includes(interest)
                return <button key={interest} type="button" aria-pressed={active} onClick={() => toggleInterest(interest)} className={`rounded-full border px-3 py-2 text-sm transition-colors ${active ? "border-primary bg-primary/10 text-primary" : "bg-card hover:bg-muted"}`}>{interest}</button>
              })}
            </div>
          </div>

          {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
          <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-between">
            <Button type="button" variant="ghost" onClick={() => setDismissed(true)}>Fazer mais tarde</Button>
            <Button type="button" onClick={submit} disabled={save.isPending}>{save.isPending ? "A guardar..." : "Guardar e continuar"}</Button>
          </div>
        </div>
      </section>
    </div>
  )
}
