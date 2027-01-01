import { DurableObject } from "cloudflare:workers";

function decodePart(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
async function verifyToken(token, secret) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const valid = await crypto.subtle.verify("HMAC", key, decodePart(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(decodePart(parts[1])));
    if (typeof payload.exp === "number" && payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch { return null; }
}

export class ConversationRoom extends DurableObject {
  send(ws, event, data) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ event, data }));
  }
  members() {
    return this.ctx.getWebSockets().map((ws) => {
      try { return ws.deserializeAttachment(); } catch { return null; }
    }).filter(Boolean);
  }
  async broadcastState() {
    const room = await this.ctx.storage.get("room");
    if (!room) return;
    const state = { ...room, participants: this.members() };
    for (const ws of this.ctx.getWebSockets()) this.send(ws, "conversation:state", state);
  }
  async fetch(request) {
    const url = new URL(request.url);
    const role = request.headers.get("x-room-role") || "viewer";
    const userId = request.headers.get("x-user-id") || null;
    const name = request.headers.get("x-display-name") || "Convidado";
    const invited = request.headers.get("x-invited") === "true";
    const roomId = url.pathname.split("/")[2] || "";
    if (request.method === "GET" && url.pathname.endsWith("/history")) {
      const room = await this.ctx.storage.get("room");
      if (!room || room.id !== roomId) return new Response("Transcrição indisponível", { status: 404 });
      if (room.audience === "invite" && role === "viewer" && !invited) return new Response("Acesso não autorizado", { status: 403 });
      const origin = request.headers.get("Origin") || "";
      const corsHeaders = { "Cache-Control": "no-store", "Vary": "Origin" };
      if (["https://fala-me-facam.vercel.app", "https://fala-git-main-me-facam.vercel.app"].includes(origin)) corsHeaders["Access-Control-Allow-Origin"] = origin;
      return Response.json({ room: { id: room.id, title: room.title, format: room.format, createdAt: room.createdAt, endedAt: room.endedAt || null }, messages: await this.ctx.storage.get("messages") || [] }, { headers: corsHeaders });
    }
    if (request.headers.get("Upgrade") !== "websocket") return new Response("WebSocket upgrade required", { status: 426 });
    if (role === "host") {
      const existing = await this.ctx.storage.get("room");
      if (!existing || existing.id !== roomId) {
        let settings = { title: "Conversa ao vivo", mode: "text", audience: "public", capacity: 8, format: "duelo", timerSeconds: 90, judge: false, permissions: { A: ["B"], B: ["A", "C"], C: ["B"] } };
        try { settings = { ...settings, ...JSON.parse(request.headers.get("x-room-settings") || "{}") }; } catch {}
        await this.ctx.storage.deleteAlarm();
        await this.ctx.storage.put("room", {
          id: roomId,
          title: String(settings.title).slice(0, 120),
          mode: ["audio", "video"].includes(settings.mode) ? settings.mode : "text",
          audience: settings.audience === "invite" ? "invite" : "public",
          capacity: Math.max(2, Math.min(8, Number(settings.capacity) || 8)),
          format: ["duelo", "mesa", "painel", "aquario", "entrevista", "relay", "livre"].includes(settings.format) ? settings.format : "duelo",
          timerSeconds: Math.max(0, Math.min(600, Number(settings.timerSeconds) || 0)),
          judge: settings.judge === true,
          permissions: settings.permissions && typeof settings.permissions === "object" ? settings.permissions : {},
          turn: null,
          lastSpeakerSide: null,
          scores: [],
          createdAt: Date.now(),
          ended: false,
          hands: []
        });
        await this.ctx.storage.put("messages", []);
      }
    }
    const room = await this.ctx.storage.get("room");
    if (!room || room.id !== roomId || room.ended) return new Response("Sala indisponível ou encerrada", { status: 404 });
    if (room.audience === "invite" && role === "viewer" && !invited) return new Response("Esta sala é apenas para convidados", { status: 403 });
    const connectedMembers = this.members();
    if (role !== "host" && connectedMembers.length >= 32) return new Response("A sala atingiu o limite de espectadores e participantes", { status: 429 });
    if (role === "speaker" && connectedMembers.filter((m) => ["host", "speaker"].includes(m.role)).length >= room.capacity) return new Response("Sala cheia", { status: 409 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const member = { socketId: crypto.randomUUID(), userId, name: String(name).slice(0, 60), role, joinedAt: Date.now() };
    server.serializeAttachment(member);
    if (role === "host") {
      await this.ctx.storage.put("room", { ...room, hostSocketId: member.socketId });
      for (const existingSocket of this.ctx.getWebSockets()) {
        const existingMember = existingSocket.deserializeAttachment();
        if (existingMember?.role === "host") existingSocket.close(4002, "Sessão do anfitrião substituída");
      }
    }
    this.ctx.acceptWebSocket(server);
    await this.broadcastState();
    const history = await this.ctx.storage.get("messages") || [];
    this.send(server, "conversation:history", history);
    this.send(server, "conversation:connected", { id: member.socketId, roomId });
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, message) {
    let packet;
    try { packet = JSON.parse(typeof message === "string" ? message : new TextDecoder().decode(message)); } catch { return; }
    const member = ws.deserializeAttachment();
    const room = await this.ctx.storage.get("room");
    if (!room || room.ended) return;
    if (packet.event === "conversation:message") {
      if (member.role === "speaker" && room.format !== "livre" && room.turn?.participantId !== member.socketId) {
        this.send(ws, "error", "Aguarda o teu turno para participar na conversa.");
        return;
      }
      const now = Date.now();
      if (now - (member.lastMessageAt || 0) < 650) {
        this.send(ws, "error", "Espera um instante antes de enviar outra mensagem.");
        return;
      }
      const text = typeof packet.data === "string" ? Array.from(packet.data).filter((char) => { const code = char.charCodeAt(0); return code >= 32 || code === 9 || code === 10 || code === 13; }).join("").trim().slice(0, 2000) : "";
      if (!text) return;
      member.lastMessageAt = now;
      ws.serializeAttachment(member);
      const data = { id: crypto.randomUUID(), sender: member.name, role: member.role, text, createdAt: now };
      const history = await this.ctx.storage.get("messages") || [];
      await this.ctx.storage.put("messages", [...history, data].slice(-200));
      for (const client of this.ctx.getWebSockets()) this.send(client, "conversation:message", data);
    } else if (["webrtc:offer", "webrtc:answer", "webrtc:ice"].includes(packet.event)) {
      const now = Date.now();
      if (now - (member.signalWindowStart || 0) > 10000) {
        member.signalWindowStart = now;
        member.signalCount = 0;
      }
      member.signalCount = (member.signalCount || 0) + 1;
      ws.serializeAttachment(member);
      if (member.signalCount > 80) {
        this.send(ws, "error", "Demasiadas operações de ligação. Aguarda alguns segundos.");
        return;
      }
      if (member.role === "viewer" || member.role === "judge") {
        this.send(ws, "error", "Precisas de receber autorização para falar antes de ativar o microfone ou a câmara.");
        return;
      }
      if (member.role === "speaker" && room.format !== "livre" && room.turn?.participantId !== member.socketId) {
        this.send(ws, "error", "Aguarda que o anfitrião te conceda o turno antes de ativar o microfone ou a câmara.");
        return;
      }
      const data = packet.data && typeof packet.data === "object" ? packet.data : {};
      const targetId = typeof data.target === "string" ? data.target : "";
      const targetSocket = this.ctx.getWebSockets().find((client) => client.deserializeAttachment()?.socketId === targetId);
      if (!targetSocket || targetSocket === ws) return;
      const targetMember = targetSocket.deserializeAttachment();
      if (!targetMember || targetMember.role === "viewer") return;
      const payload = packet.event === "webrtc:ice"
        ? { from: member.socketId, candidate: data.candidate }
        : { from: member.socketId, description: data.description };
      if (JSON.stringify(payload).length > 16000) return;
      this.send(targetSocket, packet.event, payload);
    } else if (packet.event === "conversation:turn:start" && member.role === "host") {
      const targetId = typeof packet.data?.targetId === "string" ? packet.data.targetId : "";
      const target = this.ctx.getWebSockets().find((client) => client.deserializeAttachment()?.socketId === targetId);
      const targetMember = target?.deserializeAttachment();
      if (!targetMember || targetMember.role !== "speaker") {
        this.send(ws, "error", "Escolhe um participante que tenha recebido a palavra.");
        return;
      }
      const targetSide = targetMember.side || "A";
      const previousSide = room.lastSpeakerSide;
      if (previousSide && !(room.permissions?.[previousSide] || []).includes(targetSide)) {
        this.send(ws, "error", `A sequência definida não permite passar do lado ${previousSide} para o lado ${targetSide}.`);
        return;
      }
      const now = Date.now();
      const endsAt = room.timerSeconds > 0 ? now + room.timerSeconds * 1000 : 0;
      const turn = { participantId: targetId, participantName: targetMember.name, side: targetSide, startedAt: now, endsAt };
      await this.ctx.storage.put("room", { ...room, turn, lastSpeakerSide: targetSide });
      if (endsAt) await this.ctx.storage.setAlarm(endsAt); else await this.ctx.storage.deleteAlarm();
      await this.broadcastState();
    } else if (packet.event === "conversation:side:switch" && member.role === "host") {
      const targetId = typeof packet.data?.targetId === "string" ? packet.data.targetId : "";
      const side = ["A", "B", "C"].includes(String(packet.data?.side)) ? String(packet.data.side) : "";
      const targetSocket = this.ctx.getWebSockets().find((client) => client.deserializeAttachment()?.socketId === targetId);
      const targetMember = targetSocket?.deserializeAttachment();
      if (!targetMember || targetMember.role !== "speaker" || !side) { this.send(ws, "error", "Não foi possível alterar o lado deste participante."); return; }
      targetMember.side = side;
      targetSocket.serializeAttachment(targetMember);
      await this.broadcastState();
    } else if (packet.event === "conversation:turn:stop" && member.role === "host") {
      const turn = room.turn;
      await this.ctx.storage.put("room", { ...room, turn: null });
      await this.ctx.storage.deleteAlarm();
      if (turn) for (const client of this.ctx.getWebSockets()) this.send(client, "conversation:turn:ended", { participantId: turn.participantId, reason: "O anfitrião terminou a intervenção." });
      await this.broadcastState();
    } else if (packet.event === "conversation:judge:assign" && member.role === "host" && room.judge === true) {
      const targetId = typeof packet.data?.targetId === "string" ? packet.data.targetId : "";
      const target = this.ctx.getWebSockets().find((client) => client.deserializeAttachment()?.socketId === targetId);
      const targetMember = target?.deserializeAttachment();
      if (!targetMember || targetMember.role !== "viewer") { this.send(ws, "error", "Escolhe uma pessoa do público para assumir o papel de juiz."); return; }
      for (const client of this.ctx.getWebSockets()) {
        const current = client.deserializeAttachment();
        if (current?.role === "judge") { current.role = "viewer"; client.serializeAttachment(current); }
      }
      targetMember.role = "judge";
      target.serializeAttachment(targetMember);
      await this.broadcastState();
    } else if (packet.event === "conversation:judge:score" && member.role === "judge") {
      const targetId = typeof packet.data?.targetId === "string" ? packet.data.targetId : "";
      const target = this.members().find((person) => person.socketId === targetId && person.role === "speaker");
      const score = Math.max(1, Math.min(10, Number(packet.data?.score) || 0));
      const note = String(packet.data?.note || "").trim().slice(0, 400);
      if (!target || !score) { this.send(ws, "error", "Avaliação inválida."); return; }
      const entry = { id: crypto.randomUUID(), targetId, targetName: target.name, judge: member.name, score, note, createdAt: Date.now() };
      const scores = [...(room.scores || []), entry].slice(-100);
      await this.ctx.storage.put("room", { ...room, scores });
      await this.broadcastState();
    } else if (packet.event === "conversation:hand") {
      const hands = new Set(room.hands || []);
      if (packet.data === true) hands.add(member.socketId); else hands.delete(member.socketId);
      await this.ctx.storage.put("room", { ...room, hands: [...hands] });
      await this.broadcastState();
    } else if (packet.event === "conversation:promote" && member.role === "host") {
      const targetId = String(packet.data || "");
      const targetSocket = this.ctx.getWebSockets().find((client) => client.deserializeAttachment()?.socketId === targetId);
      if (!targetSocket) return;
      const targetMember = targetSocket.deserializeAttachment();
      if (targetMember.role === "viewer" && this.members().filter((m) => ["host", "speaker"].includes(m.role)).length >= room.capacity) {
        this.send(ws, "error", "A sala já atingiu o limite de participantes com a palavra.");
        return;
      }
      if (targetMember.role !== "host") {
        const counts = { A: 0, B: 0, C: 0 };
        this.members().filter((m) => m.role === "speaker").forEach((m) => { const side = m.side || "A"; if (side in counts) counts[side]++; });
        targetMember.role = "speaker";
        targetMember.side = ["A", "B", "C"].sort((a, b) => counts[a] - counts[b])[0];
        targetSocket.serializeAttachment(targetMember);
      }
      await this.ctx.storage.put("room", { ...room, hands: (room.hands || []).filter((id) => id !== targetId) });
      await this.broadcastState();
    } else if (packet.event === "conversation:remove" && member.role === "host") {
      const targetId = String(packet.data || "");
      for (const client of this.ctx.getWebSockets()) {
        const target = client.deserializeAttachment();
        if (target.socketId === targetId && target.role !== "host") client.close(4001, "Removido pelo anfitrião");
      }
      await this.broadcastState();
    } else if (packet.event === "conversation:end" && member.role === "host") {
      const endedAt = Date.now();
      await this.ctx.storage.put("room", { ...room, ended: true, turn: null, endedAt, retentionExpiresAt: endedAt + 30 * 24 * 60 * 60 * 1000 });
      await this.ctx.storage.deleteAlarm();
      await this.ctx.storage.setAlarm(endedAt + 30 * 24 * 60 * 60 * 1000);
      for (const client of this.ctx.getWebSockets()) this.send(client, "conversation:ended", { reason: "O anfitrião encerrou a conversa." });
      for (const client of this.ctx.getWebSockets()) client.close(1000, "Conversa encerrada");
    }
  }
  async webSocketClose(ws) {
    const member = ws.deserializeAttachment();
    const room = await this.ctx.storage.get("room");
    if (member?.role === "host" && room && room.hostSocketId === member.socketId) {
      const endedAt = Date.now();
      await this.ctx.storage.put("room", { ...room, ended: true, turn: null, endedAt, retentionExpiresAt: endedAt + 30 * 24 * 60 * 60 * 1000 });
      await this.ctx.storage.deleteAlarm();
      await this.ctx.storage.setAlarm(endedAt + 30 * 24 * 60 * 60 * 1000);
      for (const client of this.ctx.getWebSockets()) this.send(client, "conversation:ended", { reason: "O anfitrião saiu da sala." });
      for (const client of this.ctx.getWebSockets()) client.close(1000, "Anfitrião saiu");
    } else if (room && member?.socketId) {
      const nextRoom = { ...room, hands: (room.hands || []).filter((id) => id !== member.socketId) };
      if (nextRoom.turn?.participantId === member.socketId) nextRoom.turn = null;
      await this.ctx.storage.put("room", nextRoom);
      await this.broadcastState();
    } else await this.broadcastState();
  }
  async alarm() {
    const room = await this.ctx.storage.get("room");
    if (!room) return;
    const now = Date.now();
    if (room.ended && room.retentionExpiresAt && room.retentionExpiresAt <= now) {
      await this.ctx.storage.delete("room");
      await this.ctx.storage.delete("messages");
      return;
    }
    if (room.turn && room.turn.endsAt <= now) {
      const turn = room.turn;
      await this.ctx.storage.put("room", { ...room, turn: null });
      for (const client of this.ctx.getWebSockets()) this.send(client, "conversation:turn:ended", { participantId: turn.participantId, reason: "O tempo da intervenção terminou." });
      await this.broadcastState();
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const allowedHistoryOrigin = ["https://fala-me-facam.vercel.app", "https://fala-git-main-me-facam.vercel.app"].includes(origin) || /^https:\/\/fala-[a-z0-9-]+-me-facam\.vercel\.app$/.test(origin);
    if (url.pathname.endsWith("/history") && request.method === "OPTIONS") {
      if (!allowedHistoryOrigin) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Authorization", "Access-Control-Max-Age": "86400", "Vary": "Origin" } });
    }
    if (url.pathname === "/health") return Response.json({ ok: true, service: "fala-conversations" });
    const match = url.pathname.match(/^\/rooms\/([a-zA-Z0-9-]+)(?:\/history)?$/);
    if (!match) return new Response("Not found", { status: 404 });
    const token = url.searchParams.get("token") || request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token || !env.AUTH_SECRET) return new Response("Invite token required", { status: 401 });
    const claims = await verifyToken(token, env.AUTH_SECRET);
    if (!claims || claims.roomId !== match[1]) return new Response("Invalid or expired invite", { status: 401 });
    if (!["host", "speaker", "viewer", "judge"].includes(claims.role)) return new Response("Invalid role", { status: 403 });
    const stub = env.ROOMS.get(env.ROOMS.idFromName(match[1]));
    const headers = new Headers(request.headers);
    headers.set("x-room-role", claims.role);
    headers.set("x-user-id", typeof claims.id === "string" ? claims.id : "");
    headers.set("x-display-name", typeof claims.name === "string" ? claims.name : "Convidado");
    headers.set("x-invited", claims.invited === true ? "true" : "false");
    if (claims.settings) headers.set("x-room-settings", JSON.stringify(claims.settings));
    return stub.fetch(new Request(request, { headers }));
  },
};
