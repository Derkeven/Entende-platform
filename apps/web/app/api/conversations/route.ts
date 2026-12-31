import { NextResponse } from "next/server"
import { randomUUID } from "crypto"
import { SignJWT } from "jose"
import { auth } from "@/lib/auth"

export const runtime = "nodejs"

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Inicia sessão para criar uma conversa." }, { status: 401 })
  const secretValue = process.env.CONVERSATION_ROOM_SECRET || process.env.FALA_SSO_SECRET || process.env.AUTH_SECRET
  if (!secretValue) return NextResponse.json({ error: "O serviço de convites ainda não está configurado." }, { status: 503 })

  let body: { title?: string; mode?: string; audience?: string; capacity?: number; format?: string; timerSeconds?: number; judge?: boolean; permissions?: Record<string, string[]> } = {}
  try { body = await request.json() } catch { /* use defaults */ }
  const roomId = randomUUID()
  const name = session.user.name || session.user.email?.split("@")[0] || "Anfitrião"
  const formats = ["duelo", "mesa", "painel", "aquario", "entrevista", "relay", "livre"]
  const rawPermissions = body.permissions && typeof body.permissions === "object" ? body.permissions : {}
  const permissions = Object.fromEntries(["A", "B", "C"].map((side) => [side, Array.isArray(rawPermissions[side]) ? rawPermissions[side].filter((target) => ["A", "B", "C"].includes(target) && target !== side).slice(0, 2) : []]))
  const timerSeconds = Math.max(0, Math.min(600, Number(body.timerSeconds) || 0))
  const settings = {
    title: String(body.title || "Conversa ao vivo").trim().slice(0, 120) || "Conversa ao vivo",
    mode: body.mode === "audio" || body.mode === "video" ? body.mode : "text",
    audience: body.audience === "invite" ? "invite" : "public",
    capacity: Math.max(2, Math.min(8, Number(body.capacity) || 8)),
    format: formats.includes(body.format || "") ? body.format : "duelo",
    timerSeconds,
    judge: body.judge === true,
    permissions,
  }
  const secret = new TextEncoder().encode(secretValue)
  const hostToken = await new SignJWT({ id: session.user.id, roomId, role: "host", name: name.slice(0, 60), settings })
    .setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("12h").sign(secret)
  const inviteToken = await new SignJWT({ roomId, role: "viewer", invited: true, name: "Convidado" })
    .setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("30d").sign(secret)
  const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin
  const inviteUrl = new URL(`/conversations/${roomId}`, origin)
  inviteUrl.searchParams.set("invite", inviteToken)
  return NextResponse.json({
    roomId, hostToken, inviteToken, inviteUrl: inviteUrl.toString(),
    settings: {
      ...settings,
    },
  }, { headers: { "Cache-Control": "no-store, private" } })
}
