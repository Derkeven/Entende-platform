import { NextResponse } from "next/server"
import { SignJWT } from "jose"
import { auth } from "@/lib/auth"

const MAIN_SITE_URL = process.env.NEXT_PUBLIC_MAIN_SITE_URL
const FALA_SSO_SECRET = process.env.FALA_SSO_SECRET

export async function GET(request: Request) {
  const url = new URL(request.url)
  const state = url.searchParams.get("state")

  if (!MAIN_SITE_URL || !FALA_SSO_SECRET || !state || !/^[a-f0-9-]{20,80}$/i.test(state)) {
    return NextResponse.json({ error: "Não foi possível iniciar a ligação segura da conta." }, { status: 400 })
  }

  const session = await auth()
  if (!session?.user?.id) {
    const callbackUrl = `/api/sso/authorize?state=${encodeURIComponent(state)}`
    return NextResponse.redirect(new URL(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`, url.origin))
  }

  const ticket = await new SignJWT({
    email: session.user.email ?? null,
    name: session.user.name ?? null,
    username: session.user.username ?? null,
    avatarUrl: session.user.image ?? null,
    state,
    aud: "me-faca-entender",
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer("https://fala-me-facam.vercel.app")
    .setSubject(session.user.id)
    .setIssuedAt()
    .setExpirationTime("90s")
    .sign(new TextEncoder().encode(FALA_SSO_SECRET))

  const callback = new URL("/api/auth/callback", MAIN_SITE_URL)
  callback.searchParams.set("ticket", ticket)
  return NextResponse.redirect(callback)
}
