"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, Search, Bell, Feather, MessageSquare, TrendingUp, MessagesSquare } from "lucide-react"
import { useSession } from "next-auth/react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/common/UserAvatar"
import { trpc } from "@/lib/trpc/client"
import { cn } from "@/lib/utils"

export function MobileBottomNav() {
  const { data: session } = useSession()
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const { data: countData } = trpc.notification.getCount.useQuery(undefined, {
    enabled: !!session,
    refetchInterval: 30_000,
  })
  const { data: msgCountData } = trpc.message.getUnreadCount.useQuery(undefined, {
    enabled: !!session,
    refetchInterval: 15_000,
  })

  const navItems = [
    { href: "/posts", icon: Home, label: "Início" },
    { href: "/debates", icon: MessagesSquare, label: "Debates" },
    { href: "/search", icon: Search, label: "Explorar" },
    { href: "/trending", icon: TrendingUp, label: "Destaques" },
    { href: "/notifications", icon: Bell, label: "Alertas", badge: countData?.count ?? 0 },
    { href: "/messages", icon: MessageSquare, label: "Mensagens", badge: msgCountData?.count ?? 0 },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/80 bg-background/95 pb-safe backdrop-blur-xl md:hidden">
      <div className="flex h-14 items-center justify-around px-1">
        {navItems.filter(({ href }) => !!session || href === "/posts" || href === "/trending" || href === "/debates").map(({ href, icon: Icon, label, badge }) => {
          const active = mounted && (pathname === href || pathname.startsWith(href + "/"))
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              className={cn("relative flex h-full flex-1 flex-col items-center justify-center gap-0.5 py-1 transition-colors", active ? "text-primary" : "text-muted-foreground")}
            >
              {active && <span className="absolute left-1/2 top-0 h-[3px] w-8 -translate-x-1/2 rounded-b-full bg-primary" />}
              <span className="relative">
                <Icon className="h-5 w-5" />
                {badge != null && badge > 0 && (
                  <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </span>
              <span className="text-[10px] font-medium">{label}</span>
            </Link>
          )
        })}

        {session?.user && (
          <Link
            href={`/profile/${session.user.username}`}
            aria-label="Perfil"
            className={cn("relative flex h-full flex-1 flex-col items-center justify-center gap-0.5 py-1", mounted && pathname.startsWith("/profile") ? "text-primary" : "text-muted-foreground")}
          >
            {mounted && pathname.startsWith("/profile") && <span className="absolute left-1/2 top-0 h-[3px] w-8 -translate-x-1/2 rounded-b-full bg-primary" />}
            <Avatar className="h-6 w-6">
              <AvatarImage src={session.user.image ?? ""} alt={session.user.name ?? ""} />
              <AvatarFallback className="text-[10px]">{session.user.name?.[0]?.toUpperCase() ?? "U"}</AvatarFallback>
            </Avatar>
            <span className="text-[10px] font-medium">Perfil</span>
          </Link>
        )}
      </div>
    </nav>
  )
}
