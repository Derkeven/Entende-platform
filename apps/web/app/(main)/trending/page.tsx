import { TrendingFeedList } from "@/components/feed/TrendingFeedList"
import { TrendingUp } from "lucide-react"

export const metadata = {
  title: "Em destaque",
  description: "Descobre os temas em destaque nas últimas 24 horas",
}

export default function TrendingPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-5 w-5 text-primary" />
        <h1 className="text-xl font-bold">Em destaque</h1>
        <span className="ml-1 text-sm text-muted-foreground">últimas 24 horas</span>
      </div>
      <TrendingFeedList />
    </div>
  )
}
