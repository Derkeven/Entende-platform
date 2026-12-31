"use client"

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { useParams, useSearchParams } from "next/navigation"
import { Camera, CameraOff, Copy, DoorOpen, MessageCircle, Mic, MicOff, Radio, Send, ShieldCheck, Users, Video } from "lucide-react"

type Participant = { socketId: string; userId: string | null; name: string; role: "host" | "speaker" | "viewer" | "judge"; side?: "A" | "B" | "C"; joinedAt: number }
type RoomState = {
  id: string; title: string; mode: "text" | "audio" | "video"; audience: "public" | "invite"; capacity: number;
  format?: string; timerSeconds?: number; judge?: boolean; permissions?: Record<string, string[]>;
  turn?: { participantId: string; participantName: string; startedAt: number; endsAt: number } | null;
  scores?: { id: string; targetId: string; targetName: string; judge: string; score: number; note: string; createdAt: number }[];
  participants: Participant[]; hands: string[]; createdAt: number;
}
type Message = { id: string; sender: string; role: string; text: string; createdAt: number }
type RemoteMedia = { id: string; name: string; stream: MediaStream }
type SignalPacket = { event: string; data: Record<string, unknown> }

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302", "stun:stun2.l.google.com:19302"] }],
}

function ConversationRoomContent() {
  const params = useParams<{ roomId: string }>()
  const search = useSearchParams()
  const roomId = params.roomId
  const [credentials] = useState(() => ({ hostToken: search.get("host"), inviteToken: search.get("invite") }))
  const [hostToken, setHostToken] = useState<string | null>(credentials.hostToken)
  const [credentialsReady, setCredentialsReady] = useState(false)
  const token = credentialsReady ? (hostToken || credentials.inviteToken) : null
  const isHost = Boolean(hostToken)
  const socketRef = useRef<WebSocket | null>(null)
  const mySocketId = useRef<string | null>(null)
  const peers = useRef(new Map<string, RTCPeerConnection>())
  const pendingIce = useRef(new Map<string, RTCIceCandidateInit[]>())
  const localStream = useRef<MediaStream | null>(null)
  const [room, setRoom] = useState<RoomState | null>(null)
  const roomRef = useRef<RoomState | null>(null)
  useEffect(() => { roomRef.current = room }, [room])
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState("")
  const [status, setStatus] = useState("A ligar à conversa…")
  const [error, setError] = useState("")
  const [raised, setRaised] = useState(false)
  const [copied, setCopied] = useState(false)
  const [clock, setClock] = useState(Date.now())
  const [judgeTarget, setJudgeTarget] = useState("")
  const [judgeScore, setJudgeScore] = useState("8")
  const [judgeNote, setJudgeNote] = useState("")
  const [localMedia, setLocalMedia] = useState<MediaStream | null>(null)
  const [remoteMedia, setRemoteMedia] = useState<RemoteMedia[]>([])
  const [micEnabled, setMicEnabled] = useState(true)
  const [cameraEnabled, setCameraEnabled] = useState(true)
  const localVideoRef = useRef<HTMLVideoElement | null>(null)
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const turnSecondsLeft = room?.turn?.endsAt ? Math.max(0, Math.ceil((room.turn.endsAt - clock) / 1000)) : null
  const myRole = room?.participants.find((person) => person.socketId === mySocketId.current)?.role

  useEffect(() => {
    const storageKey = `fala:host-room:${roomId}`
    try {
      if (credentials.hostToken) {
        window.sessionStorage.setItem(storageKey, credentials.hostToken)
        const cleanUrl = new URL(window.location.href)
        cleanUrl.searchParams.delete("host")
        window.history.replaceState(window.history.state, "", cleanUrl.toString())
      } else setHostToken(window.sessionStorage.getItem(storageKey))
    } catch { /* Keep credentials in memory when storage is unavailable. */ }
    setCredentialsReady(true)
  }, [credentials.hostToken, roomId])

  const sendSignal = useCallback((event: string, data: unknown) => {
    const socket = socketRef.current
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ event, data }))
  }, [])

  const removePeer = useCallback((id: string) => {
    const peer = peers.current.get(id)
    if (peer) peer.close()
    peers.current.delete(id)
    pendingIce.current.delete(id)
    setRemoteMedia((current) => current.filter((item) => item.id !== id))
  }, [])

  const makePeer = useCallback((participant: Participant) => {
    const existing = peers.current.get(participant.socketId)
    if (existing) {
      localStream.current?.getTracks().forEach((track) => {
        if (!existing.getSenders().some((sender) => sender.track?.id === track.id)) existing.addTrack(track, localStream.current!)
      })
      return existing
    }
    const peer = new RTCPeerConnection(RTC_CONFIG)
    peers.current.set(participant.socketId, peer)
    localStream.current?.getTracks().forEach((track) => peer.addTrack(track, localStream.current!))
    peer.onicecandidate = (event) => {
      if (event.candidate) sendSignal("webrtc:ice", { target: participant.socketId, candidate: event.candidate.toJSON() })
    }
    peer.ontrack = (event) => {
      const stream = event.streams[0]
      if (stream) setRemoteMedia((current) => [...current.filter((item) => item.id !== participant.socketId), { id: participant.socketId, name: participant.name, stream }])
    }
    peer.onconnectionstatechange = () => {
      if (["failed", "closed"].includes(peer.connectionState)) removePeer(participant.socketId)
    }
    return peer
  }, [removePeer, sendSignal])

  const handleSignal = useCallback(async (packet: SignalPacket) => {
    const from = packet.data?.from
    if (typeof from !== "string") return
    const participant = roomRef.current?.participants.find((person) => person.socketId === from)
    if (!participant || participant.role === "viewer") return
    try {
      if (packet.event === "webrtc:ice") {
        const peer = peers.current.get(from)
        if (peer?.remoteDescription) await peer.addIceCandidate(packet.data.candidate as RTCIceCandidateInit)
        else pendingIce.current.set(from, [...(pendingIce.current.get(from) || []), packet.data.candidate as RTCIceCandidateInit])
        return
      }
      const peer = makePeer(participant)
      await peer.setRemoteDescription(packet.data.description as RTCSessionDescriptionInit)
      const queued = pendingIce.current.get(from) || []
      for (const candidate of queued) await peer.addIceCandidate(candidate)
      pendingIce.current.delete(from)
      if (packet.event === "webrtc:offer") {
        const answer = await peer.createAnswer()
        await peer.setLocalDescription(answer)
        sendSignal("webrtc:answer", { target: from, description: peer.localDescription })
      }
    } catch {
      setError("A ligação de áudio/vídeo com um participante falhou. Tenta desligar e voltar a ligar a media.")
    }
  }, [makePeer, sendSignal])

  useEffect(() => {
    if (!token) { if (credentialsReady) { setError("Este convite não é válido. Abre o link completo que recebeste."); setStatus("Convite em falta") } return }
    const endpoint = process.env.NEXT_PUBLIC_CONVERSATION_WS_URL
    if (!endpoint) { setError("O serviço de conversas ainda não está configurado."); setStatus("Serviço indisponível"); return }
    const base = new URL(endpoint)
    base.protocol = base.protocol === "https:" ? "wss:" : "ws:"
    base.pathname = `/rooms/${roomId}`
    base.search = ""
    base.searchParams.set("token", token)
    const socket = new WebSocket(base.toString())
    const activePeers = peers.current
    socketRef.current = socket
    socket.onopen = () => setStatus("Ligado")
    socket.onmessage = (event) => {
      try {
        const packet = JSON.parse(String(event.data)) as SignalPacket
        if (packet.event === "conversation:state") { roomRef.current = packet.data as RoomState; setRoom(roomRef.current) }
        if (packet.event === "conversation:history") setMessages(Array.isArray(packet.data) ? packet.data as Message[] : [])
        if (packet.event === "conversation:message") setMessages((old) => [...old, packet.data as Message].slice(-200))
        if (packet.event === "conversation:ended") { const reason = packet.data?.reason; setStatus("Conversa encerrada"); setError(typeof reason === "string" ? reason : "O anfitrião encerrou a conversa."); localStream.current?.getTracks().forEach((track) => track.stop()) }
        if (packet.event === "conversation:turn:ended" && packet.data?.participantId === mySocketId.current) { stopMedia(); setStatus("O teu tempo de intervenção terminou."); }

        if (packet.event === "conversation:connected") { const id = packet.data?.id; if (typeof id === "string") mySocketId.current = id; setStatus("Dentro da sala") }
        if (packet.event === "error") setError(String(packet.data || "Não foi possível concluir a ação."))
        if (packet.event.startsWith("webrtc:")) void handleSignal(packet)
      } catch { /* Ignore malformed frames. */ }
    }
    socket.onerror = () => { setStatus("Falha na ligação"); setError("Não foi possível ligar ao serviço de conversas.") }
    socket.onclose = (event) => {
      if (event.code === 4001) setError("O anfitrião removeu-te desta conversa.")
      if (event.code !== 1000 && event.code !== 4001) setStatus("Ligação terminada")
      socketRef.current = null
    }
    return () => {
      socket.close(1000, "Navegação")
      socketRef.current = null
      activePeers.forEach((peer) => peer.close())
      activePeers.clear()
      localStream.current?.getTracks().forEach((track) => track.stop())
      localStream.current = null
    }
  }, [token, roomId, handleSignal, credentialsReady])

  useEffect(() => {
    if (!localMedia || !localVideoRef.current) return
    localVideoRef.current.srcObject = localMedia
  }, [localMedia])

  useEffect(() => {
    if (!localMedia || !room || !mySocketId.current) return
    const eligible = room.participants.filter((person) => person.socketId !== mySocketId.current && ["host", "speaker"].includes(person.role))
    const activeIds = new Set(eligible.map((person) => person.socketId))
    peers.current.forEach((_, id) => { if (!activeIds.has(id)) removePeer(id) })
    eligible.forEach((person) => {
      const peer = makePeer(person)
      if (mySocketId.current! < person.socketId && peer.signalingState === "stable") {
        void peer.createOffer().then((offer) => peer.setLocalDescription(offer)).then(() => {
          sendSignal("webrtc:offer", { target: person.socketId, description: peer.localDescription })
        }).catch(() => setError("Não foi possível iniciar a ligação de media."))
      }
    })
  }, [room, localMedia, makePeer, removePeer, sendSignal])

  const inviteUrl = useMemo(() => {
    if (typeof window === "undefined") return ""
    const url = new URL(window.location.href)
    url.searchParams.delete("host")
    return url.toString()
  }, [])

  async function startMedia() {
    if (room?.mode === "text") return
    const me = room?.participants.find((person) => person.socketId === mySocketId.current)
    if (!room || !me || !["host", "speaker"].includes(me.role)) {
      setError("O anfitrião precisa de te conceder a palavra antes de ativares o microfone ou a câmara.")
      return
    }
    if (me.role === "speaker" && room.format !== "livre" && room.turn?.participantId !== mySocketId.current) {
      setError("Aguarda que o anfitrião inicie o teu turno antes de ativares o microfone ou a câmara.")
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: room.mode === "video" })
      localStream.current = stream
      setLocalMedia(stream)
      setMicEnabled(true)
      setCameraEnabled(room.mode === "video")
      setError("")
    } catch (mediaError) {
      const name = mediaError instanceof Error ? mediaError.name : ""
      setError(name === "NotAllowedError" ? "Permite o acesso ao microfone/câmara nas definições do navegador." : "Não foi possível aceder ao microfone ou à câmara. Confirma se estão disponíveis.")
    }
  }

  function stopMedia() {
    localStream.current?.getTracks().forEach((track) => track.stop())
    localStream.current = null
    setLocalMedia(null)
    peers.current.forEach((peer) => peer.close())
    peers.current.clear()
    pendingIce.current.clear()
    setRemoteMedia([])
  }

  function toggleMic() {
    const next = !micEnabled
    localMedia?.getAudioTracks().forEach((track) => { track.enabled = next })
    setMicEnabled(next)
  }
  function toggleCamera() {
    const next = !cameraEnabled
    localMedia?.getVideoTracks().forEach((track) => { track.enabled = next })
    setCameraEnabled(next)
  }
  function sendMessage(e: FormEvent) {
    e.preventDefault()
    const text = draft.trim()
    if (!text || socketRef.current?.readyState !== WebSocket.OPEN) return
    socketRef.current.send(JSON.stringify({ event: "conversation:message", data: text }))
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
  function toggleHand() { const next = !raised; setRaised(next); socketRef.current?.send(JSON.stringify({ event: "conversation:hand", data: next })) }
  function promote(id: string) { socketRef.current?.send(JSON.stringify({ event: "conversation:promote", data: id })) }
  function assignJudge(id: string) { socketRef.current?.send(JSON.stringify({ event: "conversation:judge:assign", data: { targetId: id } })) }
  function startTurn(id: string) { socketRef.current?.send(JSON.stringify({ event: "conversation:turn:start", data: { targetId: id } })) }
  function stopTurn() { socketRef.current?.send(JSON.stringify({ event: "conversation:turn:stop", data: {} })) }
  function submitJudgeScore(event: FormEvent) {
    event.preventDefault();
    if (!judgeTarget) return;
    socketRef.current?.send(JSON.stringify({ event: "conversation:judge:score", data: { targetId: judgeTarget, score: Number(judgeScore), note: judgeNote } }));
    setJudgeNote("");
  }
  async function downloadTranscript() {
    const accessToken = credentials.hostToken || credentials.inviteToken;
    if (!accessToken) { setError("Não foi possível validar o acesso à transcrição."); return; }
    try {
      const endpoint = process.env.NEXT_PUBLIC_CONVERSATION_WS_URL;
      const response = await fetch(`${endpoint}/rooms/${roomId}/history`, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "A transcrição ainda não está disponível.");
      const lines = [
        data.room?.title || room?.title || "Conversa no Fala!",
        `Formato: ${data.room?.format || room?.format || "livre"}`,
        `Data: ${new Date(data.room?.createdAt || Date.now()).toLocaleString("pt-PT")}`,
        "",
        ...(data.messages || []).map((message: Message) => `[${new Date(message.createdAt).toLocaleTimeString("pt-PT")}] ${message.sender}: ${message.text}`)
      ];
      const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = `fala-transcricao-${roomId.slice(0, 8)}.txt`;
      anchor.click();
      URL.revokeObjectURL(objectUrl);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Não foi possível guardar a transcrição.");
    }
  }
  function remove(id: string) { socketRef.current?.send(JSON.stringify({ event: "conversation:remove", data: id })) }
  function endRoom() { stopMedia(); socketRef.current?.send(JSON.stringify({ event: "conversation:end" })); setStatus("A encerrar…") }

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
          <div><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary"><Radio className="h-4 w-4"/> Estúdio de conversas</p><h1 className="mt-2 text-2xl font-semibold tracking-tight">{room?.title || "Conversa ao vivo"}</h1><p className="mt-1 text-xs text-muted-foreground">{status} · Sala {roomId.slice(0, 8)}</p>
            {room && <p className="mt-1 text-[11px] text-muted-foreground">{({duelo:"Debate A × B",mesa:"Mesa-redonda",painel:"Painel",aquario:"Aquário",entrevista:"Entrevista",relay:"Conversa em cadeia",livre:"Conversa livre"} as Record<string,string>)[room.format || "livre"]} · {room.timerSeconds ? `${room.timerSeconds}s por intervenção` : "Sem limite de tempo"} · {room.judge ? "Juiz ativo" : "Sem juiz"}</p>}
            {room?.turn && <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary">Turno de {room.turn.participantName} · {turnSecondsLeft === null ? "sem limite" : `${turnSecondsLeft}s`}</p>}</div>
          <div className="flex flex-wrap gap-2">
            <button onClick={copyInvite} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-primary/50"><Copy className="h-4 w-4"/>{copied ? "Link copiado" : "Convidar pessoas"}</button>
            {isHost ? <button onClick={endRoom} className="rounded-full bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground">Encerrar conversa</button> : <a href="/debates" className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold"><DoorOpen className="h-4 w-4"/> Sair</a>}
          </div>
        </header>
        {error && <div role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">{error}</div>}
        {room && room.mode !== "text" && <section className="mt-6 rounded-3xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="flex items-center gap-2 font-semibold"><Video className="h-5 w-5 text-primary"/> {room?.mode === "video" ? "Vídeo e áudio" : "Sala de áudio"}</h2><p className="mt-1 text-xs text-muted-foreground">Ligação direta entre participantes autorizados. O navegador pede permissão para usar os dispositivos.</p></div>
            {!localMedia ? <button onClick={startMedia} disabled={status !== "Dentro da sala"} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-40">Ativar {room?.mode === "video" ? "câmara e microfone" : "microfone"}</button> : <div className="flex flex-wrap gap-2"><button onClick={toggleMic} className="rounded-full border border-border p-2" aria-label={micEnabled ? "Desligar microfone" : "Ligar microfone"}>{micEnabled ? <Mic className="h-4 w-4"/> : <MicOff className="h-4 w-4"/>}</button>{room?.mode === "video" && <button onClick={toggleCamera} className="rounded-full border border-border p-2" aria-label={cameraEnabled ? "Desligar câmara" : "Ligar câmara"}>{cameraEnabled ? <Camera className="h-4 w-4"/> : <CameraOff className="h-4 w-4"/>}</button>}<button onClick={stopMedia} className="rounded-full border border-destructive/30 px-3 py-2 text-xs font-semibold text-destructive">Desligar media</button></div>}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {localMedia && <div className="relative overflow-hidden rounded-2xl bg-muted"><video ref={localVideoRef} autoPlay muted playsInline className="aspect-video w-full object-cover"/><span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-1 text-xs text-white">Tu</span></div>}
            {remoteMedia.map((item) => <RemoteVideo key={item.id} item={item}/>)}
            {!localMedia && remoteMedia.length === 0 && <p className="rounded-xl bg-muted/40 p-5 text-sm text-muted-foreground">Ainda não há ligações de media ativas.</p>}
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">A ligação usa WebRTC direto e servidores STUN públicos. Algumas redes restritivas podem impedir a ligação porque não existe TURN de retransmissão nesta configuração gratuita.</p>
        </section>}
        <div className="mt-6 grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
          <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-semibold"><MessageCircle className="h-5 w-5 text-primary"/> Conversa</h2><button type="button" onClick={downloadTranscript} className="rounded-full border border-border px-3 py-1.5 text-[11px] font-semibold hover:border-primary/50">Guardar transcrição</button></div>
            <div aria-live="polite" className="mt-4 flex h-[420px] flex-col gap-3 overflow-y-auto rounded-2xl bg-muted/30 p-3">
              {messages.length === 0 && <div className="m-auto max-w-xs text-center text-sm text-muted-foreground">A sala está aberta. Dá início à conversa com uma mensagem ou convida alguém através do link.</div>}
              {messages.map((m) => <article key={m.id} className="max-w-[90%] rounded-2xl border border-border bg-card p-3"><div className="flex items-center gap-2 text-[11px]"><strong>{m.sender}</strong><span className="text-muted-foreground">{m.role === "host" ? "Anfitrião" : m.role === "viewer" ? "Público" : "Participante"}</span><time className="ml-auto text-muted-foreground">{new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time></div><p className="mt-1 whitespace-pre-wrap break-words text-sm">{m.text}</p></article>)}
            </div>
            <form onSubmit={sendMessage} className="mt-3 flex gap-2"><input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={2000} placeholder="Escreve uma mensagem…" className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"/><button disabled={!draft.trim() || status !== "Dentro da sala"} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground disabled:opacity-40"><Send className="h-4 w-4"/> Enviar</button></form>
            {!isHost && myRole === "viewer" && <button onClick={toggleHand} className="mt-3 rounded-full border border-primary/30 px-4 py-2 text-xs font-semibold text-primary">{raised ? "Retirar pedido de palavra" : "Pedir a palavra"}</button>}
          </section>
          <aside className="space-y-5">
            <section className="rounded-3xl border border-border bg-card p-5">
              <h2 className="flex items-center gap-2 font-semibold"><Users className="h-5 w-5 text-primary"/> Pessoas na sala <span className="ml-auto text-xs text-muted-foreground">{room?.participants.length ?? 0}</span></h2>
              <div className="mt-4 space-y-2">
                {room?.participants.map((person) => <div key={person.socketId} className="rounded-xl border border-border p-3"><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-xs font-bold">{person.name.slice(0, 1).toUpperCase()}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{person.name}</p><p className="text-[10px] text-muted-foreground">{person.role === "host" ? "Anfitrião" : person.role === "viewer" ? "Público" : person.role === "judge" ? "Juiz" : `Participante · Lado ${person.side || "A"}`}{room?.hands.includes(person.socketId) ? " · pediu a palavra" : ""}</p></div></div>
                  {isHost && person.role !== "host" && <div className="mt-2 flex flex-wrap gap-2">
                    {person.role === "viewer" && <button onClick={() => promote(person.socketId)} className="rounded-full border border-primary/30 px-3 py-1 text-[11px] font-semibold text-primary">Dar a palavra</button>}
                    {isHost && room?.judge && person.role === "viewer" && <button onClick={() => assignJudge(person.socketId)} className="rounded-full border border-amber-500/40 px-3 py-1 text-[11px] font-semibold text-amber-700">Designar juiz</button>}
                    {isHost && person.role === "speaker" && <><button onClick={() => startTurn(person.socketId)} className="rounded-full border border-primary/30 px-3 py-1 text-[11px] font-semibold text-primary">Iniciar turno</button>{(["A","B","C"] as const).map(side=><button key={side} onClick={() => sendSignal("conversation:side:switch", { targetId: person.socketId, side })} className={`rounded-full border px-2 py-1 text-[10px] font-semibold ${(person.side || "A")===side?"border-primary bg-primary/10 text-primary":"border-border text-muted-foreground"}`}>Lado {side}</button>)}</>}
                    <button onClick={() => remove(person.socketId)} className="rounded-full border border-destructive/30 px-3 py-1 text-[11px] font-semibold text-destructive">Remover</button>
                  </div>}
                </div>)}
                {!room && <p className="text-sm text-muted-foreground">A aguardar ligação à sala…</p>}
              </div>
            </section>
            {isHost && room?.turn && <button type="button" onClick={stopTurn} className="w-full rounded-xl border border-destructive/30 px-3 py-2 text-xs font-semibold text-destructive">Terminar turno agora</button>}
            {myRole === "judge" && <section className="rounded-3xl border border-amber-500/30 bg-amber-500/5 p-5"><h2 className="font-semibold">Painel de avaliação</h2><form onSubmit={submitJudgeScore} className="mt-3 space-y-3"><label className="block text-xs font-semibold">Participante<select value={judgeTarget} onChange={e=>setJudgeTarget(e.target.value)} className="mt-1.5 w-full rounded-xl border border-border bg-background p-2.5 text-sm">{room?.participants.filter(p=>p.role==="speaker").map(p=><option key={p.socketId} value={p.socketId}>{p.name}</option>)}</select></label><label className="block text-xs font-semibold">Pontuação<select value={judgeScore} onChange={e=>setJudgeScore(e.target.value)} className="mt-1.5 w-full rounded-xl border border-border bg-background p-2.5 text-sm">{Array.from({length:10},(_,i)=>String(i+1)).map(n=><option key={n} value={n}>{n}/10</option>)}</select></label><textarea value={judgeNote} onChange={e=>setJudgeNote(e.target.value)} maxLength={400} placeholder="Nota sobre a argumentação (opcional)" className="w-full rounded-xl border border-border bg-background p-3 text-sm"/><button disabled={!judgeTarget} className="w-full rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground disabled:opacity-40">Registar avaliação</button></form></section>}
            {room?.scores && room.scores.length>0 && <section className="rounded-3xl border border-border bg-card p-5"><h2 className="font-semibold">Avaliações registadas</h2><div className="mt-3 space-y-2">{room.scores.map(score=><div key={score.id} className="rounded-xl bg-muted/40 p-3"><div className="flex justify-between text-sm"><b>{score.targetName}</b><strong>{score.score}/10</strong></div><p className="mt-1 text-[10px] text-muted-foreground">Por {score.judge}</p>{score.note&&<p className="mt-2 text-xs">{score.note}</p>}</div>)}</div></section>}
            <section className="rounded-3xl border border-border bg-muted/30 p-5"><div className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="h-4 w-4 text-primary"/> Regras da sala</div><p className="mt-2 text-xs leading-5 text-muted-foreground">O anfitrião gere participantes, concede a palavra e controla os turnos. Quando ativado, o juiz pode registar avaliações de 1 a 10. Mantém o respeito e apresenta argumentos claros.</p><p className="mt-3 text-xs text-muted-foreground">O anfitrião tem de permanecer ligado para manter a sala ativa.</p></section>
          </aside>
        </div>
      </div>
    </main>
  )
}

function RemoteVideo({ item }: { item: RemoteMedia }) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  useEffect(() => { if (videoRef.current) videoRef.current.srcObject = item.stream }, [item.stream])
  return <div className="relative overflow-hidden rounded-2xl bg-muted"><video ref={videoRef} autoPlay playsInline controls className="aspect-video w-full object-cover"/><span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-1 text-xs text-white">{item.name}</span></div>
}

export default function ConversationRoomPage() {
  return <Suspense fallback={<main className="min-h-screen bg-background p-8 text-center text-sm text-muted-foreground">A preparar a sala…</main>}><ConversationRoomContent/></Suspense>
}
