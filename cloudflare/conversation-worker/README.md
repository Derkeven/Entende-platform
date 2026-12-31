# Fala! — serviço gratuito de conversas

Este Worker fornece salas de chat em tempo real através de Cloudflare Durable Objects.

## Configuração

- Worker: `fala-conversations`
- Endpoint: `https://fala-conversations.derielhamiltonsousafelix.workers.dev`
- WebSocket: `wss://fala-conversations.derielhamiltonsousafelix.workers.dev/rooms/{roomId}?token={signedToken}`
- Binding: `ROOMS` → Durable Object `ConversationRoom`
- Segredo Cloudflare: `AUTH_SECRET`
- Segredo correspondente no Vercel: `CONVERSATION_ROOM_SECRET`
- URL pública no Vercel: `NEXT_PUBLIC_CONVERSATION_WS_URL`

O segredo de assinatura deve ser igual nos dois ambientes. Nunca o colocar no repositório nem no frontend.

## Funcionamento

1. O utilizador autenticado cria uma sala pela rota `POST /api/conversations`.
2. O servidor gera tokens assinados de anfitrião e convite.
3. O navegador liga-se ao Durable Object específico da sala.
4. O Durable Object valida a sala, mantém a lista de participantes e distribui mensagens, pedidos de palavra e ações de moderação.
5. O anfitrião pode promover ou remover participantes e encerrar a sala.

## Limites atuais

- Chat de texto em tempo real; áudio e vídeo ainda não estão implementados.
- Até 8 participantes com papel de fala por sala; o público pode acompanhar e escrever no chat.
- O anfitrião tem de manter a ligação ativa. Quando sai, a sala termina.
- As mensagens não são guardadas como histórico permanente.
- A sala é pública por link ou privada por link assinado; o convite pode ser partilhado externamente.
- Os formatos avançados, cronómetro, juiz e matriz de fala ainda são configurações de interface, não regras aplicadas pelo servidor.

## Custos

A implementação não usa um serviço de vídeo, Redis externo ou servidor Socket.IO adicional. Durable Objects têm limites gratuitos em contas Workers Free; excedentes e planos Workers pagos podem ter cobrança. Confirmar sempre o plano e a utilização no painel Cloudflare antes de divulgar salas de grande escala.

Documentação oficial: https://developers.cloudflare.com/durable-objects/platform/pricing/
