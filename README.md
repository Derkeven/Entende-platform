# Fala! — ideias em movimento

**Uma plataforma social para conversar, publicar ideias e debater com propósito.**

Fala! é o espaço de comunidade do universo **Me Faça Entender**. Aqui, as pessoas podem partilhar pensamentos, descobrir outras perspetivas, participar em debates e construir conversas que continuam para além de uma publicação.

O Fala! é um produto independente: tem identidade, navegação e experiência próprias. O Me Faça Entender mantém-se como a plataforma de conhecimento, explicações e descoberta; o Fala! é o lugar onde as ideias se transformam em conversas.

## O que é o Fala!

Uma rede social centrada em ideias — não apenas num feed de publicações. A experiência combina:

- **Feed e publicações:** partilhar textos, imagens, ligações, perguntas e sondagens.
- **Conversas:** comentários, respostas encadeadas, reações, partilhas e conteúdos guardados.
- **Debates:** explorar temas, apresentar posições diferentes e conversar com regras claras.
- **Comunidade:** seguir pessoas, descobrir perfis, temas em destaque e tendências.
- **Mensagens e notificações:** acompanhar respostas e conversas relevantes.
- **Biblioteca pessoal:** organizar livros, filmes e séries, lugares e objetivos no perfil.
- **Pesquisa e descoberta:** encontrar pessoas, publicações, hashtags e assuntos.

## Acesso e participação

A experiência pública pode permitir leitura e descoberta sem conta durante o período inicial de lançamento. As ações de participação — publicar, comentar, reagir, guardar e enviar mensagens — exigem uma conta e sessão autenticada. O modo de visitante não deve permitir contornar essas restrições.

## Relação com Me Faça Entender

- **Me Faça Entender:** explica temas, publica conteúdos educativos e ajuda a compreender o mundo.
- **Fala!:** recebe as conversas, opiniões, publicações e debates que nascem dessas ideias.

Os dois produtos podem encaminhar utilizadores um para o outro, mas não devem parecer a mesma aplicação nem partilhar automaticamente a mesma identidade visual.

## Tecnologia

- Next.js 15 e React
- TypeScript
- tRPC
- Prisma e PostgreSQL
- pgvector para pesquisa semântica
- Redis e BullMQ para filas e tarefas em segundo plano
- Socket.IO para funcionalidades em tempo real
- NextAuth para autenticação

## Estrutura do repositório

```text
apps/web/             Aplicação web Next.js
apps/socket-server/   Serviço de comunicação em tempo real
deployment/           Configuração de execução com Docker
e2e/                  Testes de ponta a ponta
```

## Desenvolvimento local

Requisitos: Node.js 22+, pnpm 9 e Docker Desktop.

```bash
git clone https://github.com/Derkeven/Entende-platform.git
cd Entende-platform
pnpm install
cp .env.example apps/web/.env.local
docker compose up -d
pnpm db:migrate
pnpm dev
```

Consulta `SETUP.md` e os ficheiros de configuração para preparar as variáveis de ambiente e serviços opcionais. Nunca publiques chaves, palavras-passe ou ficheiros `.env` no GitHub.

## Princípios do produto

1. Conversas respeitosas, mesmo quando há discordância.
2. Controlo do utilizador sobre o que publica e partilha.
3. Moderação e ferramentas de denúncia para proteger a comunidade.
4. Acessibilidade, desempenho e boa experiência em telemóvel.
5. Funcionalidades essenciais sem dependência obrigatória de serviços pagos; integrações externas devem ser opcionais e avaliadas antes de serem ativadas.

## Estado

Projeto em desenvolvimento. O nome público passa a ser **Fala!**. A identidade visual definitiva será aplicada depois de aprovada a referência de design final.
