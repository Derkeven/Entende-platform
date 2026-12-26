"use client"

import { useEffect, useRef } from "react"
import { trpc } from "@/lib/trpc/client"
import { NotificationItem } from "./NotificationItem"
import { Button } from "@/components/ui/button"
import { Loader2, Bell } from "lucide-react"
import { NotificationSkeleton } from "@/components/ui/skeleton"

export function NotificationList() {
  const utils = trpc.useUtils()

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    trpc.notification.getAll.useInfiniteQuery(
      { limit: 20 },
      { getNextPageParam: (last) => last.nextCursor, refetchInterval: 15_000 }
    )

  const markRead = trpc.notification.markRead.useMutation({
    onSuccess: () => {
      utils.notification.getAll.invalidate()
      utils.notification.getCount.invalidate()
    },
  })

  const markAllRead = () => markRead.mutate({})

  const handleMarkRead = (id: string) => {
    markRead.mutate({ id })
  }

  const allNotifications = data?.pages.flatMap((p) => p.notifications) ?? []
  const newestNotification = allNotifications[0]
  const previousNewestId = useRef<string | null>(null)

  useEffect(() => {
    if (!newestNotification) return
    if (previousNewestId.current && previousNewestId.current !== newestNotification.id && !newestNotification.isRead) {
      try {
        if ("vibrate" in navigator) navigator.vibrate([120, 60, 120])
        if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
          new Notification("Nova notificação no Fala!", { body: "Alguém interagiu contigo." })
        }
      } catch { /* O dispositivo pode bloquear estes avisos. */ }
    }
    previousNewestId.current = newestNotification.id
  }, [newestNotification?.id, newestNotification?.isRead])

  const hasUnread = allNotifications.some((n) => !n.isRead)

  if (isLoading) {
    return (
      <div className="rounded-xl border bg-card divide-y">
        <NotificationSkeleton />
        <NotificationSkeleton />
        <NotificationSkeleton />
        <NotificationSkeleton />
        <NotificationSkeleton />
      </div>
    )
  }

  if (allNotifications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Bell className="h-7 w-7 text-primary" />
        </div>
        <p className="font-medium">Ainda não tens notificações</p>
        <p className="text-sm text-muted-foreground mt-1">Quando alguém te seguir ou interagir contigo, vais encontrar a notificação aqui.</p>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      {hasUnread && (
        <div className="flex justify-end px-3 pb-2">
          <Button variant="ghost" size="sm" className="text-xs" onClick={markAllRead}>
            Marcar todas como lidas
          </Button>
        </div>
      )}

      {allNotifications.map((notification) => (
        <NotificationItem
          key={notification.id}
          notification={notification}
          onRead={handleMarkRead}
        />
      ))}

      {hasNextPage && (
        <div className="flex justify-center pt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
          >
            {isFetchingNextPage ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Carregar mais
          </Button>
        </div>
      )}
    </div>
  )
}
