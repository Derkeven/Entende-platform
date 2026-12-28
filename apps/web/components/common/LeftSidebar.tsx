"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession, signOut } from "next-auth/react"
import {
  Home, Search, Bell, MessageSquare, Bookmark, BookOpen, Film, MapPin,
  Target, LogOut, Feather, Sun, Moon, Library, TrendingUp, Compass, MessagesSquare, Sparkles,
} from "lucide-react"
import { useTheme } from "next-themes"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/common/UserAvatar"
import { trpc } from "@/lib/trpc/client"
import { cn } from "@/lib/utils"

interface LeftSidebarProps {
  onCompose: () => void
}

export function LeftSidebar({ onCompose }: LeftSidebarProps) {
  const { data: session } = useSession()
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)
  const { theme, setTheme } = useTheme()
  useEffect(() => { setMounted(true) }, [])

  const { data: notifCount } = trpc.notification.getCount.useQuery(undefined, {
    enabled: !!session,
    refetchInterval: 30_000,
  })
  const { data: msgCount } = trpc.message.getUnreadCount.useQuery(undefined, {
    enabled: !!session,
    refetchInterval: 15_000,
  })

  const username = session?.user?.username ?? ""
  const navItems = [
    { href: "/posts", icon: Home, label: "Início" },
    { href: "/debates", icon: MessagesSquare, label: "Debates" },
    { href: "/search", icon: Compass, label: "Explorar" },
    { href: "/learn", icon: Sparkles, label: "Estudar e compreender" },
    { href: "/trending", icon: TrendingUp, label: "Em destaque" },
    { href: "/notifications", icon: Bell, label: "Notificações", badge: notifCount?.count },
    { href: "/messages", icon: MessageSquare, label: "Mensagens", badge: msgCount?.count },
    { href: "/bookmarks", icon: Bookmark, label: "Guardados" },
    { href: "/collections", icon: Library, label: "Coleções" },
  ]
  const libraryItems = [
    { href: `/profile/${username}/books`, icon: BookOpen, label: "Leituras" },
    { href: `/profile/${username}/movies`, icon: Film, label: "Filmes e séries" },
    { href: `/profile/${username}/places`, icon: MapPin, label: "Lugares" },
    { href: `/profile/${username}/goals`, icon: Target, label: "Objetivos" },
  ]

  function isActive(href: string) {
    if (!mounted) return false
    return pathname === href || pathname.startsWith(href + "/")
  }

  const navLink = (item: typeof navItems[number]) => {
    const Icon = item.icon
    return (
      <Link
        key={item.href}
        href={item.href}
        title={item.label}
        className={cn(
          "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
          "md:justify-center lg:justify-start",
          isActive(item.href)
            ? "bg-primary/10 text-primary shadow-[inset_2px_0_0_hsl(var(--primary))]"
            : "text-muted-foreground hover:bg-accent hover:text-foreground"
        )}
      >
        <Icon className="h-[19px] w-[19px] shrink-0" />
        <span className="hidden lg:inline">{item.label}</span>
        {item.badge != null && item.badge > 0 && (
          <span className="absolute left-7 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground lg:static lg:ml-auto">
            {item.badge > 99 ? "99+" : item.badge}
          </span>
        )}
      </Link>
    )
  }

  return (
    <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-16 shrink-0 flex-col border-r border-border/70 bg-background/80 md:flex lg:w-64">
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5 lg:px-3">
        <div className="mb-4 hidden px-3 lg:block">
          <p className="entende-eyebrow">FALA! · ME FAÇA ENTENDER</p>
          <p className="mt-1 text-xs text-muted-foreground">O teu espaço de ideias</p>
        </div>
        {(session ? navItems : navItems.filter((item) => ["/posts", "/debates", "/search", "/trending"].includes(item.href))).map(navLink)}

        {session && <>
        <div className="my-4 border-t border-border/70" />
        <p className="mb-2 hidden px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground lg:block">
          A tua biblioteca
        </p>
        {libraryItems.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            title={label}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors md:justify-center lg:justify-start",
              isActive(href) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <Icon className="h-[19px] w-[19px] shrink-0" />
            <span className="hidden lg:inline">{label}</span>
          </Link>
        ))}

        </>}

        <div className="pt-4">
          {session ? <button
            onClick={onCompose}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 py-3 text-sm font-bold text-primary-foreground shadow-md shadow-primary/15 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 md:h-11 md:w-11 md:px-0 lg:h-auto lg:w-full lg:py-3"
            title="Publicar uma ideia"
          >
            <Feather className="h-[18px] w-[18px] shrink-0" />
            <span className="hidden lg:inline">Publicar uma ideia</span>
          </button> : <Link href="/register" className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 py-3 text-sm font-bold text-primary-foreground shadow-md shadow-primary/15 transition-all hover:-translate-y-0.5 md:h-11 md:w-11 md:px-0 lg:h-auto lg:w-full lg:py-3" title="Criar conta">
            <Feather className="h-[18px] w-[18px] shrink-0" />
            <span className="hidden lg:inline">Junta-te ao Fala!</span>
          </Link>}
        </div>
      </nav>

      <div className="border-t border-border/70 p-2 lg:p-3">
        {session &&         <Link href={`/profile/${username}`} className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-accent md:justify-center lg:justify-start">
          <Avatar className="h-8 w-8">
            <AvatarImage src={session.user?.image ?? ""} alt={session.user?.name ?? ""} />
            <AvatarFallback className="text-xs">{session.user?.name?.[0]?.toUpperCase() ?? "U"}</AvatarFallback>
          </Avatar>
          <div className="hidden min-w-0 lg:block">
            <p className="truncate text-sm font-semibold">{session.user?.name}</p>
            <p className="truncate text-xs text-muted-foreground">@{username}</p>
          </div>
        </Link>}
        <div className="mt-1 flex items-center gap-1">
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:justify-start"
            title={mounted && theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
          >
            {mounted && theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span className="hidden lg:inline">{mounted && theme === "dark" ? "Tema claro" : "Tema escuro"}</span>
          </button>
          {session && <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="flex items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:justify-start"
            title="Terminar sessão"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden lg:inline">Sair</span>
          </button>}
        </div>
      </div>
    </aside>
  )
}
