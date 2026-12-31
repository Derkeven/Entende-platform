import express from "express"
import { createServer } from "http"
import { randomUUID } from "crypto"
import { Server, Socket } from "socket.io"
import Redis from "ioredis"
import cors from "cors"
import { jwtVerify } from "jose"
import { createAdapter } from "@socket.io/redis-adapter"
import { logger } from "./logger"

type RoomSettings = { title: string; mode: "text" | "audio" | "video"; audience: "public" | "invite"; capacity: number }
type Participant = { socketId: string; userId: string | null; name: string; role: "host" | "speaker" | "viewer"; joinedAt: number }
type Room = { id: string; hostId: string; settings: RoomSettings; participants: Map<string, Participant>; hands: Set<string>; createdAt: number }
const rooms = new Map<string, Room>()

const app = express()
app.use(cors({ origin: process.env.WEB_URL || "http://localhost:3000" }))
app.use(express.json())
const httpServer = createServer(app)
const io = new Server(httpServer, { cors: { origin: process.env.WEB_URL || "http://localhost:3000" }, maxHttpBufferSize: 1e6 })
const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379")
const subscriber = new Redis(process.env.REDIS_URL || "redis://localhost:6379")
const pubClient = new Redis(process.env.REDIS_URL || "redis://localhost:6379")
const subClient = pubClient.duplicate()
io.adapter(createAdapter(pubClient, subClient))
const AUTH_SECRET = process.env.AUTH_SECRET || ""

subscriber.psubscribe("notifications:*", "activity:*", (err) => {
  if (err) logger.error({ err }, "Redis subscribe error")
  else logger.info("Subscribed to notification and activity channels")
})
subscriber.on("pmessage", (_pattern, channel, message) => {
  const [prefix, userId] = channel.split(":")
  if (!userId) return
  if (prefix === "notifications") io.to(userId).emit("notification:new", JSON.parse(message))
  else if (prefix === "activity") io.to(userId).emit("activity:new", JSON.parse(message))
})

io.use(async (socket, next) => {
  const token = socket.handshake.auth.token as string
  if (!token || !AUTH_SECRET) return next(new Error("Autenticação indisponível"))
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(AUTH_SECRET), { algorithms: ["HS256"] })
    const roomId = typeof payload.roomId === "string" ? payload.roomId : undefined
    const role = payload.role === "host" || payload.role === "speaker" || payload.role === "viewer" ? payload.role : undefined
    const userId = typeof payload.id === "string" ? payload.id : undefined
    if (!userId && (!roomId || !role)) return next(new Error("Token inválido"))
    socket.data.userId = userId ?? null
    socket.data.roomId = roomId
    socket.data.role = role ?? "member"
    socket.data.displayName = typeof payload.name === "string" ? payload.name.slice(0, 60) : "Convidado"
    socket.data.invited = payload.invited === true
    next()
  } catch {
    next(new Error("Sessão expirada ou convite inválido"))
  }
})

function publicState(room: Room) {
  return { id: room.id, title: room.settings.title, mode: room.settings.mode, audience: room.settings.audience,
    capacity: room.settings.capacity, participants: [...room.participants.values()].map(({ socketId, ...p }) => p),
    hands: [...room.hands], createdAt: room.createdAt }
}
function sendState(room: Room) { io.to(room.id).emit("conversation:state", publicState(room)) }
function getRoom(socket: Socket) { const id = socket.data.roomId as string | undefined; return id ? rooms.get(id) : undefined }
function isHost(socket: Socket, room: Room) { return socket.data.role === "host" && room.hostId === socket.data.userId }

io.on("connection", (socket) => {
  const userId = socket.data.userId as string | null
  if (userId) socket.join(userId)
  logger.info({ userId, clients: io.engine.clientsCount }, "Socket connected")

  socket.on("conversation:create", (input: { title?: string; mode?: string; audience?: string; capacity?: number }, ack?: (r: unknown) => void) => {
    const roomId = socket.data.roomId as string | undefined
    if (!roomId || socket.data.role !== "host" || !userId) { ack?.({ ok: false, error: "Convite de anfitrião inválido" }); return }
    const settings: RoomSettings = {
      title: String(input?.title || "Conversa ao vivo").trim().slice(0, 120) || "Conversa ao vivo",
      mode: input?.mode === "audio" || input?.mode === "video" ? input.mode : "text",
      audience: input?.audience === "invite" ? "invite" : "public",
      capacity: Math.max(2, Math.min(8, Number(input?.capacity) || 8)),
    }
    const room: Room = { id: roomId, hostId: userId, settings, participants: new Map(), hands: new Set(), createdAt: Date.now() }
    rooms.set(roomId, room)
    socket.join(roomId)
    room.participants.set(socket.id, { socketId: socket.id, userId, name: String(socket.data.displayName || "Anfitrião"), role: "host", joinedAt: Date.now() })
    sendState(room)
    ack?.({ ok: true, room: publicState(room) })
  })

  socket.on("conversation:join", (_input: unknown, ack?: (r: unknown) => void) => {
    const room = getRoom(socket)
    if (!room) { ack?.({ ok: false, error: "Esta sala já não está disponível. Peça ao anfitrião um novo convite." }); return }
    const role = socket.data.role as Participant["role"]
    if (room.settings.audience === "invite" && role === "viewer" && !socket.data.userId && !socket.data.invited) { ack?.({ ok: false, error: "Esta conversa é apenas para convidados." }); return }
    if (room.participants.size >= room.settings.capacity && role !== "viewer") { ack?.({ ok: false, error: "A sala atingiu o limite de participantes." }); return }
    socket.join(room.id)
    room.participants.set(socket.id, { socketId: socket.id, userId: socket.data.userId, name: String(socket.data.displayName || "Convidado"), role, joinedAt: Date.now() })
    sendState(room)
    ack?.({ ok: true, room: publicState(room) })
  })

  socket.on("conversation:message", (raw: unknown) => {
    const room = getRoom(socket); const participant = room?.participants.get(socket.id)
    if (!room || !participant) return
    const message = typeof raw === "string" ? raw.trim().slice(0, 2000) : ""
    if (!message) return
    io.to(room.id).emit("conversation:message", { id: randomUUID(), roomId: room.id, sender: participant.name, role: participant.role, text: message, createdAt: Date.now() })
  })

  socket.on("conversation:hand", (raised: boolean) => {
    const room = getRoom(socket); const participant = room?.participants.get(socket.id)
    if (!room || !participant || participant.role === "viewer") return
    if (raised) room.hands.add(socket.id); else room.hands.delete(socket.id)
    sendState(room)
  })

  socket.on("conversation:promote", (targetSocketId: string, ack?: (r: unknown) => void) => {
    const room = getRoom(socket)
    if (!room || !isHost(socket, room)) { ack?.({ ok: false }); return }
    const target = room.participants.get(targetSocketId)
    if (!target) { ack?.({ ok: false }); return }
    target.role = "speaker"; room.hands.delete(targetSocketId); sendState(room); ack?.({ ok: true })
  })

  socket.on("conversation:remove", (targetSocketId: string, ack?: (r: unknown) => void) => {
    const room = getRoom(socket)
    if (!room || !isHost(socket, room)) { ack?.({ ok: false }); return }
    const target = room.participants.get(targetSocketId)
    if (!target || target.role === "host") { ack?.({ ok: false }); return }
    io.sockets.sockets.get(targetSocketId)?.disconnect(true)
    room.participants.delete(targetSocketId); room.hands.delete(targetSocketId); sendState(room); ack?.({ ok: true })
  })

  socket.on("conversation:signal", (targetSocketId: string, signal: unknown) => {
    const room = getRoom(socket); const participant = room?.participants.get(socket.id)
    if (!room || !participant || !room.participants.has(targetSocketId)) return
    if (participant.role === "viewer") return
    io.to(targetSocketId).emit("conversation:signal", { from: socket.id, signal })
  })

  socket.on("conversation:end", () => {
    const room = getRoom(socket)
    if (!room || !isHost(socket, room)) return
    io.to(room.id).emit("conversation:ended", { roomId: room.id })
    rooms.delete(room.id)
  })

  socket.on("disconnect", () => {
    const room = getRoom(socket)
    if (room) {
      const participant = room.participants.get(socket.id)
      room.participants.delete(socket.id); room.hands.delete(socket.id)
      if (participant?.role === "host") {
        io.to(room.id).emit("conversation:ended", { roomId: room.id, reason: "O anfitrião saiu da sala." })
        rooms.delete(room.id)
      } else sendState(room)
    }
    logger.info({ userId, clients: io.engine.clientsCount }, "Socket disconnected")
  })
})

app.post("/notify", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "")
  if (!token || !AUTH_SECRET) { res.status(401).json({ error: "Unauthorized" }); return }
  try { await jwtVerify(token, new TextEncoder().encode(AUTH_SECRET), { algorithms: ["HS256"] }) }
  catch { res.status(401).json({ error: "Invalid or expired token" }); return }
  const { recipientId, notification } = req.body as { recipientId: string; notification: unknown }
  if (!recipientId) { res.status(400).json({ error: "recipientId required" }); return }
  io.to(recipientId).emit("notification:new", notification)
  res.json({ ok: true })
})
app.get("/health", (_req, res) => res.json({ ok: true, clients: io.engine.clientsCount, activeRooms: rooms.size }))
function gracefulShutdown(signal: string) {
  logger.info({ signal }, "Shutting down gracefully")
  io.close(() => {
    subscriber.punsubscribe()
    Promise.all([subscriber.quit(), redis.quit(), pubClient.quit(), subClient.quit()]).catch(() => {})
    httpServer.close(() => process.exit(0))
  })
  setTimeout(() => process.exit(1), 10_000)
}
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"))
process.on("SIGINT", () => gracefulShutdown("SIGINT"))
const PORT = process.env.PORT || 3001
httpServer.listen(PORT, () => logger.info({ port: PORT }, "Socket.IO server running"))
