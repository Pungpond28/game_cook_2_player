import { DurableObject } from 'cloudflare:workers';
import { newRoom, join, setOnline, handle, stirring, tick, nextAlarm, view, IDLE_MS } from '../public/js/room.js';

const SILENT_MS = 25000, CHECK_MS = 12000;

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { this.room = (await ctx.storage.get('room')) ?? null; });
  }

  /** Claim this code. False if people are using it. */
  async create(code) {
    if (this.room && Date.now() - this.room.touched < IDLE_MS) return false;
    this.room = newRoom(code, Date.now());
    await this.save();
    return true;
  }

  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ seat: -1, at: Date.now() });
    if (!this.room) { server.send(JSON.stringify({ t: 'err', code: 'none' })); server.close(4004, 'no room'); }
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, data) {
    if (typeof data !== 'string' || data.length > 2000 || !this.room) return;
    let msg; try { msg = JSON.parse(data); } catch { return; }
    const now = Date.now(), me = ws.deserializeAttachment();
    if (msg?.t === 'hello') {
      tick(this.room, now);
      const seat = join(this.room, msg, now);
      if (seat < 0) { this.send(ws, { t: 'err', code: 'full' }); ws.close(4003, 'full'); return; }
      for (const old of this.ctx.getWebSockets()) {
        const a = old.deserializeAttachment();
        if (old !== ws && a?.seat === seat) { old.serializeAttachment({ ...a, seat: -1 }); this.send(old, { t: 'err', code: 'replaced' }); old.close(4001, 'replaced'); }
      }
      ws.serializeAttachment({ seat, at: now });
      this.broadcast(now);
    } else if (me.seat >= 0) {
      if (msg?.t === 'away') { this.drop(ws, now); await this.save(); return; }
      if (msg?.t === 'stir') { // only passed on, never kept
        const last = this.stirAt ?? 0, seen = now - last >= 40 || msg.mode ? stirring(this.room, me.seat, msg) : null;
        if (seen && !(msg.mode && now - (this.modeAt ?? 0) < 60)) { if (msg.mode) this.modeAt = now; else this.stirAt = now; this.each((w, seat) => { if (seat >= 0 && seat !== me.seat) this.send(w, seen); }); }
        return;
      }
      const out = handle(this.room, me.seat, msg, now);
      if (!out) return;
      if (out === 'view') this.broadcast(now);
      else if (out === 'sync') this.send(ws, { t: 'view', v: view(this.room, me.seat, now) });
      else {
        this.send(ws, { t: 'ack', seq: out.ack });
        if (out.act) this.each((w, seat) => { if (seat !== me.seat) this.send(w, { t: 'act', seq: out.ack, a: out.act }); });
      }
    } else return;
    await this.save();
  }

  async webSocketClose(ws, code) {
    try { ws.close(code === 1005 || code === 1006 || code === 1015 ? 1000 : code); } catch {}
    if (this.room) { this.drop(ws, Date.now()); await this.save(); }
  }
  async webSocketError(ws) { if (this.room) { this.drop(ws, Date.now()); await this.save(); } }

  async alarm() {
    if (!this.room) return;
    const now = Date.now();
    let changed = tick(this.room, now);
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment(), heard = Math.max(a?.at ?? 0, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0);
      if (now - heard > SILENT_MS) { if (this.drop(ws, now, true)) changed = true; try { ws.close(4000, 'silent'); } catch {} }
    }
    if (changed) this.broadcast(now);
    if (now - this.room.touched >= IDLE_MS && !this.room.seats.some((s) => s?.online)) { this.room = null; await this.ctx.storage.deleteAll(); return; }
    await this.save();
  }

  /** This socket no longer holds its seat. */
  drop(ws, now, quiet) {
    const a = ws.deserializeAttachment();
    if (!a || a.seat < 0) return false;
    ws.serializeAttachment({ ...a, seat: -1 });
    const changed = setOnline(this.room, a.seat, false, now);
    if (changed && !quiet) this.broadcast(now);
    return changed;
  }
  each(fn) { for (const ws of this.ctx.getWebSockets()) { const seat = ws.deserializeAttachment()?.seat ?? -1; if (seat >= 0) fn(ws, seat); } }
  send(ws, m) { try { ws.send(JSON.stringify(m)); } catch {} }
  broadcast(now) { this.each((ws, seat) => this.send(ws, { t: 'view', v: view(this.room, seat, now) })); }

  async save() {
    await this.ctx.storage.put('room', this.room);
    const now = Date.now(), t = [this.room.touched + IDLE_MS + 1000];
    const next = nextAlarm(this.room);
    if (next) t.push(next);
    if (this.room.seats.some((s) => s?.online)) t.push(now + CHECK_MS);
    await this.ctx.storage.setAlarm(Math.max(now + 10, Math.min(...t)));
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/rooms' && req.method === 'POST') {
      for (let i = 0; i < 12; i++) {
        const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 9000 + 1000);
        if (await env.ROOMS.getByName(code).create(code)) return Response.json({ code });
      }
      return Response.json({ error: 'busy' }, { status: 503 });
    }
    const m = url.pathname.match(/^\/api\/rooms\/(\d{4})\/ws$/);
    if (m) {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
      const origin = req.headers.get('Origin');
      if (origin && new URL(origin).host !== url.host) return new Response('wrong origin', { status: 403 });
      return env.ROOMS.getByName(m[1]).fetch(req);
    }
    return new Response('not found', { status: 404 });
  },
};
