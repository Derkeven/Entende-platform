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

## Funcionalidades e limites atuais

- Chat de texto em tempo real, presença, pedidos de palavra e moderação pelo anfitrião.
- Sinalização WebRTC autenticada para ofertas, respostas e candidatos ICE através do Durable Object.
- Áudio e vídeo peer-to-peer no navegador, com controlos de microfone e câmara.
- Até 8 participantes com papel de fala e 32 ligações totais por sala.
- Limites básicos de frequência para mensagens e sinalização.
- O anfitrião tem de manter a ligação ativa. Quando sai, a sala termina.
- As últimas 200 mensagens são mantidas enquanto a sala está ativa e recuperadas quando alguém atualiza ou volta a ligar; não existe histórico permanente após o fim da sala.
- O anfitrião pode atualizar a página e retomar a sala com o token da sessão; uma ligação antiga do anfitrião não encerra a nova sessão.
- A sala é pública por link ou privada por link assinado; o convite pode ser partilhado externamente.
- Os formatos avançados, cronómetro, juiz e matriz de fala ainda não são regras aplicadas pelo servidor.

## Limitações de WebRTC

A aplicação usa servidores STUN públicos e ligações diretas. Algumas redes móveis, firewalls empresariais e NAT simétrico exigem TURN; não há TURN configurado porque não existe um relay global fiável sem custo. Nessas redes, o chat continua disponível, mas áudio/vídeo pode falhar. A malha peer-to-peer destina-se a grupos pequenos e não a transmissões de grande audiência.

## Custos

A implementação não usa um serviço de vídeo, Redis externo ou servidor Socket.IO adicional. Durable Objects têm limites gratuitos em contas Workers Free; excedentes e planos Workers pagos podem ter cobrança. Confirmar sempre o plano e a utilização no painel Cloudflare antes de divulgar salas de grande escala.

Documentação oficial: https://developers.cloudflare.com/durable-objects/platform/pricing/
