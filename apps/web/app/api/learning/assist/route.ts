import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { rateLimit } from "@/lib/rate-limit"

export const runtime = "nodejs"

const SYSTEM_PROMPT = `És um tutor paciente e rigoroso do Fala! / Me Faça Entender. Ajuda a pessoa a compreender e estudar, em português claro usado em Angola e Portugal. Trabalha apenas com o texto fornecido: não inventes factos, números, citações ou conclusões. Se o texto não trouxer informação suficiente, diz isso claramente. Usa títulos curtos, exemplos simples quando forem úteis e mantém o sentido original.`

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Inicia sessão para usar o assistente de estudo." }, { status: 401 })
  }

  try {
    await rateLimit({ key: `${session.user.id}:learning-assistant`, limit: 8, windowSecs: 60 })
  } catch {
    return NextResponse.json({ error: "Estás a enviar pedidos muito depressa. Aguarda um minuto." }, { status: 429 })
  }

  const body = await request.json().catch(() => null)
  const text = typeof body?.text === "string" ? body.text.trim() : ""
  const mode = ["summarize", "explain", "memorize", "questions"].includes(body?.mode) ? body.mode : "summarize"
  const style = ["short", "simple", "detailed"].includes(body?.style) ? body.style : "simple"

  if (text.length < 80) {
    return NextResponse.json({ error: "Cola um texto com pelo menos 80 caracteres para obter uma explicação útil." }, { status: 400 })
  }
  if (text.length > 16000) {
    return NextResponse.json({ error: "O texto é demasiado longo. Divide-o em partes com até 16 mil caracteres." }, { status: 413 })
  }

  const baseUrl = process.env.NEON_AI_GATEWAY_BASE_URL?.trim()
  const token = process.env.NEON_AI_GATEWAY_TOKEN || process.env.OPENAI_API_KEY
  if (!baseUrl || !token) {
    return NextResponse.json({
      error: "O assistente está preparado, mas falta ligar uma credencial de IA no servidor. O administrador deve configurar NEON_AI_GATEWAY_TOKEN ou OPENAI_API_KEY na Vercel."
    }, { status: 503 })
  }

  const instructions: Record<string, string> = {
    summarize: "Faz um resumo fiel do texto. Destaca a ideia central, os pontos essenciais e uma conclusão curta.",
    explain: "Explica o texto por partes, com palavras simples. Define termos difíceis, mostra a relação entre as ideias e dá um exemplo prático quando fizer sentido.",
    memorize: "Cria um plano de memorização: resumo em tópicos, palavras-chave, associação ou mnemónica, e uma revisão rápida no fim.",
    questions: "Cria 5 a 8 perguntas de estudo sobre o texto e coloca as respostas numa secção separada no final."
  }
  const styles: Record<string, string> = {
    short: "Sê muito conciso: o essencial em poucas linhas.",
    simple: "Usa linguagem simples, clara e acessível, sem perder informação importante.",
    detailed: "Explica com mais contexto e subtítulos, sem repetir ideias."
  }

  const normalizedBase = baseUrl.replace(/\/$/, "");
  const endpoint = normalizedBase.endsWith("/v1/chat/completions")
    ? normalizedBase
    : `${normalizedBase}/v1/chat/completions`

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        model: process.env.NEON_AI_GATEWAY_MODEL || "gpt-5-4-mini",
        temperature: 0.35,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `${instructions[mode]}\n\nEstilo: ${styles[style]}\n\nTEXTO A TRABALHAR:\n${text}` }
        ]
      }),
      signal: AbortSignal.timeout(45000)
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      console.error("Learning assistant gateway error", response.status, data?.error?.message ?? "Unknown error")
      return NextResponse.json({ error: "Não foi possível gerar a resposta agora. Tenta novamente dentro de instantes." }, { status: 502 })
    }
    const result = data?.choices?.[0]?.message?.content
    if (typeof result !== "string" || !result.trim()) {
      return NextResponse.json({ error: "O assistente não devolveu uma resposta válida. Tenta novamente." }, { status: 502 })
    }
    return NextResponse.json({ result: result.trim() })
  } catch (error) {
    console.error("Learning assistant request failed", error)
    return NextResponse.json({ error: "Não foi possível contactar o assistente. Verifica a ligação e tenta novamente." }, { status: 502 })
  }
}
