"use client"

import { Suspense, useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { useParams, useSearchParams } from "next/navigation"

import { Copy, DoorOpen, MessageCircle, Radio, Send, ShieldCheck, Users } from "lucide-react"

type Participant = { socketId: string; userId: string | null; name: string; role: "host" | "speaker" | "viewer"; joinedAt: number }
type RoomState = { id: string; title: string; mode: "text" | "audio" | "video"; audience: "public" | "invite"; capacity: number; participants: Participant[]; hands: string[]; createdAt: number }
type Message = { id: string; sender: string; role: string; text: string; createdAt: number }

function ConversationRoomContent() {
  const params = useParams<{ roomId: string }>()
  const search = useSearchParams()
  const roomId = params.roomId
  const [credentials] = useState(() => ({ hostToken: search.get("host"), inviteToken: search.get("invite") }))
  const [hostTokenState, setHostTokenState] = useState<string | null>(credentials.hostToken)
  const [credentialsReady, setCredentialsReady] = useState(false)
  const hostToken = hostTokenState
  const inviteToken = credentials.inviteToken
  const title = search.get("title") || "Conversa ao vivo"
  const mode = search.get("mode") || "text"
  const audience = search.get("audience") || "public"
  const capacity = Number(search.get("capacity") || 8)
  const token = credentialsReady ? (hostToken || inviteToken) : null
  const isHost = Boolean(hostToken)
  const socketRef = useRef<WebSocket | null>(null)
  const [room, setRoom] = useState<RoomState | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState("")
  const [status, setStatus] = useState("A ligar à conversa…")
  const [error, setError] = useState("")
  const [raised, setRaised] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const storageKey = `fala:host-room:${roomId}`
    try {
      if (credentials.hostToken) {
        window.sessionStorage.setItem(storageKey, credentials.hostToken)
        const cleanUrl = new URL(window.location.href)
        cleanUrl.searchParams.delete("host")
        window.history.replaceState(window.history.state, "", cleanUrl.toString())
      } else {
        setHostTokenState(window.sessionStorage.getItem(storageKey))
      }
    } catch {
      // Keep the initial host token in memory if browser storage is unavailable.
    }
    setCredentialsReady(true)
  }, [credentials.hostToken, roomId])

  useEffect(() => {
    if (!token) { setError("Este convite não é válido. Abre o link completo que recebeste."); setStatus("Convite em falta"); return }
    const endpoint = process.env.NEXT_PUBLIC_CONVERSATION_WS_URL
    if (!endpoint) { setError("O serviço gratuito de conversas ainda não está configurado no ambiente da aplicação."); setStatus("Serviço indisponível"); return }
    const base = new URL(endpoint)
    base.protocol = base.protocol === "https:" ? "wss:" : "ws:"
    base.pathname = `/rooms/${roomId}`
    base.search = ""
    base.searchParams.set("token", token)
    const socket = new WebSocket(base.toString())
    socketRef.current = socket
    socket.onopen = () => setStatus("Ligado")
    socket.onmessage = (event) => {
      try {
        const packet = JSON.parse(String(event.data)) as { event: string; data: unknown }
        if (packet.event === "conversation:state") setRoom(packet.data as RoomState)
        if (packet.event === "conversation:message") setMessages((old) => [...old, packet.data as Message].slice(-200))
        if (packet.event === "conversation:ended") { setStatus("Conversa encerrada"); setError((packet.data as { reason?: string }).reason || "O anfitrião encerrou a conversa.") }
        if (packet.event === "conversation:connected") setStatus("Dentro da sala")
        if (packet.event === "error") setError(String(packet.data || "Não foi possível entrar na sala."))
      } catch { /* ignore malformed frames */ }
    }
    socket.onerror = () => { setStatus("Falha na ligação"); setError("Não foi possível ligar ao serviço de conversas. Verifica a configuração e tenta novamente.") }
    socket.onclose = (event) => {
      if (event.code === 4001) setError("O anfitrião removeu-te desta conversa.")
      if (event.code !== 1000 && event.code !== 4001) setStatus("Ligação terminada")
      socketRef.current = null
    }
    return () => { socket.close(1000, "Navegação"); socketRef.current = null }
  }, [token, roomId, title, mode, audience, capacity, isHost])

  const inviteUrl = useMemo(() => {
    if (typeof window === "undefined") return ""
    const url = new URL(window.location.href)
    url.searchParams.delete("host")
    return url.toString()
  }, [roomId])

  function sendMessage(e: FormEvent) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    socketRef.current?.send(JSON.stringify({ event: "conversation:message", data: text }))
    setDraft("")
  }
  async function copyInvite() {
    try {
      if (navigator.share) await navigator.share({ title: room?.title || "Conversa no Fala!", text: "Entra nesta conversa no Fala!", url: inviteUrl })
      else await navigator.clipboard.writeText(inviteUrl)
      setCopied(true); window.setTimeout(() => setCopied(false), 1800)
    } catch (shareError) {
      if (shareError instanceof Error && shareError.name === "AbortError") return
      try { await navigator.clipboard.writeText(inviteUrl); setCopied(true) } catch { setError("Não foi possível partilhar automaticamente. Copia o endereço do navegador.") }
    }
  }
  function toggleHand() {
    const next = !raised; setRaised(next); socketRef.current?.send(JSON.stringify({ event: "conversation:hand", data: next }))
  }
  function promote(id: string) { socketRef.current?.send(JSON.stringify({ event: "conversation:promote", data: id })) }
  function remove(id: string) { socketRef.current?.send(JSON.stringify({ event: "conversation:remove", data: id })) }
  function endRoom() { socketRef.current?.send(JSON.stringify({ event: "conversation:end" })); setStatus("A encerrar…") }

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
          <div><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary"><Radio className="h-4 w-4"/> Estúdio de conversas</p><h1 className="mt-2 text-2xl font-semibold tracking-tight">{room?.title || "Conversa ao vivo"}</h1><p className="mt-1 text-xs text-muted-foreground">{status} · Sala {roomId.slice(0, 8)}</p></div>
          <div className="flex flex-wrap gap-2">
            <button onClick={copyInvite} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-primary/50"><Copy className="h-4 w-4"/>{copied ? "Link copiado" : "Convidar público"}</button>
            {isHost ? <button onClick={endRoom} className="rounded-full bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground">Encerrar conversa</button> : <a href="/debates" className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold"><DoorOpen className="h-4 w-4"/> Sair</a>}
          </div>
        </header>

        {error && <div role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">{error}</div>}
        <div className="mt-6 grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
          <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-semibold"><MessageCircle className="h-5 w-5 text-primary"/> Conversa</h2><span className="text-xs text-muted-foreground">Texto em tempo real</span></div>
            <div aria-live="polite" className="mt-4 flex h-[420px] flex-col gap-3 overflow-y-auto rounded-2xl bg-muted/30 p-3">
              {messages.length === 0 && <div className="m-auto max-w-xs text-center text-sm text-muted-foreground">A sala está aberta. Dá início à conversa com uma mensagem ou convida alguém através do link.</div>}
              {messages.map((m) => <article key={m.id} className="max-w-[90%] rounded-2xl border border-border bg-card p-3"><div className="flex items-center gap-2 text-[11px]"><strong>{m.sender}</strong><span className="text-muted-foreground">{m.role === "host" ? "Anfitrião" : m.role === "viewer" ? "Público" : "Participante"}</span><time className="ml-auto text-muted-foreground">{new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time></div><p className="mt-1 whitespace-pre-wrap break-words text-sm">{m.text}</p></article>)}
            </div>
            <form onSubmit={sendMessage} className="mt-3 flex gap-2"><input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={2000} placeholder="Escreve uma mensagem…" className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary" /><button disabled={!draft.trim() || status!=="Dentro da sala"} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground disabled:opacity-40"><Send className="h-4 w-4"/> Enviar</button></form>
            {!isHost && <button onClick={toggleHand} className="mt-3 rounded-full border border-primary/30 px-4 py-2 text-xs font-semibold text-primary">{raised ? "Retirar pedido de palavra" : "Pedir a palavra"}</button>}
          </section>

          <aside className="space-y-5">
            <section className="rounded-3xl border border-border bg-card p-5">
              <h2 className="flex items-center gap-2 font-semibold"><Users className="h-5 w-5 text-primary"/> Pessoas na sala <span className="ml-auto text-xs text-muted-foreground">{room?.participants.length ?? 0}</span></h2>
              <div className="mt-4 space-y-2">
                {room?.participants.map((person) => <div key={person.socketId} className="rounded-xl border border-border p-3"><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-xs font-bold">{person.name.slice(0, 1).toUpperCase()}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{person.name}</p><p className="text-[10px] text-muted-foreground">{person.role === "host" ? "Anfitrião" : person.role === "viewer" ? "Público" : "Participante"}{room?.hands.includes(person.socketId) ? " · pediu a palavra" : ""}</p></div></div>
                  {isHost && person.role !== "host" && <div className="mt-2 flex gap-2"><button onClick={() => promote(person.socketId)} className="rounded-full border border-primary/30 px-3 py-1 text-[11px] font-semibold text-primary">Dar a palavra</button><button onClick={() => remove(person.socketId)} className="rounded-full border border-destructive/30 px-3 py-1 text-[11px] font-semibold text-destructive">Remover</button></div>}
                </div>)}
                {!room && <p className="text-sm text-muted-foreground">A aguardar ligação à sala…</p>}
              </div>
            </section>
            <section className="rounded-3xl border border-border bg-muted/30 p-5"><div className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="h-4 w-4 text-primary"/> Regras da sala</div><p className="mt-2 text-xs leading-5 text-muted-foreground">O anfitrião pode gerir participantes, conceder a palavra e encerrar a conversa. Mantém o respeito e apresenta argumentos claros.</p><p className="mt-3 text-xs text-muted-foreground">Convite externo ativo enquanto o anfitrião estiver ligado. A sala atual usa mensagens em tempo real.</p></section>
          </aside>
        </div>
      </div>
    </main>
  )
}


export default function ConversationRoomPage() {
  return <Suspense fallback={<main className="min-h-screen bg-background p-8 text-center text-sm text-muted-foreground">A preparar a sala…</main>}><ConversationRoomContent /></Suspense>
}
