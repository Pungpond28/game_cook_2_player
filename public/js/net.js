// The connection to the room. It keeps itself alive; the game only sees messages and a status.
const get = (s, k) => { try { return s.getItem(k); } catch { return null; } };
const put = (s, k, v) => { try { s.setItem(k, v); } catch {} };
// A phone cuts the connection when its screen goes off, so leave properly first; a computer tab in the background can stay.
const touch = matchMedia('(pointer: coarse)').matches;
const newToken = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

// One token per tab, so two tabs on one computer are two players. A phone that threw the tab away
// still gets its seat back, because the last token used for a room is remembered separately.
let token = get(sessionStorage, 'cook-token');
if (!token) { token = newToken(); put(sessionStorage, 'cook-token', token); }

export async function createRoom() {
  const r = await fetch('/api/rooms', { method: 'POST' });
  if (!r.ok) throw new Error('busy');
  return (await r.json()).code;
}

export class Net {
  /** on = { message(m), status('connecting'|'open'|'lost'), refused(code) } */
  constructor(on) {
    this.on = on; this.code = null; this.tries = 0;
    document.addEventListener('visibilitychange', () => (document.hidden ? touch && this.sleep() : this.wake()));
    addEventListener('pagehide', () => this.sleep());
    addEventListener('pageshow', (e) => e.persisted && this.wake());
    addEventListener('online', () => this.wake());
    setInterval(() => this.beat(), 5000);
  }
  join(code, name) {
    this.leave(); this.code = code; this.name = name; this.tries = 0;
    this.was = get(localStorage, 'cook-seat-' + code);
    this.open();
  }
  leave() { const c = this.code; this.code = null; this.close(true); return c; }

  open() {
    clearTimeout(this.timer);
    if (!this.code || (touch && document.hidden)) return;
    this.close(false);
    this.on.status(this.tries ? 'lost' : 'connecting');
    const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/rooms/${this.code}/ws`);
    this.heard = performance.now();
    ws.onopen = () => { ws.send(JSON.stringify({ t: 'hello', token, was: this.was, name: this.name })); };
    ws.onmessage = (e) => {
      if (ws !== this.ws) return;
      this.heard = performance.now();
      if (e.data === 'pong') return;
      const m = JSON.parse(e.data);
      if (m.t === 'err') { this.leave(); this.on.refused(m.code); return; }
      if (m.t === 'view') { this.tries = 0; put(localStorage, 'cook-seat-' + this.code, token); this.on.status('open'); }
      this.on.message(m);
    };
    ws.onclose = () => { if (ws === this.ws) { this.ws = null; this.retry(); } };
  }
  retry() {
    if (!this.code) return;
    this.tries++; this.on.status('lost');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.open(), Math.min(5000, 300 * 2 ** Math.min(this.tries, 5)) * (0.8 + Math.random() * 0.4));
  }
  close(say) {
    clearTimeout(this.timer);
    const ws = this.ws; this.ws = null; if (!ws) return;
    if (say && ws.readyState === 1) try { ws.send('{"t":"away"}'); } catch {}
    try { ws.close(1000); } catch {}
  }
  sleep() { if (this.code) { this.close(true); this.on.status('lost'); } }
  wake() { if (this.code && !this.ws) { this.tries = 1; this.open(); } }
  beat() {
    if (!this.ws) return;
    if (performance.now() - this.heard > 14000) { const ws = this.ws; this.ws = null; try { ws.close(); } catch {} this.retry(); return; }
    if (this.ws.readyState === 1) this.ws.send('ping');
  }
  send(m) { if (this.ws?.readyState === 1) { this.ws.send(JSON.stringify(m)); return true; } return false; }
}
