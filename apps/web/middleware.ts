import NextAuth from "next-auth"
import authConfig from "@/auth.config"
import { NextResponse } from "next/server"
import { isGuestAccessActive } from "@/lib/guest-access"

const guestReadable = (pathname: string) =>
  pathname === "/" || ["/posts", "/trending", "/post", "/conversations"].some((path) => pathname === path || pathname.startsWith(path + "/"))

const { auth } = NextAuth(authConfig)
export default auth((req) => {
  const { pathname } = req.nextUrl
  const isAuthenticated = !!req.auth
  const isAuthPage = pathname === "/login" || pathname === "/register"
  const isPublicPath = isAuthPage || pathname.startsWith("/api/auth") || pathname.startsWith("/api/sso") || pathname.startsWith("/api/media")
  if (!isAuthenticated && !isPublicPath) {
    if (guestReadable(pathname) && (isGuestAccessActive() || pathname.startsWith("/conversations/"))) return NextResponse.next()
    const loginUrl = new URL("/login", req.url)
    if (pathname.startsWith("/") && !pathname.startsWith("//")) loginUrl.searchParams.set("callbackUrl", pathname)
    return NextResponse.redirect(loginUrl)
  }
  if (isAuthenticated && isAuthPage) return NextResponse.redirect(new URL("/posts", req.url))
  return NextResponse.next()
})
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|api/trpc|api/socket).*)"] }
