import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { rateLimit } from "@/lib/rate-limit"

export const runtime = "nodejs"

const MAX_FILE_BYTES = 4 * 1024 * 1024
const MAX_USER_BYTES = 50 * 1024 * 1024

function validFileSignature(type: string, bytes: Buffer) {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  if (type === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  if (type === "image/gif") return bytes.subarray(0, 3).toString() === "GIF"
  if (type === "image/webp") return bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP"
  if (type === "video/mp4" || type === "video/quicktime") return bytes.subarray(4, 8).toString() === "ftyp"
  if (type === "video/webm") return bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
  return false
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Inicia sessão para carregar ficheiros." }, { status: 401 })

  try {
    await rateLimit({ key: `${session.user.id}:media-upload`, limit: 20, windowSecs: 60 })
  } catch {
    return NextResponse.json({ error: "Estás a enviar ficheiros demasiado depressa. Aguarda um momento." }, { status: 429 })
  }

  const form = await request.formData().catch(() => null)
  const file = form?.get("file")
  if (!(file instanceof File)) return NextResponse.json({ error: "Escolhe uma imagem ou vídeo válido." }, { status: 400 })
  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: "Cada ficheiro pode ter no máximo 4 MB nesta versão." }, { status: 413 })
  }

  const bytes = Buffer.from(await file.arrayBuffer())
  if (!validFileSignature(file.type, bytes)) {
    return NextResponse.json({ error: "Formato não suportado ou ficheiro inválido." }, { status: 415 })
  }

  const visibilityValue = String(form?.get("visibility") || "PUBLIC")
  const visibility = ["PUBLIC", "FOLLOWERS", "PRIVATE"].includes(visibilityValue) ? visibilityValue : "PUBLIC"
  const usage = await db.mediaAsset.aggregate({ where: { userId: session.user.id }, _sum: { size: true } })
  if ((usage._sum.size || 0) + file.size > MAX_USER_BYTES) {
    return NextResponse.json({ error: "A tua área de ficheiros atingiu o limite de 50 MB. Remove conteúdos antigos antes de carregar mais." }, { status: 413 })
  }

  const fileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 150) || "media"
  const asset = await db.mediaAsset.create({
    data: {
      userId: session.user.id,
      mimeType: file.type,
      fileName,
      size: file.size,
      visibility,
      data: bytes,
    },
    select: { id: true, mimeType: true, size: true },
  })

  return NextResponse.json({ id: asset.id, url: `/api/media/${asset.id}`, mimeType: asset.mimeType, size: asset.size }, {
    headers: { "Cache-Control": "no-store" },
  })
}
