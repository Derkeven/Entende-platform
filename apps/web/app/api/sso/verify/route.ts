import { NextResponse } from "next/server"
import { SignJWT, jwtVerify } from "jose"
import { db } from "@/lib/db"

const ISSUER = "https://fala-me-facam.vercel.app"
const AUDIENCE = "me-faca-entender"

export async function POST(request: Request) {
  const secretValue = process.env.FALA_SSO_SECRET
  if (!secretValue) return NextResponse.json({ error: "O serviço de autenticação não está configurado." }, { status: 503 })

  const body = await request.json().catch(() => null)
  const ticket = typeof body?.ticket === "string" ? body.ticket : ""
  const sessionToken = typeof body?.sessionToken === "string" ? body.sessionToken : ""
  if ((!ticket && !sessionToken) || ticket.length > 8192 || sessionToken.length > 8192) {
    return NextResponse.json({ error: "Bilhete de autenticação inválido." }, { status: 400 })
  }

  const secret = new TextEncoder().encode(secretValue)

  try {
    if (ticket) {
      const expectedState = typeof body.expectedState === "string" ? body.expectedState : ""
      if (!/^[a-f0-9-]{20,80}$/i.test(expectedState)) {
        return NextResponse.json({ error: "A verificação de segurança da conta está em falta." }, { status: 400 })
      }

      const { payload } = await jwtVerify(ticket, secret, { issuer: ISSUER, audience: AUDIENCE })
      if (!payload.sub || payload.state !== expectedState) {
        return NextResponse.json({ error: "A verificação de segurança da conta falhou." }, { status: 401 })
      }

      const user = await db.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, name: true, username: true, avatarUrl: true },
      })
      if (!user) return NextResponse.json({ error: "A conta já não está disponível." }, { status: 401 })

      const claims = {
        email: user.email,
        name: user.name,
        username: user.username,
        avatarUrl: user.avatarUrl,
      }
      const token = await new SignJWT(claims)
        .setProtectedHeader({ alg: "HS256", typ: "JWT" })
        .setIssuer(ISSUER)
        .setAudience(AUDIENCE)
        .setSubject(user.id)
        .setIssuedAt()
        .setExpirationTime("7d")
        .sign(secret)

      return NextResponse.json({ valid: true, sessionToken: token, user: { id: user.id, ...claims } }, {
        headers: { "Cache-Control": "no-store" },
      })
    }

    const { payload } = await jwtVerify(sessionToken, secret, { issuer: ISSUER, audience: AUDIENCE })
    if (!payload.sub) return NextResponse.json({ error: "Sessão sem utilizador válido." }, { status: 401 })

    const user = await db.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, username: true, avatarUrl: true },
    })
    if (!user) return NextResponse.json({ error: "A conta já não está disponível." }, { status: 401 })

    return NextResponse.json({ valid: true, user }, {
      headers: { "Cache-Control": "no-store" },
    })
  } catch {
    return NextResponse.json({ error: "O bilhete expirou ou não é válido." }, { status: 401 })
  }
}
