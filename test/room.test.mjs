import test from 'node:test';
import assert from 'node:assert/strict';
import { newRoom, join, setOnline, handle, stirring, tick, nextAlarm, view } from '../public/js/room.js';
import { cookTime } from '../public/js/rules.js';
import { READY } from '../public/js/dishes.js';
import { rng, perfect } from './rules.test.mjs';

const cookMs = (r) => cookTime(r.round.task); // dishes differ, and which one is drawn changes as dishes are added

const A = { token: 'aaaaaaaa', name: 'เอ' }, B = { token: 'bbbbbbbb', name: 'บี' };
function playing(phase = 'cook') {
  const r = newRoom('1234', 0), g = rng(9); join(r, A, 0); join(r, B, 0);
  handle(r, 0, { t: 'set', level: 2 }, 0); assert.equal(handle(r, 0, { t: 'start', n: 0 }, 0, g), 'view');
  if (phase === 'cook') tick(r, 40000);
  assert.equal(r.phase, phase); return r;
}

test('two seats, takeover of an offline one, no third player', () => {
  const r = newRoom('1', 0);
  assert.equal(join(r, A, 0), 0); assert.equal(join(r, A, 0), 0); assert.equal(join(r, B, 0), 1);
  assert.equal(join(r, { token: 'cccccccc' }, 0), -1); assert.equal(join(r, { token: 5 }, 0), -1);
  setOnline(r, 0, false, 5); setOnline(r, 1, false, 5);
  assert.equal(join(r, { token: 'dddddddd', was: B.token }, 6), 1); assert.equal(r.seats[1].name, 'บี');
});

test('start needs both, once', () => {
  const r = newRoom('1', 0); join(r, A, 0); assert.equal(handle(r, 0, { t: 'start', n: 0 }, 0), null);
  join(r, B, 0); assert.equal(handle(r, 0, { t: 'start', n: 0 }, 0), 'view'); assert.equal(handle(r, 1, { t: 'start', n: 0 }, 1), null); assert.equal(r.n, 1);
});

test('phases move by time, one alarm at a time', () => {
  const r = playing('memo'); assert.equal(r.phase, 'memo'); assert.equal(nextAlarm(r), 40000);
  tick(r, 40000); assert.equal(nextAlarm(r), 40000 + cookMs(r));
  tick(r, 40000 + cookMs(r)); assert.equal(r.phase, 'result'); assert.equal(nextAlarm(r), null);
  const late = playing('memo'); tick(late, 9e6); assert.equal(late.phase, 'result');
});

test('the cook never sees the recipe before the result', () => {
  for (const p of ['memo', 'cook']) {
    const r = playing(p); if (p === 'cook') handle(r, 0, { t: 'peek' }, 45000);
    const v = view(r, 1, 45001); assert.ok(!('recipe' in v) && !('answer' in v) && !('result' in v)); assert.ok(!JSON.stringify(v).includes('facts'));
  }
  const m = playing('memo'); assert.ok(view(m, 0, 5000).recipe); { // the cook waits at the first step: told what will be asked, never the answer, and nothing done now counts
    const w = view(m, 1, 5000); assert.ok(w.task && w.work); for (const k of ['recipe', 'answer']) assert.ok(!(k in w), k); assert.ok(!view(m, 0, 5000).task);
    const was = JSON.stringify(m.round); handle(m, 1, { t: 'act', n: m.n, seq: 1, a: { k: 'done', at: 0 } }, 5000); assert.equal(JSON.stringify(m.round), was);
  }
  const c = playing('cook'); assert.ok(!view(c, 0, 45000).recipe);
});

test('two peeks, 5 s each, holder only, hidden while paused', () => {
  const r = playing(); let t = 50000;
  assert.equal(handle(r, 1, { t: 'peek' }, t), null);
  assert.equal(handle(r, 0, { t: 'peek' }, t), 'view'); assert.equal(handle(r, 0, { t: 'peek' }, t + 100), null);
  assert.ok(view(r, 0, t + 4999).recipe);
  setOnline(r, 1, false, t + 2000); assert.ok(!view(r, 0, t + 2001).recipe);
  setOnline(r, 1, true, t + 80000); assert.equal(view(r, 0, t + 80000).peekLeft, 3000);
  assert.ok(tick(r, t + 83000)); assert.ok(!view(r, 0, t + 83000).recipe);
  handle(r, 0, { t: 'peek' }, t + 84000); tick(r, t + 90000); assert.equal(handle(r, 0, { t: 'peek' }, t + 91000), null); assert.equal(r.round.peeks, 2);
});

test('the clock stops while somebody is away', () => {
  const r = playing(); setOnline(r, 0, false, 50000); assert.equal(view(r, 1, 119999).left, cookMs(r) - 10000); assert.ok(view(r, 1, 119999).paused);
  assert.equal(tick(r, 1e7), false); setOnline(r, 0, true, 1e6); assert.equal(nextAlarm(r), 1e6 + cookMs(r) - 10000);
});

test('either player stops the game and lets it go on; starting over keeps the dish and the teller', () => {
  const r = playing(), n = r.n, dish = r.round.task.dish, t = 54000, left = view(r, 1, t).left;
  assert.equal(handle(r, 1, { t: 'pause', n: n + 1, on: true }, t), null); assert.equal(handle(r, 1, { t: 'pause', n, on: false }, t), null);
  handle(r, r.holder, { t: 'peek' }, t); assert.equal(handle(r, 1, { t: 'pause', n, on: true }, t + 1000), 'view'); assert.equal(handle(r, 0, { t: 'pause', n, on: true }, t + 1000), null);
  for (const s of [0, 1]) { const v = view(r, s, 9e5); assert.ok(v.held && v.paused && !v.recipe); assert.equal(v.left, left - 1000); }
  assert.equal(tick(r, 1e7), false); assert.equal(nextAlarm(r), null);
  setOnline(r, 0, false, 1e6); setOnline(r, 0, true, 1.1e6); assert.ok(view(r, 0, 1.1e6).held); // coming back does not press play
  assert.equal(handle(r, 0, { t: 'pause', n, on: false }, 2e6), 'view'); assert.equal(view(r, 1, 2e6).left, left - 1000); assert.equal(view(r, r.holder, 2e6).peekLeft, 4000); assert.ok(!view(r, 0, 2e6).held);
  const { holder } = r; handle(r, 1, { t: 'pause', n, on: true }, 2e6); assert.equal(handle(r, 1, { t: 'restart', n }, 2e6), 'view');
  assert.deepEqual([r.phase, r.round.task.dish, r.holder, r.n, view(r, 0, 2e6).paused, r.history.length], ['memo', dish, holder, n + 1, false, 0]);
  assert.equal(handle(r, 1, { t: 'restart', n }, 2e6), null); // a second tap
});

test('steps are applied once and in order; a full round scores and swaps', () => {
  const r = playing(), acts = perfect(r.round.task, r.round.answer), n = r.n;
  assert.equal(handle(r, 0, { t: 'act', n, seq: 1, a: acts[0] }, 45000), 'sync');
  assert.deepEqual(handle(r, 1, { t: 'act', n, seq: 1, a: acts[0] }, 45000), { ack: 1, act: acts[0] });
  assert.deepEqual(handle(r, 1, { t: 'act', n, seq: 1, a: acts[0] }, 45000), { ack: 1 });
  assert.equal(handle(r, 1, { t: 'act', n, seq: 3, a: acts[1] }, 45000), 'sync');
  assert.equal(handle(r, 1, { t: 'act', n, seq: 2, a: { k: 'nope' } }, 45000), 'sync');
  acts.slice(1).forEach((a, i) => handle(r, 1, { t: 'act', n, seq: i + 2, a }, 46000));
  assert.equal(r.phase, 'result'); assert.equal(r.round.result.total, 100); assert.equal(r.history.length, 1);
  assert.equal(handle(r, 1, { t: 'start', n }, 50000), 'view'); assert.equal(r.holder, 1); assert.notEqual(r.recent[0], r.recent[1]);
});

test('time that ran out before a late step ends the round', () => { const r = playing(); assert.equal(handle(r, 1, { t: 'act', n: 1, seq: 1, a: {} }, 300000), 'view'); assert.equal(r.phase, 'result'); });
test('settings are checked', () => {
  const r = newRoom('1', 0); join(r, { ...A, name: '<b>' + 'x'.repeat(50) }, 0); assert.equal(r.seats[0].name.length, 14);
  handle(r, 0, { t: 'set', mode: 'constructor', level: 9, dish: 'zzz', holder: 7 }, 0); assert.deepEqual(r.settings, { mode: 'th', level: 0, dish: null, memo: 'timed', cook: 'timed', burn: false });
  handle(r, 0, { t: 'set', dish: 'krapao' }, 0); handle(r, 0, { t: 'set', mode: 'world' }, 0); assert.equal(r.settings.dish, null);
});

test('memorising can be free: it waits for the holder, also through a break', () => {
  const r = newRoom('1', 0), g = rng(9); join(r, A, 0); join(r, B, 0);
  assert.ok(handle(r, 1, { t: 'set', memo: 'free' }, 0)); assert.equal(r.settings.memo, 'free');
  handle(r, 0, { t: 'set', memo: 'slow' }, 0); assert.equal(r.settings.memo, 'free');
  handle(r, 0, { t: 'start', n: 0 }, 0, g); tick(r, 4000); tick(r, 600000); assert.equal(r.phase, 'memo');
  assert.equal(view(r, 0, 600000).free, true); assert.ok(view(r, 0, 600000).recipe);
  setOnline(r, 0, false, 600000); setOnline(r, 0, true, 660000); assert.equal(r.phase, 'memo');
  handle(r, 1, { t: 'ready' }, 660001); assert.equal(r.phase, 'memo');
  handle(r, 0, { t: 'ready' }, 660002); assert.equal(r.phase, 'cook'); assert.equal(view(r, 1, 660002).free, undefined);
});

const both = (extra = {}) => { const r = newRoom('1', 0); join(r, A, 0); join(r, B, 0); Object.assign(r.settings, extra); return r; };
const toCook = (r, now) => { handle(r, 0, { t: 'start', n: r.n }, now, rng(9)); tick(r, now + 4000); };

test('cooking can be free too, whichever way it is reached', () => {
  const a = both({ cook: 'free' }); toCook(a, 0); tick(a, 44000); assert.equal(a.phase, 'cook'); assert.equal(view(a, 0, 44000).free, true);
  tick(a, 44000 + 900000); assert.equal(a.phase, 'cook'); // long after a timed round would have ended
  const b = both({ cook: 'free' }); toCook(b, 0); handle(b, b.holder, { t: 'ready' }, 5000); assert.equal(b.left > 3000000, true);
  assert.equal(nextAlarm(b), b.endsAt);
});

test('free cooking and burning can be turned in the middle of a round, also while the clock is stopped; the rest cannot', () => {
  const r = both(); toCook(r, 0); handle(r, r.holder, { t: 'ready' }, 5000);
  assert.equal(handle(r, 0, { t: 'set', cook: 'free' }, 100000), 'view'); assert.ok(r.endsAt > 3000000); assert.equal(view(r, 1, 100000).free, true);
  assert.equal(handle(r, 1, { t: 'set', cook: 'timed', level: 2 }, 900000), 'view'); assert.equal(r.endsAt, 900000 + cookMs(r)); assert.equal(r.settings.level, 0);
  assert.equal(handle(r, 1, { t: 'set', cook: 'timed' }, 950000), null); assert.equal(r.endsAt, 900000 + cookMs(r)); // no fresh time for asking twice
  setOnline(r, 0, false, 960000); handle(r, 1, { t: 'set', cook: 'free' }, 970000); assert.equal(r.endsAt, null); assert.ok(r.left > 3000000);
  setOnline(r, 0, true, 980000); assert.equal(r.endsAt, 980000 + 3600000);
  handle(r, 0, { t: 'set', burn: true }, 990000); assert.equal(r.settings.burn, true); handle(r, 0, { t: 'set', burn: 'no' }, 990000); assert.equal(r.settings.burn, true);
});

test('a room from before these settings still plays', () => {
  const r = both(); delete r.settings.cook; delete r.settings.burn; toCook(r, 0); handle(r, r.holder, { t: 'ready' }, 5000);
  assert.equal(r.endsAt, 5000 + cookMs(r)); assert.equal(view(r, 0, 5000).free, undefined); assert.equal(handle(r, 0, { t: 'set', cook: 'timed' }, 9000), null); assert.equal(r.endsAt, 5000 + cookMs(r));
});

test('skipping goes to another dish at once and keeps the parts', () => {
  const r = both({ dish: 'khao_pad' }); assert.equal(handle(r, 0, { t: 'skip', n: 0, dish: 'somtam' }, 0), null); // nothing to skip
  toCook(r, 0); const { holder } = r;
  assert.equal(handle(r, 0, { t: 'skip', n: 0, dish: 'somtam' }, 5000), null); assert.equal(handle(r, 0, { t: 'skip', n: 1, dish: 'padseeew' }, 5000), null); assert.equal(r.n, 1);
  assert.equal(handle(r, 1, { t: 'skip', n: 1, dish: 'somtam' }, 5000), 'view'); assert.deepEqual([r.n, r.phase, r.round.task.dish, r.holder, r.round.seq], [2, 'memo', 'somtam', holder, 0]);
  assert.equal(handle(r, 0, { t: 'skip', n: 1, dish: null }, 5001), null); // the other one tapped at the same moment
  assert.equal(handle(r, 0, { t: 'skip', n: 2, dish: null }, 6000), 'view'); assert.ok(READY.includes(r.round.task.dish) && r.round.task.dish !== 'somtam', r.round.task.dish); assert.equal(r.history.length, 0);
  setOnline(r, 1, false, 7000); assert.equal(handle(r, 0, { t: 'skip', n: 3, dish: null }, 7000), null);
});

test('the stirring is passed on to the holder only as far as it makes sense', () => {
  const r = playing(), cook = 1 - r.holder, m = { t: 'stir', n: r.n, at: 1, to: [[0.5, -9, 0.1], [1, 1, 7]], extra: 'x' };
  assert.deepEqual(stirring(r, cook, m), { t: 'stir', n: r.n, at: 1, to: [[0.5, -3, 0.1], [1, 1, 0.5]] });
  assert.deepEqual(stirring(r, cook, { ...m, mode: 'toss' }), { t: 'stir', n: r.n, at: 1, mode: 'toss' });
  for (const bad of [{ ...m, n: 9 }, { ...m, at: 'x' }, { ...m, to: [] }, { ...m, to: [[1, NaN, 0]] }, { ...m, to: [[1, '2', 0]] }, { ...m, to: Array(17).fill([0, 0, 0]) }, { ...m, to: 'abc' }, null]) assert.equal(stirring(r, cook, bad), null);
  assert.equal(stirring(r, r.holder, m), null); assert.equal(stirring(playing('memo'), cook, m), null);
});
