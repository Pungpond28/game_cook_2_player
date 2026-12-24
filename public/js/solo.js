// One player on one device: the same room and rules, kept in this page, with both seats held by the same person.
import { newRoom, join, setOnline, handle, tick, nextAlarm, view } from './room.js';

export class Solo {
  /** Takes the same `on` as Net and has the same methods, so the game does not notice the difference. */
  constructor(on) { this.on = on; this.room = null; document.addEventListener('visibilitychange', () => this.here(!document.hidden)); }
  join(name) {
    const now = Date.now(); this.room = newRoom('', now);
    for (const i of [0, 1]) join(this.room, { token: `this-page-${i}`, name }, now);
    this.on.status('open'); this.show();
  }
  leave() { clearTimeout(this.timer); this.room = null; }
  /** The recipe side while it is being read, the cook's side from then on. The cook's side carries no recipe. */
  seat() { const r = this.room, reads = ['intro', 'memo'].includes(r.phase) || (r.phase === 'cook' && r.round.peekEnds > Date.now()); return reads ? r.holder : 1 - r.holder; }
  /** Like a message from the server: a copy, and never in the middle of what the page is doing. */
  tell(m) { const room = this.room, copy = JSON.parse(JSON.stringify(m)); setTimeout(() => { if (room === this.room) this.on.message(copy); }, 0); }
  show() { this.tell({ t: 'view', v: { ...view(this.room, this.seat(), Date.now()), solo: true } }); this.wind(); }
  wind() {
    clearTimeout(this.timer); const at = nextAlarm(this.room);
    if (at !== null) this.timer = setTimeout(() => { if (tick(this.room, Date.now())) this.show(); else this.wind(); }, Math.max(0, at - Date.now()) + 5);
  }
  /** The clock stops while the page is out of sight. */
  here(on) { if (this.room && [0, 1].map((i) => setOnline(this.room, i, on, Date.now())).some(Boolean)) this.show(); }
  send(m) {
    if (!this.room) return false; if (m.t === 'stir') return true; // nobody else is looking
    const { holder } = this.room, r = handle(this.room, ['ready', 'peek'].includes(m.t) ? holder : 1 - holder, m, Date.now());
    if (r?.ack !== undefined) this.tell({ t: 'ack', seq: r.ack }); else if (r) this.show();
    return true;
  }
}
