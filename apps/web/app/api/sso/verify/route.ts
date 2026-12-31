import { NextResponse } from "next/server"
import { SignJWT, jwtVerify } from "jose"

const ISSUER = "https://fala-me-facam.vercel.app"
const AUDIENCE = "me-faca-entender"

export async function POST(request: Request) {
  const secretValue = process.env.FALA_SSO_SECRET
  if (!secretValue) return NextResponse.json({ error: "O serviço de autenticação não está configurado." }, { status: 503 })

  const body = await request.json().catch(() => null)
  const token = typeof body?.ticket === "string" ? body.ticket : typeof body?.sessionToken === "string" ? body.sessionToken : ""
  if (!token || token.length > 8192) return NextResponse.json({ error: "Bilhete de autenticação inválido." }, { status: 400 })

  try {
    const secret = new TextEncoder().encode(secretValue)
    const { payload } = await jwtVerify(token, secret, { issuer: ISSUER, audience: AUDIENCE })
    const claims = {
      id: payload.sub || "",
      email: typeof payload.email === "string" ? payload.email : null,
      name: typeof payload.name === "string" ? payload.name : null,
      username: typeof payload.username === "string" ? payload.username : null,
      avatarUrl: typeof payload.avatarUrl === "string" ? payload.avatarUrl : null,
    }
    if (!claims.id) return NextResponse.json({ error: "Sessão sem utilizador válido." }, { status: 401 })

    if (typeof body.expectedState === "string" && payload.state !== body.expectedState) {
      return NextResponse.json({ error: "A verificação de segurança da conta falhou." }, { status: 401 })
    }

    if (typeof body.ticket === "string") {
      const sessionToken = await new SignJWT(claims)
        .setProtectedHeader({ alg: "HS256", typ: "JWT" })
        .setIssuer(ISSUER)
        .setAudience(AUDIENCE)
        .setSubject(claims.id)
        .setIssuedAt()
        .setExpirationTime("7d")
        .sign(secret)
      return NextResponse.json({ valid: true, sessionToken, user: claims }, { headers: { "Cache-Control": "no-store" } })
    }

    return NextResponse.json({ valid: true, user: claims }, { headers: { "Cache-Control": "no-store" } })
  } catch {
    return NextResponse.json({ error: "O bilhete expirou ou não é válido." }, { status: 401 })
  }
}
