import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"

export const runtime = "nodejs"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const asset = await db.mediaAsset.findUnique({ where: { id } })
  if (!asset) return new Response("Ficheiro não encontrado", { status: 404 })

  if (asset.visibility !== "PUBLIC") {
    const session = await auth()
    const viewerId = session?.user?.id
    if (!viewerId) return new Response("É necessário iniciar sessão", { status: 401 })
    if (viewerId !== asset.userId) {
      if (asset.visibility === "PRIVATE") return new Response("Acesso não autorizado", { status: 403 })
      const follows = await db.follow.findFirst({ where: { followerId: viewerId, followingId: asset.userId }, select: { id: true } })
      if (!follows) return new Response("Este ficheiro está disponível apenas para seguidores", { status: 403 })
    }
  }

  const data = Buffer.from(asset.data)
  const range = request.headers.get("range")
  const cacheControl = asset.visibility === "PUBLIC" ? "public, max-age=3600, stale-while-revalidate=86400" : "private, no-store"
  const baseHeaders = {
    "Content-Type": asset.mimeType,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": cacheControl,
    "Content-Disposition": "inline",
  }

  if (range) {
    const match = range.match(/^bytes=(\d*)-(\d*)$/)
    if (!match) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${data.length}` } })
    const start = match[1] ? Number(match[1]) : 0
    const end = match[2] ? Math.min(Number(match[2]), data.length - 1) : data.length - 1
    if (start > end || start >= data.length) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${data.length}` } })
    const chunk = data.subarray(start, end + 1)
    return new Response(chunk, {
      status: 206,
      headers: {
        ...baseHeaders,
        "Content-Length": String(chunk.length),
        "Content-Range": `bytes ${start}-${end}/${data.length}`,
      },
    })
  }

  return new Response(data, { headers: { ...baseHeaders, "Content-Length": String(data.length) } })
}
