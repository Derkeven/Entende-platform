import type { NextAuthConfig } from "next-auth"

// Auth.js v5 uses AUTH_URL; retain NEXTAUTH_URL as a legacy fallback.
// Deriving cookie security from AUTH_URL avoids insecure cookie settings on
// deployments where only the v5 environment variable is configured.
const authBaseUrl =
  process.env.AUTH_URL ?? process.env.NEXTAUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? ""
const useSecureCookies = authBaseUrl.startsWith("https://")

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
      name: useSecureCookies ? "__Host-next-auth.csrf-token" : "next-auth.csrf-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: useSecureCookies,
      },
    },
  },
} satisfies NextAuthConfig

export default authConfig
