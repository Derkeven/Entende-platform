import type { Metadata } from "next"
import { DorvanBrand } from "@/components/brand/DorvanBrand"

export const metadata: Metadata = {
  title: "A tua comunidade | Dorvan",
  description: "Um espaço para partilhar ideias, descobrir perspetivas e conversar."
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="dorvan-auth-shell min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className="flex items-center justify-between">
          <DorvanBrand />
          <span className="hidden rounded-full border border-[#eaded6] bg-white/65 px-4 py-2 text-[11px] font-medium text-[#8a7772] sm:inline-flex">Um espaço para partilhar e descobrir</span>
        </header>
        <div className="grid flex-1 items-center gap-8 lg:grid-cols-[1fr_440px] lg:gap-16">
          <section className="hidden max-w-xl py-12 lg:block">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[.24em] text-[#c06e67]">Mais do que publicar</p>
            <h1 className="max-w-lg text-6xl font-semibold leading-[1.02] tracking-[-.065em] text-[#302a30]">As ideias crescem quando <span className="text-[#d66e68]">circulam.</span></h1>
            <p className="mt-6 max-w-md text-base leading-8 text-[#766b6d]">Encontra pessoas, partilha o que pensas e descobre conversas que abrem novas perspetivas.</p>
            <div className="mt-12 flex gap-3">
              <span className="h-2 w-12 rounded-full bg-[#d66e68]"/>
              <span className="h-2 w-5 rounded-full bg-[#e8c9ad]"/>
              <span className="h-2 w-5 rounded-full bg-[#d8d0c8]"/>
            </div>
          </section>
          <div className="w-full">{children}</div>
        </div>
        <footer className="pt-3 text-center text-[11px] text-[#9b8d88]">Dorvan · Uma comunidade de ideias, respeito e descoberta.</footer>
      </div>
    </main>
  )
}
