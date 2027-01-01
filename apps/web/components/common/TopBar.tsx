"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useSession, signOut } from "next-auth/react"
import { Search, LogOut, User, Compass, ExternalLink, Sun, Moon } from "lucide-react"
import { useTheme } from "next-themes"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/common/UserAvatar"
import { useSocket } from "@/hooks/useSocket"

const MAIN_SITE_URL = process.env.NEXT_PUBLIC_MAIN_SITE_URL || ""

export function TopBar() {
  const { data: session } = useSession()
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [menuOpen, setMenuOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const { theme, setTheme } = useTheme()
  useEffect(() => setMounted(true), [])
  useSocket()

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (q) {
      router.push(`/search?q=${encodeURIComponent(q)}`)
      setQuery("")
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/80 bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-3 px-3 md:px-5">
        <Link href="/posts" className="group flex min-w-0 shrink-0 items-center gap-2.5" aria-label="Fala! — comunidade">
          <Image src="/brand/fala-symbol.svg" alt="" width={36} height={36} className="block h-9 w-9 shrink-0 object-contain" priority />
          <span className="flex flex-col leading-none">
            <span className="text-[21px] font-semibold tracking-[-0.075em] text-foreground">Fala!</span>
            <span className="mt-1 text-[8px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">comunidade Me Faça Entender</span>
          </span>
        </Link>

        {session && <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md mx-6">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              placeholder="Procurar ideias, pessoas e temas…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-full border border-border/80 bg-muted/60 py-2 pl-9 pr-4 text-sm outline-none transition-all placeholder:text-muted-foreground/80 focus:border-primary/50 focus:bg-card focus:ring-2 focus:ring-primary/10"
            />
          </div>
        </form>}

        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={mounted && theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"} title={mounted && theme === "dark" ? "Tema claro" : "Tema escuro"} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition hover:border-primary/40 hover:bg-accent hover:text-primary">
            {mounted && theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          {!session && <>
            <Link href="/login" className="rounded-full px-3 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-accent hover:text-foreground">Entrar</Link>
            <Link href="/register" className="rounded-full bg-primary px-3 py-2 text-xs font-bold text-primary-foreground shadow-sm transition hover:brightness-105">Criar conta</Link>
          </>}
          {MAIN_SITE_URL && (
            <a href={MAIN_SITE_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:px-3">
              <ExternalLink className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Site principal</span>
            </a>
          )}
          <Link href="/search" className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-primary md:hidden" aria-label="Explorar">
            <Compass className="h-5 w-5" />
          </Link>

          {session?.user && (
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label="Abrir menu da conta"
                aria-expanded={menuOpen}
                className="rounded-full ring-offset-background transition-all hover:ring-2 hover:ring-primary/30 focus-visible:outline-none"
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={session.user.image ?? ""} alt={session.user.name ?? ""} />
                  <AvatarFallback className="text-xs">{session.user.name?.[0]?.toUpperCase() ?? "U"}</AvatarFallback>
                </Avatar>
              </button>

              {menuOpen && (
                <>
                  <button className="fixed inset-0 z-40 cursor-default" aria-label="Fechar menu" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-2xl border bg-card p-1.5 shadow-xl">
                    <Link href={`/profile/${session.user.username}`} onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-accent">
                      <User className="h-4 w-4" /> O meu perfil
                    </Link>
                    <button onClick={() => signOut({ callbackUrl: "/login" })} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-muted-foreground hover:bg-accent hover:text-foreground">
                      <LogOut className="h-4 w-4" /> Terminar sessão
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
