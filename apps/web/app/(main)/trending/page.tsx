import { Em destaqueFeedList } from "@/components/feed/Em destaqueFeedList"
import { Em destaqueUp } from "lucide-react"

export const metadata = {
  title: "Em destaque",
  description: "Descobre os temas em destaque nas últimas 24 horas",
}

export default function Em destaquePage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Em destaqueUp className="h-5 w-5 text-primary" />
        <h1 className="text-xl font-bold">Em destaque</h1>
        <span className="text-sm text-muted-foreground ml-1">últimas 24 horas</span>
      </div>
      <Em destaqueFeedList />
    </div>
  )
}
