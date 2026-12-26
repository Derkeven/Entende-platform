"use client"

import Image from "next/image"
import Link from "next/link"

export function DorvanBrand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/login" aria-label="Dorvan — início" className="inline-flex items-center gap-3">
      <Image src="/brand/dorvan-symbol.svg" alt="" width={compact ? 38 : 46} height={compact ? 38 : 46} priority />
      <span className="flex flex-col leading-none">
        <span className="text-[25px] font-semibold tracking-[-0.07em] text-[#29252c] dark:text-[#fff8f2]">dorvan</span>
        {!compact && <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[.22em] text-[#a17c72]">ideias em movimento</span>}
      </span>
    </Link>
  )
}
