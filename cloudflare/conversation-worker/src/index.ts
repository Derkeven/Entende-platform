import { DurableObject } from "cloudflare:workers"
export interface Env { ROOMS: DurableObjectNamespace; AUTH_SECRET: string }
type Role = "host" | "speaker" | "viewer"
type Member = { id: string; userId: string | null; name: string; role: Role; joinedAt: number }
type Room = { id: string; title: string; mode: "text"; audience: "public" | "invite"; capacity: number; createdAt: number; ended: boolean; hands: string[] }

function decodePart(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/")
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4))
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}
async function verifyToken(token: string, secret: string): Promise<Record<string, unknown> | null> {
  try {
    const parts = token.split(".")
    if (parts.length !== 3) return null
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"])
    const valid = await crypto.subtle.verify("HMAC", key, decodePart(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]))
    if (!valid) return null
    const payload = JSON.parse(new TextDecoder().decode(decodePart(parts[1]))) as Record<string, unknown>
    if (typeof payload.exp === "number" && payload.exp * 1000 < Date.now()) return null
    return payload
  } catch { return null }
}

export class ConversationRoom extends DurableObject<Env> {
  private send(ws: WebSocket, event: string, data: unknown) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ event, data }))
  }
  private members(): Member[] {
    return this.ctx.getWebSockets().map((ws) => {
      try { return ws.deserializeAttachment() as Member } catch { return null }
    }).filter((value): value is Member => Boolean(value))
  }
  private async state(): Promise<{ room: Room; participants: Member[] }> {
    const room = await this.ctx.storage.get<Room>("room")
    return { room: room!, participants: this.members() }
  }
  private async broadcastState() {
    const room = await this.ctx.storage.get<Room>("room")
    if (!room) return
    const state = { ...room, participants: this.members() }
    for (const ws of this.ctx.getWebSockets()) this.send(ws, "conversation:state", state)
  }
  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") return new Response("WebSocket upgrade required", { status: 426 })
    const role = request.headers.get("x-room-role") as Role | null
    const userId = request.headers.get("x-user-id")
    const name = request.headers.get("x-display-name") || "Convidado"
    const invited = request.headers.get("x-invited") === "true"
    const roomId = new URL(request.url).pathname.split("/").pop() || ""
    if (role === "host") {
      const raw = request.headers.get("x-room-settings")
      let settings = { title: "Conversa ao vivo", audience: "public" as "public" | "invite", capacity: 8 }
      try { if (raw) settings = { ...settings, ...JSON.parse(raw) } } catch { /* defaults */ }
      await this.ctx.storage.put<Room>("room", { id: roomId, title: String(settings.title).slice(0, 120), mode: "text", audience: settings.audience === "invite" ? "invite" : "public", capacity: Math.max(2, Math.min(8, Number(settings.capacity) || 8)), createdAt: Date.now(), ended: false, hands: [] })
    }
    const room = await this.ctx.storage.get<Room>("room")
    if (!room || room.id !== roomId || room.ended) return new Response("Sala indisponível ou encerrada", { status: 404 })
    if (room.audience === "invite" && role === "viewer" && !invited) return new Response("Esta sala é apenas para convidados", { status: 403 })
    const members = this.members()
    if (role !== "viewer" && members.filter((m) => m.role !== "viewer").length >= room.capacity) return new Response("Sala cheia", { status: 409 })
    const pair = new WebSocketPair()
    const [client, server] = Object.values(pair)
    const member: Member = { id: crypto.randomUUID(), userId, name: name.slice(0, 60), role: role || "viewer", joinedAt: Date.now() }
    server.serializeAttachment(member)
    this.ctx.acceptWebSocket(server)
    await this.broadcastState()
    this.send(server, "conversation:connected", { id: member.id, roomId })
    return new Response(null, { status: 101, webSocket: client })
  }
  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    let payload: { event?: string; data?: unknown }
    try { payload = JSON.parse(typeof message === "string" ? message : new TextDecoder().decode(message)) } catch { return }
    const member = ws.deserializeAttachment() as Member
    const room = await this.ctx.storage.get<Room>("room")
    if (!room || room.ended) return
    if (payload.event === "conversation:message") {
      const text = typeof payload.data === "string" ? payload.data.trim().slice(0, 2000) : ""
      if (!text) return
      const data = { id: crypto.randomUUID(), sender: member.name, role: member.role, text, createdAt: Date.now() }
      for (const client of this.ctx.getWebSockets()) this.send(client, "conversation:message", data)
    } else if (payload.event === "conversation:hand") {
      const hands = new Set(room.hands)
      if (payload.data === true) hands.add(member.id); else hands.delete(member.id)
      await this.ctx.storage.put("room", { ...room, hands: [...hands] })
      await this.broadcastState()
    } else if (payload.event === "conversation:promote" && member.role === "host") {
      const targetId = String(payload.data || "")
      for (const client of this.ctx.getWebSockets()) {
        const target = client.deserializeAttachment() as Member
        if (target.id === targetId && target.role !== "host") { target.role = "speaker"; client.serializeAttachment(target) }
      }
      await this.ctx.storage.put("room", { ...room, hands: room.hands.filter((id) => id !== targetId) })
      await this.broadcastState()
    } else if (payload.event === "conversation:remove" && member.role === "host") {
      const targetId = String(payload.data || "")
      for (const client of this.ctx.getWebSockets()) {
        const target = client.deserializeAttachment() as Member
        if (target.id === targetId && target.role !== "host") client.close(4001, "Removido pelo anfitrião")
      }
      await this.broadcastState()
    } else if (payload.event === "conversation:end" && member.role === "host") {
      await this.ctx.storage.put("room", { ...room, ended: true })
      for (const client of this.ctx.getWebSockets()) this.send(client, "conversation:ended", { reason: "O anfitrião encerrou a conversa." })
      for (const client of this.ctx.getWebSockets()) client.close(1000, "Conversa encerrada")
      await this.ctx.storage.delete("room")
    }
  }
  async webSocketClose(ws: WebSocket) {
    const member = ws.deserializeAttachment() as Member
    const room = await this.ctx.storage.get<Room>("room")
    if (member?.role === "host" && room) {
      await this.ctx.storage.put("room", { ...room, ended: true })
      for (const client of this.ctx.getWebSockets()) this.send(client, "conversation:ended", { reason: "O anfitrião saiu da sala." })
      for (const client of this.ctx.getWebSockets()) client.close(1000, "Anfitrião saiu")
      await this.ctx.storage.delete("room")
    } else await this.broadcastState()
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === "/health") return Response.json({ ok: true, service: "fala-conversations" })
    const match = url.pathname.match(/^\/rooms\/([a-zA-Z0-9-]+)$/)
    if (!match) return new Response("Not found", { status: 404 })
    const token = url.searchParams.get("token")
    if (!token || !env.AUTH_SECRET) return new Response("Invite token required", { status: 401 })
    const claims = await verifyToken(token, env.AUTH_SECRET)
    if (!claims || claims.roomId !== match[1]) return new Response("Invalid or expired invite", { status: 401 })
    const role = claims.role
    if (role !== "host" && role !== "speaker" && role !== "viewer") return new Response("Invalid role", { status: 403 })
    const id = env.ROOMS.idFromName(match[1])
    const stub = env.ROOMS.get(id)
    const headers = new Headers(request.headers)
    headers.set("x-room-role", role)
    headers.set("x-user-id", typeof claims.id === "string" ? claims.id : "")
    headers.set("x-display-name", typeof claims.name === "string" ? claims.name : "Convidado")
    headers.set("x-invited", claims.invited === true ? "true" : "false")
    if (claims.settings) headers.set("x-room-settings", JSON.stringify(claims.settings))
    return stub.fetch(new Request(request, { headers }))
  },
}
