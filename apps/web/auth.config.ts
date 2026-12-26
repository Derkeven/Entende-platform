import type { NextAuthConfig } from "next-auth"

// Keep middleware free of Prisma, bcrypt and database adapters.
// The middleware only needs to verify the signed JWT session cookie.
const authConfig = {
  providers: [],
  session: { strategy: "jwt" },
  trustHost: true,
  pages: {
    signIn: "/login",
    error: "/login",
  },
  cookies: {
    csrfToken: {
      name: process.env.NEXTAUTH_URL?.startsWith("https") ? "__Host-next-auth.csrf-token" : "next-auth.csrf-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: !!process.env.NEXTAUTH_URL?.startsWith("https"),
      },
    },
  },
} satisfies NextAuthConfig

export default authConfig
