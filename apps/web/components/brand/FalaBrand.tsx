"use client"

import Image from "next/image"
import Link from "next/link"

export function FalaBrand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/posts" aria-label="Fala! — comunidade" className="group inline-flex min-w-0 shrink-0 items-center gap-3">
      <Image src="/brand/fala-symbol.svg" alt="" width={compact ? 40 : 48} height={compact ? 40 : 48} priority className="block h-10 w-10 shrink-0 object-contain sm:h-12 sm:w-12" />
      <span className="flex flex-col leading-none">
        <span className="text-[27px] font-black tracking-[-0.075em] text-[#171717] dark:text-white">Fala<span className="text-[#df2638]">!</span></span>
        {!compact && <span className="mt-1.5 text-[9px] font-bold uppercase tracking-[.2em] text-[#777] dark:text-[#aaa]">ideias em movimento</span>}
      </span>
    </Link>
  )
}
