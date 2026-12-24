// Stirring as the other player sees it: the way of the finger is sent in small parts and drawn again a moment later, frame by frame.
// None of it counts for the recipe; it is only there to be seen, so what is late or lost is simply left out.
const EVERY = 90, LATE = 0.16, OLD = 0.7, PAUSE = 0.25;
const cm = (v) => Math.round(v * 100) / 100;

export class Echo {
  constructor(send) { this.send = send; this.clear(); }
  clear() { this.out = []; this.sentAt = this.lastAt = 0; this.path = []; this.now = 0; this.i = 0; }
  /** The cook: another place of the finger, or the finger is up. */
  add(p, where) {
    const now = performance.now(), gap = Math.min(PAUSE, this.lastAt ? (now - this.lastAt) / 1000 : 0); this.lastAt = now; this.where = where;
    if (this.out.length < 16) this.out.push([cm(p.x), cm(p.z), cm(gap)]); else { const q = this.out[15]; q[0] = cm(p.x); q[1] = cm(p.z); q[2] = Math.min(PAUSE, cm(q[2] + gap)); }
    if (now - this.sentAt > EVERY) this.flush();
  }
  flush() { if (this.out.length) this.send({ t: 'stir', ...this.where, to: this.out }); this.out = []; this.sentAt = performance.now(); }
  up() { this.flush(); this.lastAt = 0; }
  /** The other one: parts of the way come in. */
  take(to) {
    const { path } = this; let at = path.length ? path[path.length - 1][2] : -1;
    if (at > this.now + OLD) { path.length = 0; at = -1; } // too far behind: go on from here
    if (at < this.now) { at = this.now + LATE; path.push([to[0][0], to[0][1], at, true]); to = to.slice(1); }
    for (const [x, z, gap] of to) path.push([x, z, at += gap, false]);
  }
  /** Where the blade is now, or null while there is nothing to follow. */
  tick(dt) {
    this.now += dt; const { path } = this; while (path.length > 1 && path[1][2] <= this.now) path.shift();
    const a = path[0], b = path[1]; if (!a || a[2] > this.now) return null;
    if (!b) { path.length = 0; return { x: a[0], z: a[1] }; }
    if (b[3]) return { x: a[0], z: a[1] };
    const u = Math.min(1, (this.now - a[2]) / Math.max(0.001, b[2] - a[2])); return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u };
  }
}
