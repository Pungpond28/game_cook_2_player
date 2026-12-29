// One room for two players. Plain functions on a plain object, so the tests need no server.
import { MODES, dishById, dishesFor, readyFor } from './dishes.js';
import { LEVELS, cookTime, MEMO_MS, PEEK_MS, PEEKS, FREE_MS, makeRound, newWork, apply, finished, score, shuffle } from './rules.js';

export const IDLE_MS = 2 * 3600 * 1000;
const PLAYING = ['intro', 'memo', 'cook'];

export const newRoom = (code, now) => ({
  code, phase: 'lobby', touched: now, n: 0, holder: 0, seats: [null, null],
  settings: { mode: 'th', level: 0, dish: null, memo: 'timed', cook: 'timed', burn: false }, recent: [], history: [],
  endsAt: null, left: null, round: null,
});

const bothOnline = (room) => room.seats.every((s) => s?.online);

/** The clock runs while both players are here and nobody has pressed pause. */
const running = (room) => bothOnline(room) && !room.held;
function syncClock(room, now) {
  if (!PLAYING.includes(room.phase)) return;
  const r = room.round;
  if (running(room) && room.endsAt === null) {
    room.endsAt = now + room.left;
    if (r.peekLeft) { r.peekEnds = now + r.peekLeft; r.peekLeft = 0; }
  } else if (!running(room) && room.endsAt !== null) {
    room.left = Math.max(0, room.endsAt - now); room.endsAt = null;
    if (r.peekEnds) { r.peekLeft = Math.max(0, r.peekEnds - now); r.peekEnds = 0; }
  }
}
function enter(room, phase, ms, now) { room.phase = phase; room.left = ms; room.endsAt = null; syncClock(room, now); }

export const cleanName = (s) => (typeof s === 'string' ? s.replace(/[\p{C}<>]/gu, '').trim().slice(0, 14) : '');

/** Returns the seat number, or -1 if two other people are already here. */
export function join(room, { token, was, name }, now) {
  if (typeof token !== 'string' || token.length < 8 || token.length > 64) return -1;
  const s = room.seats;
  let i = s.findIndex((x) => x?.token === token);
  if (i < 0 && was) i = s.findIndex((x) => x && !x.online && x.token === was);
  if (i < 0) i = s.findIndex((x) => !x);
  if (i < 0) i = s.findIndex((x) => !x.online);
  if (i < 0) return -1;
  s[i] = { token, name: cleanName(name) || s[i]?.name || `เชฟ ${i + 1}`, online: true };
  room.touched = now;
  syncClock(room, now);
  return i;
}

export function setOnline(room, seat, online, now) {
  tick(room, now); // time that ran out before the drop still counts
  const s = room.seats[seat];
  if (!s || s.online === online) return false;
  s.online = online; room.touched = now;
  syncClock(room, now);
  return true;
}

/** Cooking without a clock still has an end, far away, because no end at all means the clock is stopped. */
const cookMs = (room) => (room.settings.cook === 'free' ? FREE_MS : cookTime(room.round.task));

function finishRound(room, now) {
  const r = room.round, left = room.endsAt === null ? room.left : Math.max(0, room.endsAt - now);
  r.result = score(r.task, r.answer, r.work, { left, peeks: r.peeks, burn: !!room.settings.burn });
  room.phase = 'result'; room.endsAt = null; room.left = null; r.peekEnds = r.peekLeft = 0;
  room.history.push({ dish: r.task.dish, level: r.task.level, holder: room.holder, total: r.result.total, stars: r.result.stars });
  room.history = room.history.slice(-30);
}

/** Move past anything whose time is up. Returns true if the phase changed. */
export function tick(room, now) {
  let changed = false;
  while (room.endsAt !== null && now >= room.endsAt) {
    const at = room.endsAt; changed = true;
    if (room.phase === 'intro') enter(room, 'memo', memoMs(room), at); // only a room saved before the page in front of the recipe was taken out
    else if (room.phase === 'memo') enter(room, 'cook', cookMs(room), at);
    else finishRound(room, at);
  }
  if (room.round?.peekEnds && now >= room.round.peekEnds) { room.round.peekEnds = 0; changed = true; }
  return changed;
}

/** When something next happens by itself, or null. */
export function nextAlarm(room) {
  const t = [room.endsAt, room.round?.peekEnds].filter(Boolean);
  return t.length ? Math.min(...t) : null;
}

const memoMs = (room) => (room.settings.memo === 'free' ? FREE_MS : MEMO_MS);
function start(room, now, rng, not = null, same = null) {
  const { mode, level, dish } = room.settings;
  const all = readyFor(mode).map((d) => d.id), other = all.filter((id) => id !== not), pool = other.length ? other : all, fresh = pool.filter((id) => !room.recent.includes(id));
  const id = same ?? dish ?? shuffle(fresh.length ? fresh : pool, rng)[0];
  room.recent = [id, ...room.recent.filter((x) => x !== id)].slice(0, 7);
  const { task, answer } = makeRound(id, level, rng);
  room.n++; room.held = false;
  room.round = { task, answer, work: newWork(task), seq: 0, peeks: 0, peekEnds: 0, peekLeft: 0, result: null };
  enter(room, 'memo', memoMs(room), now);
}

/**
 * One message from a player. Returns what to send:
 * 'view' = new state for both, {ack, act} = a cooking step, 'sync' = the sender is out of step, null = nothing.
 */
/** Stirring that does not count: written out anew for the other player to see, or null when it is not the cook's or makes no sense. */
export function stirring(room, seat, msg) {
  if (msg?.t !== 'stir' || room.phase !== 'cook' || room.endsAt === null || seat === room.holder || msg.n !== room.n || !Number.isInteger(msg.at) || msg.at < 0 || msg.at > 20) return null;
  const out = { t: 'stir', n: msg.n, at: msg.at };
  if (msg.mode === 'stir' || msg.mode === 'toss') return { ...out, mode: msg.mode };
  if (!Array.isArray(msg.to) || !msg.to.length || msg.to.length > 16) return null;
  const near = (v, a, b) => Math.min(b, Math.max(a, v)), to = msg.to.map((p) => (Array.isArray(p) && [0, 1, 2].every((i) => Number.isFinite(p[i])) ? [near(p[0], -3, 3), near(p[1], -3, 3), near(p[2], 0, 0.5)] : null));
  return to.includes(null) ? null : { ...out, to };
}
export function handle(room, seat, msg, now, rng = Math.random) {
  if (!msg || typeof msg !== 'object') return null;
  const ticked = tick(room, now), idle = room.phase === 'lobby' || room.phase === 'result', r = room.round;
  const out = (x) => (ticked ? 'view' : x);
  room.touched = now;
  switch (msg.t) {
    case 'set': {
      const s = room.settings; let turned = false;
      // these two may be turned in the middle of a round
      if (typeof msg.burn === 'boolean') { s.burn = msg.burn; turned = true; }
      if ((msg.cook === 'timed' || msg.cook === 'free') && msg.cook !== (s.cook ?? 'timed')) {
        s.cook = msg.cook; turned = true;
        if (room.phase === 'cook') enter(room, 'cook', cookMs(room), now);
      }
      if (!idle) return out(turned ? 'view' : null);
      if (Object.hasOwn(MODES, msg.mode ?? '')) { s.mode = msg.mode; if (s.dish && !dishesFor(s.mode).some((d) => d.id === s.dish)) s.dish = null; }
      if (LEVELS[msg.level] && Number.isInteger(msg.level)) s.level = msg.level;
      if (msg.dish === null || (typeof msg.dish === 'string' && dishById(msg.dish))) s.dish = msg.dish;
      if (msg.memo === 'timed' || msg.memo === 'free') s.memo = msg.memo;
      if (msg.holder === 0 || msg.holder === 1) room.holder = msg.holder;
      return 'view';
    }
    case 'name': { const name = cleanName(msg.name); if (!name) return out(null); room.seats[seat].name = name; return 'view'; }
    case 'start': // `n` makes a second tap, or both players tapping at once, harmless
      if (!idle || msg.n !== room.n || !bothOnline(room)) return out(null);
      if (room.phase === 'result') { room.holder = 1 - room.holder; room.settings.dish = null; }
      start(room, now, rng); return 'view';
    case 'pause': // either player stops the game, and either one lets it go on
      if (!PLAYING.includes(room.phase) || msg.n !== room.n || typeof msg.on !== 'boolean' || msg.on === !!room.held) return out(null);
      room.held = msg.on; syncClock(room, now); return 'view';
    case 'restart': // the same dish from the beginning, with the same person telling and new amounts to remember
      if (!PLAYING.includes(room.phase) || msg.n !== room.n || !bothOnline(room)) return out(null);
      start(room, now, rng, null, r.task.dish); return 'view';
    case 'skip': { // another dish at once, with the same person telling
      if (!PLAYING.includes(room.phase) || msg.n !== room.n || !bothOnline(room)) return out(null);
      const { settings } = room, pool = readyFor(settings.mode).map((d) => d.id), id = msg.dish ?? null;
      if (id !== null && !pool.includes(id)) return out(null);
      settings.dish = id; start(room, now, rng, r.task.dish); return 'view';
    }
    case 'lobby':
      if (msg.n !== room.n || room.phase === 'lobby') return out(null);
      if (room.phase === 'result') room.holder = 1 - room.holder;
      room.phase = 'lobby'; room.held = false; room.endsAt = room.left = null; room.round = null; return 'view';
    case 'ready':
      if (room.phase !== 'memo' || seat !== room.holder || room.endsAt === null) return out(null);
      enter(room, 'cook', cookMs(room), now); return 'view';
    case 'peek':
      if (room.phase !== 'cook' || seat !== room.holder || room.endsAt === null || r.peeks >= PEEKS || r.peekEnds) return out(null);
      r.peeks++; r.peekEnds = now + PEEK_MS; return 'view';
    case 'act':
      if (room.phase !== 'cook' || seat === room.holder || msg.n !== room.n) return out('sync');
      if (msg.seq <= r.seq) return out({ ack: r.seq });
      if (msg.seq !== r.seq + 1 || !apply(r.task, r.work, msg.a)) return out('sync');
      r.seq = msg.seq;
      if (finished(r.task, r.work)) { finishRound(room, now); return 'view'; }
      return out({ ack: r.seq, act: msg.a });
  }
  return out(null);
}

/** Everything this seat may know. The cook gets no recipe before the result. */
export function view(room, seat, now) {
  const r = room.round, paused = PLAYING.includes(room.phase) && room.endsAt === null;
  const v = {
    code: room.code, seat, phase: room.phase, n: room.n, holder: room.holder, settings: room.settings, history: room.history, paused,
    players: room.seats.map((s) => s && { name: s.name, online: s.online }),
    left: room.endsAt === null ? room.left : Math.max(0, room.endsAt - now),
  };
  if ((room.phase === 'memo' && room.settings.memo === 'free') || (room.phase === 'cook' && room.settings.cook === 'free')) v.free = true; // take as long as you like
  if (paused && room.held) v.held = true;
  if (!r) return v;
  v.dish = r.task.dish; v.level = r.task.level; v.peeks = r.peeks;
  if (room.phase === 'cook' || room.phase === 'result' || (room.phase === 'memo' && seat !== room.holder)) { v.task = r.task; v.work = r.work; v.seq = r.seq; } // the cook stands at the first step while the other one reads
  if (room.phase === 'result') { v.result = r.result; v.task = r.task; }
  if (seat === room.holder && !paused && (room.phase === 'memo' || (room.phase === 'cook' && r.peekEnds > now))) {
    v.recipe = { task: r.task, answer: r.answer };
    if (room.phase === 'cook') v.peekLeft = r.peekEnds - now;
  }
  return v;
}
