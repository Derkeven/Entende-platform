"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import { useSession } from "next-auth/react"
import dynamic from "next/dynamic"
import { Feather } from "lucide-react"
import { TopBar } from "@/components/common/TopBar"
import { LeftSidebar } from "@/components/common/LeftSidebar"
import { RightSidebar } from "@/components/common/RightSidebar"
import { MobileBottomNav } from "@/components/common/MobileBottomNav"
import { trpc } from "@/lib/trpc/client"
import { ProfileOnboarding } from "@/components/profile/ProfileOnboarding"

const ComposeModal = dynamic(
  () => import("@/components/common/ComposeModal").then((m) => ({ default: m.ComposeModal })),
  { ssr: false }
)

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const [composing, setComposing] = useState(false)
  const { data: session } = useSession()
  const pathname = usePathname()
  const isMessaging = pathname === "/messages" || pathname.startsWith("/messages/")
  const { data: unreadMessages } = trpc.message.getUnreadCount.useQuery(undefined, { enabled: !!session, refetchInterval: 10_000 })
  const heartbeat = trpc.user.heartbeat.useMutation()
  const heartbeatMutate = heartbeat.mutate

  useEffect(() => {
    if (!session?.user?.id) return
    const sendHeartbeat = () => { if (document.visibilityState === "visible") heartbeatMutate() }
    sendHeartbeat()
    const interval = window.setInterval(sendHeartbeat, 30_000)
    document.addEventListener("visibilitychange", sendHeartbeat)
    return () => { window.clearInterval(interval); document.removeEventListener("visibilitychange", sendHeartbeat) }
  }, [session?.user?.id, heartbeatMutate])
  const previousUnreadCount = useRef<number | null>(null)

  useEffect(() => {
    const count = unreadMessages?.count
    if (count === undefined) return
    if (previousUnreadCount.current !== null && count > previousUnreadCount.current && !isMessaging) {
      try {
        if ("vibrate" in navigator) navigator.vibrate([100, 50, 100])
        const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (AudioContextClass) {
          const audio = new AudioContextClass()
          const oscillator = audio.createOscillator()
          const gain = audio.createGain()
          oscillator.type = "sine"
          oscillator.frequency.value = 740
          gain.gain.setValueAtTime(0.0001, audio.currentTime)
          gain.gain.exponentialRampToValueAtTime(0.06, audio.currentTime + 0.02)
          gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.18)
          oscillator.connect(gain)
          gain.connect(audio.destination)
          oscillator.start()
          oscillator.stop(audio.currentTime + 0.2)
          oscillator.onended = () => { void audio.close() }
        }
        if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
          new Notification("Nova mensagem no Fala!", { body: "Recebeste uma nova mensagem." })
        }
      } catch { /* O navegador pode bloquear estes avisos. */ }
    }
    previousUnreadCount.current = count
  }, [unreadMessages?.count, isMessaging])

  return (
    <div className="min-h-screen bg-background">
      <TopBar />
      {!session && <div className="border-b border-[#e7d9d1] bg-[#fff8f2] px-4 py-2.5 text-[#51444a]"><div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs"><span>Estás a explorar o Fala! como visitante. Para participar, cria uma conta.</span><Link href="/register" className="font-bold text-[#bd6263] underline underline-offset-2">Criar conta</Link><Link href="/login" className="font-semibold text-[#80666a]">Entrar</Link></div></div>}

      <div className="mx-auto max-w-[1280px] flex">
        <LeftSidebar onCompose={() => setComposing(true)} />

        <main className="fala-main-content flex-1 min-w-0 min-h-[calc(100vh-3.5rem)] pb-20 md:pb-0">
          <div key={pathname} className="fala-page-transition">{children}</div>
        </main>

        {session && <RightSidebar />}
      </div>

      {/* Mobile FAB compose */}
      {session && !isMessaging && <button
        onClick={() => setComposing(true)}
        aria-label="Publicar uma ideia"
        className="fixed bottom-20 right-4 z-50 md:hidden h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/20 flex items-center justify-center hover:shadow-xl active:scale-95 transition-all"
      >
        <Feather className="h-6 w-6" />
      </button>}

      <MobileBottomNav />

      <ComposeModal open={composing} onClose={() => setComposing(false)} />
      {session && <ProfileOnboarding />}
    </div>
  )
}
