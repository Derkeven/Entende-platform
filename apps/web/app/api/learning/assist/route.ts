import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { rateLimit } from "@/lib/rate-limit"

export const runtime = "nodejs"

const SYSTEM_PROMPT = `És o assistente de aprendizagem do Fala! e do Me Faça Entender. Responde em português claro, natural e acessível em Angola e Portugal. A pessoa pode fazer perguntas normais, pedir explicações, estudar um texto ou explorar qualquer área do conhecimento.
Quando a pessoa fornece um texto, distingue claramente o que está no texto daquilo que acrescentas como contexto. Não inventes fontes, citações, números ou acontecimentos. Se não tiveres certeza, assume a incerteza e sugere como confirmar. Adapta a profundidade à pergunta. Usa exemplos concretos, analogias, passos, tabelas simples e esquemas textuais quando ajudarem. Não forces respostas longas: conversa naturalmente e faz uma pergunta de seguimento apenas quando ela for realmente necessária. Em temas médicos, jurídicos ou financeiros, dá informação educativa e assinala os limites sem substituir profissionais.`

const instructions: Record<string, string> = {
  ask: "Responde diretamente à pergunta. Se for útil, explica primeiro a ideia central, depois dá um exemplo concreto e termina com uma pequena pergunta ou exercício que ajude a pessoa a continuar.",
  summarize: "Faz um resumo fiel do texto. Destaca a ideia central, os pontos essenciais e uma conclusão curta.",
  explain: "Explica o texto por partes, com palavras simples. Define termos difíceis, mostra a relação entre as ideias e dá um exemplo prático quando fizer sentido.",
  memorize: "Cria um plano de memorização adaptado ao conteúdo. Inclui: conceitos-chave, associações ou mnemónicas, perguntas de recuperação ativa e um calendário de revisão espaçada. Se fizer sentido, sugere palácio da memória ou flashcards.",
  questions: "Cria 5 a 8 perguntas de estudo de dificuldade progressiva. Coloca as respostas numa secção separada no final e explica brevemente os erros comuns."
}

const styles: Record<string, string> = {
  short: "Sê muito conciso: o essencial em poucas linhas.",
  simple: "Usa linguagem simples, clara e acessível, sem perder informação importante.",
  detailed: "Explica com mais contexto e subtítulos, sem repetir ideias."
}

function completionEndpoint(baseUrl: string) {
  const base = baseUrl.trim().replace(/\/+$/, "")
  if (base.endsWith("/v1/chat/completions")) return base
  if (base.endsWith("/v1")) return `${base}/chat/completions`
  return `${base}/v1/chat/completions`
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Inicia sessão para usar o assistente de aprendizagem." }, { status: 401 })
  }

  try {
    await rateLimit({ key: `${session.user.id}:learning-assistant`, limit: 10, windowSecs: 60 })
  } catch {
    return NextResponse.json({ error: "Estás a enviar pedidos muito depressa. Aguarda um minuto e tenta novamente." }, { status: 429 })
  }

  const body = await request.json().catch(() => null)
  const text = typeof body?.prompt === "string"
    ? body.prompt.trim()
    : typeof body?.text === "string" ? body.text.trim() : ""
  const mode = ["ask", "summarize", "explain", "memorize", "questions"].includes(body?.mode) ? body.mode : "ask"
  const style = ["short", "simple", "detailed"].includes(body?.style) ? body.style : "simple"

  if (text.length < 5) {
    return NextResponse.json({ error: "Escreve uma pergunta ou indica o que gostarias de compreender." }, { status: 400 })
  }
  if (text.length > 16000) {
    return NextResponse.json({ error: "O conteúdo é demasiado longo. Divide-o em partes com até 16 mil caracteres." }, { status: 413 })
  }
  if (mode !== "ask" && text.length < 20) {
    return NextResponse.json({ error: "Acrescenta um pouco mais de conteúdo para podermos trabalhar este material." }, { status: 400 })
  }

  const baseUrl = process.env.NEON_AI_GATEWAY_BASE_URL?.trim()
  const token = process.env.NEON_AI_GATEWAY_TOKEN?.trim() || process.env.OPENAI_API_KEY?.trim()
  if (!baseUrl || !token) {
    console.error("Learning assistant unavailable: AI gateway URL or credential is not configured.")
    return NextResponse.json({
      error: "O assistente está temporariamente indisponível porque falta configurar a ligação de IA no servidor. A equipa precisa de adicionar uma credencial válida em NEON_AI_GATEWAY_TOKEN (ou OPENAI_API_KEY) na Vercel."
    }, { status: 503 })
  }

  try {
    const response = await fetch(completionEndpoint(baseUrl), {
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
          { role: "user", content: `${instructions[mode]}\n\nEstilo: ${styles[style]}\n\nPEDIDO DA PESSOA:\n${text}` }
        ]
      }),
      signal: AbortSignal.timeout(45000)
    })

    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      console.error("Learning assistant gateway error", response.status, data?.error?.code ?? "Unknown gateway error")
      if (response.status === 401 || response.status === 403) {
        return NextResponse.json({ error: "A ligação ao serviço de IA foi recusada. A credencial configurada na Vercel precisa de ser verificada." }, { status: 502 })
      }
      if (response.status === 429) {
        return NextResponse.json({ error: "O serviço de IA atingiu temporariamente o limite de utilização. Aguarda um pouco e tenta novamente." }, { status: 503 })
      }
      if (response.status === 404) {
        return NextResponse.json({ error: "O modelo ou endereço do serviço de IA não foi encontrado. A configuração do gateway precisa de ser verificada." }, { status: 502 })
      }
      return NextResponse.json({ error: "O serviço de IA não conseguiu concluir o pedido. Tenta novamente dentro de instantes." }, { status: 502 })
    }

    const content = data?.choices?.[0]?.message?.content
    const result = typeof content === "string"
      ? content
      : Array.isArray(content)
        ? content.map((part: { text?: string }) => part?.text ?? "").join("\n")
        : ""
    if (!result.trim()) {
      return NextResponse.json({ error: "O serviço de IA respondeu sem conteúdo. Tenta reformular a pergunta." }, { status: 502 })
    }
    return NextResponse.json({ result: result.trim() })
  } catch (error) {
    console.error("Learning assistant request failed", error instanceof Error ? error.name : "Unknown error")
    return NextResponse.json({ error: "Não foi possível contactar o serviço de IA. Verifica a ligação e tenta novamente." }, { status: 502 })
  }
}
