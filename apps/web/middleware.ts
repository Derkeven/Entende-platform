import NextAuth from "next-auth"
import authConfig from "@/auth.config"
import { NextResponse } from "next/server"

// Keep the Edge middleware lightweight: no Prisma or password-hashing imports.
const { auth } = NextAuth(authConfig)

export default auth((req) => {
  const { pathname } = req.nextUrl
  const isAuthenticated = !!req.auth

  const publicPaths = ["/login", "/register", "/api/auth"]
  const isPublicPath = publicPaths.some((p) => pathname.startsWith(p))

  if (!isAuthenticated && !isPublicPath) {
    const loginUrl = new URL("/login", req.url)
    if (pathname.startsWith("/") && !pathname.startsWith("//")) {
      loginUrl.searchParams.set("callbackUrl", pathname)
    }
    return NextResponse.redirect(loginUrl)
  }

  if (isAuthenticated && (pathname === "/login" || pathname === "/register")) {
    return NextResponse.redirect(new URL("/posts", req.url))
  }

  return NextResponse.next()
})

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/trpc|api/socket).*)"],
}
