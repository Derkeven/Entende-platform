# Fala!

**Ideias em movimento. Conversas com propósito.**

**Fala!** é uma plataforma social para partilhar ideias, participar em conversas, conhecer outras perspetivas e transformar curiosidade em debate. É o espaço comunitário do universo **Me Faça Entender**, mas tem identidade, navegação e experiência próprias.

Enquanto o Me Faça Entender explica e organiza conhecimento, o Fala! dá às pessoas espaço para questionar, responder, discordar com respeito e construir conversas que merecem continuar.

## O que encontras no Fala!

- **Feed de ideias:** publicações e conversas recomendadas, com uma área para acompanhar as pessoas que escolheste.
- **Publicações:** partilha texto, imagens, ligações e ideias com a comunidade.
- **Comentários e respostas:** conversas encadeadas para desenvolver argumentos e continuar o diálogo.
- **Reações e partilhas:** formas próprias de reagir, guardar e divulgar publicações.
- **Perfis e relações:** acompanha pessoas, descobre novos participantes e gere a tua presença.
- **Explorar e tendências:** pesquisa temas, pessoas e conversas em destaque.
- **Debates:** perguntas organizadas por temas para comparar perspetivas e iniciar discussões.
- **Experiência de visitante:** durante o período inicial de acesso público, visitantes podem consultar conteúdos públicos; participar exige uma conta.

## Debates: visão do produto

O Fala! está a evoluir para ser também um espaço de debates estruturados. A visão inclui sessões públicas ou privadas, posições e participantes, pedidos para falar, turnos cronometrados, moderação, perguntas da audiência, transcrições e sínteses dos argumentos.

Os formatos de debate em direto por áudio/vídeo e as ferramentas avançadas de moderação são objetivos de desenvolvimento; não devem ser confundidos com funcionalidades já disponíveis em produção.

## Relação com Me Faça Entender

- **Me Faça Entender:** aprendizagem, explicações, artigos, curiosidades e descoberta.
- **Fala!:** comunidade, publicações, comentários, reações, partilha e debates.
- Os dois projectos podem encaminhar pessoas e conteúdos entre si, mantendo experiências e identidades próprias.

Site principal: https://me-faca-entender.vercel.app

## Tecnologia

O projecto é construído com:

- Next.js 15 e React
- TypeScript
- tRPC e Zod para APIs e validação
- Prisma e PostgreSQL para dados
- NextAuth para autenticação
- Redis e BullMQ para filas e tarefas em segundo plano
- Socket.IO para funcionalidades em tempo real
- Tailwind CSS e componentes de interface acessíveis

A aplicação web está preparada para publicação na Vercel. Alguns serviços externos — por exemplo, armazenamento de imagens, mapas, email e integrações de autenticação — dependem das respectivas credenciais e configuração.

## Desenvolvimento local

Requisitos: Node.js 22+, pnpm 9 e Docker Desktop.

```bash
git clone https://github.com/Derkeven/Entende-platform.git
cd Entende-platform
pnpm install
cp .env.example apps/web/.env.local
```

Configura as variáveis necessárias no ficheiro de ambiente e inicia os serviços de base de dados/cache definidos pelo projecto. Depois:

```bash
pnpm db:push
pnpm db:seed
pnpm dev
```

A aplicação web fica disponível em http://localhost:3000.

## Comandos úteis

```bash
pnpm dev
pnpm build
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm db:studio
```

## Estrutura principal

```
apps/web/             Aplicação Next.js
  app/                Páginas e rotas
  components/         Componentes de interface
  lib/                Autenticação, dados e utilitários
  server/             Routers, serviços, eventos e tarefas
  prisma/             Modelo de dados e seed
apps/socket-server/   Serviço de comunicação em tempo real
deployment/           Configuração de execução com Docker
docs/                 Documentação do produto e arquitectura
e2e/                  Testes de ponta a ponta
```

## Princípios

1. Conversas com respeito, mesmo quando há desacordo.
2. Descoberta aberta, sem prender as pessoas a bolhas.
3. Privacidade, segurança e moderação responsável.
4. Transparência sobre o que já funciona e o que ainda está em desenvolvimento.
5. Uma experiência rápida, acessível e pensada também para telemóveis.

## Estado do projecto

O Fala! encontra-se em desenvolvimento activo. A interface, a experiência de participação e o sistema de debates continuam a ser refinados. A identidade visual final será aplicada numa etapa própria, a partir do design aprovado.
