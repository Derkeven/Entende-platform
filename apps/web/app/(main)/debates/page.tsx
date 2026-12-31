"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowUpRight, MessagesSquare, Sparkles, Users, Brain, Cpu, GraduationCap, Globe2, Landmark, Palette } from "lucide-react"
import { cn } from "@/lib/utils"

const DEBATES = [
  { id:"ia-humanidade", category:"Tecnologia", question:"A inteligência artificial vai ampliar as capacidades humanas ou tornar-nos demasiado dependentes?", context:"O desafio não é apenas o que a tecnologia consegue fazer, mas como escolhemos utilizá-la.", a:"Ampliar capacidades", b:"Criar dependência", icon:Cpu },
  { id:"educacao", category:"Educação", question:"A escola deve avaliar mais a capacidade de resolver problemas do que a memorização?", context:"Conhecimento, pensamento crítico e capacidade de aplicar o que aprendemos podem complementar-se.", a:"Competências primeiro", b:"Memória também importa", icon:GraduationCap },
  { id:"redes-sociais", category:"Sociedade", question:"As redes sociais aproximam pessoas ou tornam as relações mais superficiais?", context:"A mesma plataforma pode criar comunidades e, ao mesmo tempo, incentivar interações rápidas.", a:"Aproximam", b:"Tornam superficiais", icon:Users },
  { id:"dinheiro", category:"Economia", question:"É mais importante aprender a poupar ou aprender a criar novas fontes de rendimento?", context:"A estabilidade financeira envolve gestão, oportunidades, risco e contexto.", a:"Poupar melhor", b:"Criar rendimento", icon:Landmark },
  { id:"cultura", category:"Cultura", question:"A cultura popular merece o mesmo rigor de análise que a cultura clássica?", context:"Cinema, música, anime, memes e literatura refletem épocas, identidades e escolhas.", a:"Sim, merece", b:"Há diferenças", icon:Palette },
  { id:"ambiente", category:"Ambiente", question:"A responsabilidade ambiental deve começar pelas escolhas individuais ou pelas grandes instituições?", context:"Há decisões pessoais importantes, mas também sistemas de energia, transporte, produção e políticas públicas.", a:"Começar por cada pessoa", b:"Mudar os sistemas", icon:Globe2 },
  { id:"privacidade", category:"Tecnologia", question:"A segurança digital justifica limitar algumas formas de recolha de dados?", context:"Personalização, conveniência, privacidade e segurança nem sempre apontam na mesma direção.", a:"Privacidade primeiro", b:"Equilibrar conveniência", icon:Brain },
  { id:"cidade", category:"Sociedade", question:"O crescimento das cidades melhora oportunidades ou aumenta desigualdades?", context:"Emprego, habitação, transportes, serviços e planeamento influenciam a experiência urbana.", a:"Mais oportunidades", b:"Mais desigualdades", icon:Globe2 },
]

const CATEGORIES = ["Todos", ...Array.from(new Set(DEBATES.map((item) => item.category)))]


const FORMATS = [
 {id:"duelo",name:"Debate A × B",desc:"Dois lados defendem posições opostas, com moderador e juiz opcional.",roles:["Lado A","Lado B","Moderador","Juiz","Público"]},
 {id:"mesa",name:"Mesa-redonda",desc:"Várias pessoas conversam em igualdade, com turnos moderados.",roles:["Participantes","Moderador","Público"]},
 {id:"painel",name:"Painel de especialistas",desc:"Convidados apresentam perspetivas e respondem às perguntas do público.",roles:["Orador 1","Orador 2","Orador 3","Moderador","Público"]},
 {id:"aquario",name:"Aquário (fishbowl)",desc:"Duas pessoas falam enquanto uma terceira observa; os lugares rodam por convite.",roles:["Cadeira 1","Cadeira 2","Observador","Facilitador"]},
 {id:"entrevista",name:"Entrevista",desc:"Uma pessoa conduz as perguntas e outra responde; pode haver convidados.",roles:["Entrevistador","Convidado","Público"]},
 {id:"relay",name:"Conversa em cadeia",desc:"A fala com B, B fala com C; as permissões impedem conversas diretas fora da sequência.",roles:["A","B","C","Facilitador"]},
 {id:"livre",name:"Conversa livre",desc:"Todos podem falar, ouvir, pedir a palavra e reagir.",roles:["Participantes","Anfitrião"]},
]
function DebateStudio(){
 const router=useRouter()
 const [title,setTitle]=useState("Debate aberto à comunidade")
 const [starting,setStarting]=useState(false)
 const [startError,setStartError]=useState("")
 const [format,setFormat]=useState("duelo")
 const [media,setMedia]=useState("text")
 const [judge,setJudge]=useState(true)
 const [timer,setTimer]=useState("90")
 const [capacity,setCapacity]=useState("8")
 const [audience,setAudience]=useState("public")
 const [permissions,setPermissions]=useState<Record<string,string[]>>({A:["B"],B:["A","C"],C:["B"]})
 const [show,setShow]=useState(false)
 const current=FORMATS.find(item=>item.id===format)??FORMATS[0]
 const togglePermission=(from:string,to:string)=>setPermissions(old=>({...old,[from]:(old[from]??[]).includes(to)?(old[from]??[]).filter(v=>v!==to):[...(old[from]??[]),to]}))
 const startConversation=async()=>{setStarting(true);setStartError("");try{const response=await fetch("/api/conversations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title,mode:media,audience,capacity:Number(capacity),format,timerSeconds:Number(timer),judge,permissions})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Não foi possível criar a sala.");const query=new URLSearchParams({host:data.hostToken,invite:data.inviteToken,title:data.settings.title,mode:data.settings.mode,audience:data.settings.audience,capacity:String(data.settings.capacity)});router.push("/conversations/"+data.roomId+"?"+query.toString())}catch(error){setStartError(error instanceof Error?error.message:"Erro ao iniciar a conversa.")}finally{setStarting(false)}}
 return <section className="mt-6 overflow-hidden rounded-[1.7rem] border border-primary/20 bg-card shadow-lg">
  <div className="border-b border-border bg-gradient-to-r from-primary/10 via-card to-card p-5 sm:p-7">
   <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.18em] text-primary"><Sparkles className="h-4 w-4"/> Estúdio de conversas</p>
   <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Desenha a conversa à tua maneira.</h2>
   <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Escolhe a dinâmica, os papéis, quem pode falar com quem e como todos participam. Uma conversa não precisa de seguir sempre o mesmo formato.</p>
  </div>
  <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.1fr_.9fr]">
   <div className="space-y-5">
    <div><h3 className="mb-3 text-sm font-bold">1. Escolhe a dinâmica</h3><div className="grid gap-2 sm:grid-cols-2">
     {FORMATS.map(item=><button key={item.id} type="button" onClick={()=>setFormat(item.id)} aria-pressed={format===item.id} className={"rounded-xl border p-3 text-left transition "+(format===item.id?"border-primary bg-primary/10 shadow-sm":"border-border bg-background hover:border-primary/40")}><span className="block text-sm font-bold">{item.name}</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">{item.desc}</span></button>)}
    </div></div>
    <div><h3 className="mb-3 text-sm font-bold">2. Como será a sessão?</h3>
     <div className="grid grid-cols-3 gap-2">{[{id:"video",name:"Vídeo"},{id:"audio",name:"Só áudio"},{id:"text",name:"Texto"}].map(item=><button type="button" key={item.id} onClick={()=>setMedia(item.id)} className={"rounded-xl border px-2 py-3 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 "+(media===item.id?"border-primary bg-primary/10 text-primary":"border-border bg-background")}>{item.name}</button>)}</div><p className="mt-2 text-[11px] text-muted-foreground">Texto, áudio e vídeo estão disponíveis. Áudio/vídeo usam WebRTC direto entre participantes autorizados; algumas redes podem exigir TURN e não funcionarão sem retransmissão.</p>
     <div className="mt-3 grid gap-3 sm:grid-cols-2">
      <label className="text-xs font-semibold text-muted-foreground">Tempo por intervenção<select value={timer} onChange={e=>setTimer(e.target.value)} className="mt-1.5 w-full rounded-xl border border-border bg-background p-2.5 text-sm text-foreground"><option value="30">30 segundos</option><option value="60">1 minuto</option><option value="90">1 min 30 s</option><option value="180">3 minutos</option><option value="0">Sem limite</option></select></label>
      <label className="text-xs font-semibold text-muted-foreground">Participantes<select value={capacity} onChange={e=>setCapacity(e.target.value)} className="mt-1.5 w-full rounded-xl border border-border bg-background p-2.5 text-sm text-foreground"><option value="3">Até 3</option><option value="6">Até 6</option><option value="8">Até 8</option></select></label>
     </div>
     <label className="mt-3 flex items-center gap-3 rounded-xl border border-border p-3 text-sm"><input type="checkbox" checked={judge} onChange={e=>setJudge(e.target.checked)} className="h-4 w-4 accent-primary"/> Incluir juiz ou painel de avaliação</label>
     <label className="mt-3 block text-xs font-semibold text-muted-foreground">Quem pode assistir?<select value={audience} onChange={e=>setAudience(e.target.value)} className="mt-1.5 w-full rounded-xl border border-border bg-background p-2.5 text-sm text-foreground"><option value="public">Público — qualquer pessoa</option><option value="invite">Só convidados</option></select></label>
    </div>
   </div>
   <div className="rounded-2xl border border-border bg-muted/30 p-4 sm:p-5">
    <h3 className="text-sm font-bold">3. Regras de participação</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">Configura relações de fala. Exemplo: A pode falar com B; B pode falar com A e C; A e C não têm conversa direta.</p>
    {format==="relay"?<div className="mt-4 space-y-2">{["A","B","C"].map((person,index)=><div key={person} className="flex items-center gap-2 rounded-xl border border-border bg-card p-3"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-xs font-black">{person}</span><span className="text-xs font-semibold">{person} pode comunicar com</span><span className="ml-auto text-xs font-bold text-primary">{index===0?"B":index===1?"A e C":"B"}</span></div>)}</div>:<div className="mt-4 space-y-2">{current.roles.map(role=><div key={role} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-3"><span className="text-xs font-semibold">{role}</span><span className="text-[10px] text-muted-foreground">{format==="duelo"&&role==="Juiz"?"Avalia argumentos":format==="aquario"&&role==="Observador"?"Ouve até ser convidado":"Permissões definidas pelo anfitrião"}</span></div>)}</div>}
    <button type="button" onClick={()=>setShow(v=>!v)} className="mt-4 w-full rounded-xl border border-primary/30 bg-primary/5 px-3 py-2.5 text-xs font-bold text-primary">{show?"Ocultar matriz de comunicação":"Personalizar quem fala com quem"}</button>
    {show&&<div className="mt-3 overflow-x-auto"><table className="w-full min-w-[270px] text-center text-xs"><thead><tr><th className="p-2 text-left">Pessoa</th>{["A","B","C"].map(v=><th key={v} className="p-2">{v}</th>)}</tr></thead><tbody>{["A","B","C"].map(from=><tr key={from} className="border-t border-border"><th className="p-2 text-left">{from}</th>{["A","B","C"].map(to=><td key={to} className="p-2"><input aria-label={from+" pode falar com "+to} type="checkbox" disabled={from===to} checked={from!==to&&(permissions[from]??[]).includes(to)} onChange={()=>togglePermission(from,to)} className="h-4 w-4 accent-primary"/></td>)}</tr>)}</tbody></table><p className="mt-2 text-[10px] text-muted-foreground">A matriz de comunicação e os formatos avançados ainda não alteram automaticamente as permissões de fala. O anfitrião gere os participantes e concede ou retira a palavra.</p></div>}
    <div className="mt-5 rounded-xl bg-card p-3"><label className="block text-xs font-semibold text-muted-foreground">Título da conversa<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={120} className="mt-1.5 w-full rounded-xl border border-border bg-background p-2.5 text-sm text-foreground"/></label><p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Resumo da tua sessão</p><p className="mt-2 text-sm font-bold">{current.name}</p><p className="mt-1 text-xs text-muted-foreground">{media==="video"?"Videochamada":media==="audio"?"Sala de voz":"Conversa por texto"} · {timer==="0"?"Sem limite":timer+" s por intervenção"} · até {capacity} pessoas</p><p className="mt-1 text-xs text-muted-foreground">{judge?"Com juiz/avaliação":"Sem juiz"} · {audience==="public"?"Pública":audience==="invite"?"Só convidados":"Seguidores e convidados"}</p><button type="button" disabled={starting||!title.trim()} onClick={startConversation} className="mt-4 w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground disabled:opacity-50">{starting?"A criar sala…":"Iniciar conversa e gerar convite"}</button>{startError&&<p role="alert" className="mt-2 text-xs text-destructive">{startError}</p>}</div>
   </div>
  </div>
  <div className="border-t border-border bg-muted/20 px-5 py-4 sm:px-7"><p className="text-xs leading-5 text-muted-foreground">As salas usam ligação em tempo real para mensagens, presença, pedidos de palavra, moderação e WebRTC direto para áudio/vídeo. O anfitrião tem de permanecer ligado para manter a sala ativa.</p></div>
 </section>
}

export default function DebatesPage() {
  const [category, setCategory] = useState("Todos")
  const visible = useMemo(() => DEBATES.filter((item) => category === "Todos" || item.category === category), [category])

  return (
    <main className="min-h-screen px-4 pb-16 pt-7 md:px-8">
      <div className="mx-auto max-w-5xl">
        <section className="relative overflow-hidden rounded-[2rem] border border-border bg-card px-5 py-8 shadow-sm sm:px-8 sm:py-10">
          <div aria-hidden="true" className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-primary"><MessagesSquare className="h-3.5 w-3.5" /> Ideias em confronto</p>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.02] tracking-[-.06em] sm:text-5xl">Debater não é vencer. É <span className="text-primary">compreender melhor.</span></h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">Encontra perguntas que merecem mais do que uma resposta rápida. Explora perspetivas, procura argumentos e leva a conversa para a comunidade.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/posts" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition hover:-translate-y-0.5">Partilhar uma perspetiva <ArrowUpRight className="h-4 w-4" /></Link>
              <Link href="/trending" className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-semibold transition hover:border-primary/40">Ver conversas em destaque</Link>
            </div>
          </div>
        </section>

        <section className="fala-debate-map mt-6 overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7" aria-label="Diagrama de uma sessão de debate">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">O percurso de um debate</p><h2 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">Uma ideia. Várias perspetivas.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Uma boa sessão organiza a participação, dá espaço aos argumentos e termina com reflexão.</p></div><span className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-primary">Mapa da conversa</span></div>
          <div className="fala-debate-flow mt-6"><div><b>01</b><strong>Propor</strong><small>Apresentar a questão.</small></div><i>→</i><div><b>02</b><strong>Escutar</strong><small>Ouvir os diferentes lados.</small></div><i>→</i><div><b>03</b><strong>Debater</strong><small>Trocar razões e evidências.</small></div><i>→</i><div><b>04</b><strong>Reflectir</strong><small>Rever o que aprendemos.</small></div></div>
        </section>
        <DebateStudio />

        <section className="mt-9">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">Perguntas abertas</p><h2 className="mt-1 text-2xl font-semibold tracking-tight">Escolhe um tema para explorar</h2><p className="mt-1 text-sm text-muted-foreground">Estas perguntas são pontos de partida; os argumentos e respostas pertencem à comunidade.</p></div>
            <span className="inline-flex items-center gap-2 text-xs text-muted-foreground"><Sparkles className="h-4 w-4 text-primary" /> {DEBATES.length} temas sugeridos</span>
          </div>
          <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
            {CATEGORIES.map((item) => <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item} className={cn("shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition", category === item ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground")}>{item}</button>)}
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {visible.map((item, index) => {
              const Icon = item.icon
              const search = `/search?q=${encodeURIComponent(item.question)}`
              return (
                <article key={item.id} className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm transition hover:-translate-y-1 hover:border-primary/35 hover:shadow-lg">
                  <div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.16em] text-primary"><Icon className="h-4 w-4" /> {item.category}</span><span className="text-[10px] tabular-nums text-muted-foreground">TEMA {String(index+1).padStart(2,"0")}</span></div>
                  <h3 className="mt-4 text-lg font-semibold leading-snug tracking-tight">{item.question}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.context}</p>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <div className="rounded-xl border border-primary/20 bg-primary/[.06] p-3"><span className="text-[9px] font-bold uppercase tracking-wider text-primary">Perspetiva A</span><p className="mt-1 text-sm font-semibold">{item.a}</p></div>
                    <div className="rounded-xl border border-border bg-muted/40 p-3"><span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Perspetiva B</span><p className="mt-1 text-sm font-semibold">{item.b}</p></div>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-border/70 pt-4">
                    <Link href={search} className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">Procurar argumentos <ArrowUpRight className="h-3.5 w-3.5" /></Link>
                    <Link href="/posts" className="text-xs font-semibold text-muted-foreground transition hover:text-foreground">Levar à comunidade</Link>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
        <section className="mt-8 rounded-2xl border border-border bg-muted/30 p-5 sm:p-6">
          <div className="flex gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Users className="h-5 w-5" /></div><div><h2 className="font-semibold">A comunidade faz o debate</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">O estúdio permite criar salas com chat e media WebRTC. Os formatos avançados e a aplicação automática de matrizes de comunicação continuam em desenvolvimento.</p></div></div>
        </section>
      </div>
    </main>
  )
}
