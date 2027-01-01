import { perfect } from './perfect.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { DISHES, DONE, STEAK_DONE, doneOf, donenessOf, STEAK_SAUCES, steakSauceOf, HIDDEN, ITEMS, SAUCES, SPOONS, VERBS } from '../public/js/dishes.js';
import { LEVELS, COOK_MS, MOST, cookTime, missing, inTray, makeRound, newWork, apply, ready, finished, score, describe, resolve, evenness, placeCut, cutSpot, SAWN, PREP, CROSS, WIDE, chops, chopScale, DRAWN, THIN, charring, burnOf, steakOf } from '../public/js/rules.js';

export function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Every action a cook who knows the recipe would do. */
export { perfect };

test('dish data only uses things that exist', () => {
  assert.equal(new Set(DISHES.map((d) => d.id)).size, DISHES.length);
  assert.ok(DISHES.filter((d) => d.mode === 'th').length >= 14 && DISHES.filter((d) => d.mode === 'world').length >= 10);
  for (const d of DISHES) {
    const item = (r) => assert.ok(r[0] === '@' ? d.slots[r.slice(1)] : ITEMS[r], `${d.id}: ${r}`);
    for (const [, ...o] of Object.values(d.slots)) o.forEach(item);
    for (const [k, ...a] of d.steps) {
      if (k === 'chop') item(a[0]);
      if (k === 'cook') { a[1].forEach(item); assert.equal(new Set(a[1]).size, a[1].length); }
      if (k === 'season') a[1].forEach((s) => assert.ok(SAUCES[s], s));
      if (k === 'plate') a.forEach(item);
      if (k === 'pick') a.forEach((s) => assert.ok(d.slots[s], s));
    }
  }
});

test('every dish at every level can reach 100, and everything on the card is up to the cook', () => {
  for (const d of DISHES) for (const level of [0, 1, 2]) for (let seed = 1; seed <= 25; seed++) {
    const { task, answer } = makeRound(d.id, level, rng(seed)), work = newWork(task);
    assert.deepEqual(task.given, {}); assert.ok(answer.facts.every((f) => f.secret)); assert.ok(task.steps.every((s) => !('preset' in s)));
    const shelves = task.steps.flatMap((s) => [...(s.bottles ?? []), ...(s.sauces ?? []).flatMap((g) => g.bottles)]);
    for (const f of answer.facts) if (f.key.startsWith('sauce:')) assert.ok(shelves.includes(f.key.slice(6)), `${d.id} ${f.key}`);
    for (const a of perfect(task, answer)) assert.ok(apply(task, work, a), `${d.id} ${JSON.stringify(a)}`);
    assert.ok(finished(task, work));
    const r = score(task, answer, work, { left: COOK_MS / 2 });
    assert.equal(r.total, 100, `${d.id} ${JSON.stringify(r.parts)}`);
    assert.equal(r.stars, 3);
    for (const l of r.lines) { const t = describe(task, work.picks, l.key); assert.ok(!`${t.title}${t.say(l.want)}`.includes('?'), l.key); }
  }
});

test('the task never holds a secret value', () => {
  for (const d of DISHES) for (let seed = 1; seed <= 20; seed++) {
    const { task, answer } = makeRound(d.id, 2, rng(seed));
    const secret = answer.facts.filter((f) => f.secret).map((f) => f.key), auto = (k) => /^slot:|^sauce:|:heat$/.test(k);
    for (const f of answer.facts) assert.equal(f.key in task.given, !f.secret && auto(f.key), f.key);
    assert.deepEqual([...task.ask].sort(), secret.sort());
    for (const s of task.steps) if (s.kind === 'cook') assert.ok(!(s.heat && 'preset' in s));
    assert.deepEqual(Object.keys(task).sort(), ['ask', 'dish', 'given', 'level', 'steps', 'sweep']);
    for (const s of task.steps) for (const k of Object.keys(s)) assert.ok(['kind', 'qty', 'slots', 'slot', 'item', 'key', 'vessel', 'verb', 'items', 'order', 'count', 'heat', 'bottles', 'title', 'preset', 'only', 'oil', 'eggs', 'sauces', 'on', 'crush', 'cooked', 'hot', 'side', 'stays'].includes(k), k);
    for (const s of task.steps) if (s.kind === 'cook') for (const k of ['order', 'count', 'heat', 'eggs', 'hot', 'side']) if (s[k]) assert.match(s[k], /^\d+:/);
  }
});

test('each thing on the plate has its own round of choosing, and no round gives another away', () => {
  for (const d of DISHES) for (let level = 0; level < LEVELS.length; level++) for (let seed = 1; seed <= 20; seed++) {
    const { task, answer } = makeRound(d.id, level, rng(seed)), rounds = task.steps.filter((s) => s.kind === 'plate').map((s) => s.slot), all = rounds.flatMap((s) => s.opts);
    assert.equal(rounds.length, 1 + (d.more?.length ?? 0), d.id);
    assert.equal(new Set(all).size, all.length, `${d.id}: ${all}`); // nothing is offered twice, so a right one never shows as a wrong one
    for (const s of rounds) { assert.ok(s.opts.includes(answer[s.key]), d.id); assert.ok(task.ask.includes(s.key)); if (d.more) assert.equal(s.opts.length, LEVELS[level].options, d.id); for (const id of s.opts) assert.ok(ITEMS[id] && !(d.more && HIDDEN.has(id)), id); }
  }
});
test('the position of the right option gives nothing away', () => {
  const at = [0, 0, 0, 0, 0];
  for (let seed = 1; seed <= 2000; seed++) { const { task, answer } = makeRound('krapao', 2, rng(seed)); const s = task.steps.find((x) => x.kind === 'plate').slot; at[s.opts.indexOf(answer.garnish)]++; }
  for (const n of at) assert.ok(n > 320 && n < 480, at.join());
});

test('mistakes cost points', () => {
  const { task, answer } = makeRound('krapao', 2, rng(7));
  const run = (edit) => { const w = newWork(task); for (const a of edit(perfect(task, answer))) apply(task, w, a); return score(task, answer, w, { left: COOK_MS / 2 }); };
  const best = run((a) => a).total;
  const decoy = task.steps.flatMap((s) => s.sauces ?? []).flatMap((g) => g.bottles).find((id) => !(`sauce:${id}` in answer));
  const i = perfect(task, answer).findIndex((a) => a.k === 'spoon');
  const withDecoy = run((a) => a.toSpliced(i, 0, { k: 'spoon', id: decoy }));
  assert.ok(withDecoy.total < best); assert.deepEqual(withDecoy.extra, [{ id: decoy, n: 1 }]);
  assert.ok(run((a) => a.filter((x) => x.k !== 'spoon')).total < best);
  assert.equal(score(task, answer, newWork(task), {}).stars, 0);
  const w = newWork(task); for (const a of perfect(task, answer)) apply(task, w, a);
  assert.equal(score(task, answer, w, { left: COOK_MS, peeks: 2 }).total, 88);
});

test('illegal actions change nothing', () => {
  const { task } = makeRound('khao_pad', 0, rng(3)), w = newWork(task), before = JSON.stringify(w);
  for (const a of [null, 5, {}, { k: 'done', at: 0 }, { k: 'done', at: 5 }, { k: 'cut', at: 0.5 }, { k: 'pick', slot: '__proto__', id: 'x' }, { k: 'pick', slot: 'garnish', id: 'lime' }, { k: 'spoon', id: 'fish' }, { k: 'heat', v: 9 }, { k: 'time', s: NaN }]) assert.equal(apply(task, w, a), false);
  assert.equal(JSON.stringify(w), before);
  assert.equal(ready(task, w), false);
});

test('fire, then oil, then food, then stirring', () => {
  const { task, answer } = makeRound('khao_pad', 2, rng(3)), w = newWork(task), at = task.steps.findIndex((s) => s.kind === 'cook'), s = task.steps[at];
  for (const a of perfect(task, answer)) { if (w.at === at) break; apply(task, w, a); }
  const st = () => w.st[at], fire = { k: 'heat', v: s.heat ? 1 : s.preset };
  assert.equal(missing(s, st()), 'fire');
  assert.equal(apply(task, w, { k: 'count' }), false);
  assert.equal(apply(task, w, { k: 'egg', q: 1 }), false); assert.equal(apply(task, w, { k: 'add', ref: s.items.find((r) => inTray(s, r)) }), false);
  assert.ok(apply(task, w, fire)); assert.equal(missing(s, st()), 'oil');
  assert.ok(apply(task, w, { k: 'oil' })); assert.equal(apply(task, w, { k: 'oil' }), false); assert.equal(missing(s, st()), 'food');
  assert.equal(apply(task, w, { k: 'add', ref: 'egg' }), false); // cracked, not added
  assert.ok(apply(task, w, { k: 'egg', q: 0.4 })); assert.ok(st().added.includes('egg'));
  for (const r of s.items) if (inTray(s, r)) apply(task, w, { k: 'add', ref: r });
  assert.equal(missing(s, st()), 'food'); assert.equal(apply(task, w, { k: 'count' }), false); // the sauce has its place in the order
  for (const g of s.sauces) assert.ok(apply(task, w, { k: 'spoon', id: g.bottles[0] }));
  assert.equal(missing(s, st()), ''); assert.equal(ready(task, w), false);
  assert.ok(apply(task, w, { k: 'count' })); assert.ok(ready(task, w));
});

test('stirring a wok is free, only a toss counts; a bowl is stirred', () => {
  const at = (id, verb) => { const { task, answer } = makeRound(id, 2, rng(3)), w = newWork(task), i = task.steps.findIndex((s) => s.kind === 'cook' && s.verb === verb); for (const a of perfect(task, answer)) { if (w.at === i && a.k === 'count') break; apply(task, w, a); } assert.equal(missing(task.steps[i], w.st[i]), ''); return { task, w, n: () => w.st[i].count }; };
  const wok = at('khao_pad', 'toss'), bowl = at('pancake', 'stir');
  assert.equal(apply(wok.task, wok.w, { k: 'count', mode: 'stir' }), false); assert.equal(wok.n(), 0);
  assert.ok(apply(wok.task, wok.w, { k: 'count', mode: 'toss' })); assert.equal(wok.n(), 1);
  assert.ok(apply(bowl.task, bowl.w, { k: 'count', mode: 'stir' })); assert.equal(bowl.n(), 1);
});

test('a sauce that may go in at any time is still needed', () => {
  const { task, answer } = makeRound('taco', 2, rng(3)), at = task.steps.findIndex((s) => s.kind === 'cook'), s = task.steps[at], w = newWork(task);
  for (const a of perfect(task, answer)) { if (w.at === at) break; apply(task, w, a); }
  apply(task, w, { k: 'heat', v: s.heat ? 1 : s.preset }); apply(task, w, { k: 'oil' });
  for (const r of s.items) if (inTray(s, r)) apply(task, w, { k: 'add', ref: r });
  assert.equal(missing(s, w.st[at]), ''); assert.ok(apply(task, w, { k: 'count' })); assert.equal(ready(task, w), false); // nothing is seasoned yet
  for (const g of s.sauces) assert.ok(apply(task, w, { k: 'spoon', id: g.bottles[0] }));
  assert.ok(ready(task, w));
});

test('a step that waits for a sauce can always go on, even with a wrong bottle', () => {
  for (const d of DISHES) for (const level of [0, 1, 2]) for (let seed = 1; seed <= 20; seed++) for (const s of makeRound(d.id, level, rng(seed)).task.steps) for (const g of s.sauces ?? []) if (g.ref) {
    assert.ok(g.bottles.length > 0, d.id);
    const task = { dish: d.id, steps: [s], given: {} }, w = newWork(task);
    if (s.heat) apply(task, w, { k: 'heat', v: 1 }); else if ('preset' in s) apply(task, w, { k: 'heat', v: s.preset });
    if (s.oil) apply(task, w, { k: 'oil' });
    assert.ok(apply(task, w, { k: 'spoon', id: g.bottles.at(-1) })); assert.ok(w.st[0].added.includes(g.ref));
  }
});

test('reset clears the station', () => {
  const { task, answer } = makeRound('tomyum', 2, rng(5)), w = newWork(task);
  for (const a of perfect(task, answer).filter((x) => x.k !== 'done').slice(0, 1)) apply(task, w, a);
  assert.ok(apply(task, w, { k: 'reset', at: 0 }));
  assert.deepEqual(w, newWork(task));
});

test('a cooked steak comes off in thin even slices, wherever the blade is', () => {
  const { task } = makeRound('steak', 2, rng(3)), at = task.steps.findIndex((s) => s.cooked), w = newWork(task), st = w.st[at]; w.at = at;
  for (const x of [0.5, 0.2, 0.9, 0.5]) assert.ok(apply(task, w, { k: 'cut', at: x }));
  assert.equal(st.cuts.length, 4); const e = [...st.cuts, 1]; for (let i = 1; i < e.length; i++) assert.ok(Math.abs(e[i] - e[i - 1] - 1 / 15) < 1e-9);
  for (let i = 0; i < 30; i++) assert.ok(apply(task, w, { k: 'cut', at: 0.5 })); assert.equal(st.cuts.length, 14); assert.ok(st.cuts[0] > 0.06);
});
test('even cuts beat uneven cuts', () => { assert.equal(evenness([0.25, 0.5, 0.75]), 1); assert.ok(evenness([0.1, 0.2, 0.3]) < 0.4); });
test('slot references follow what the cook picked', () => { const { task } = makeRound('krapao', 2, rng(1)); task.given = {}; assert.equal(resolve(task, { 'slot:meat': 'tofu' }, '@meat'), 'tofu'); });

// ---- The recipes make sense ----
const steps = (d, kind) => d.steps.filter(([k]) => k === kind);
/** The bottles of every sauce of a dish: by the stove, and in a step of their own. */
const groups = (d) => [...steps(d, 'season').map(([, title, ids]) => ({ title, ids })), ...steps(d, 'cook').flatMap((s) => s[6].sauces)];

test('everything that is picked, chopped, cracked or mixed is used later', () => {
  const makes = { mortar: ['pounded', 'satay_paste', 'sour_paste'] };
  for (const d of DISHES) {
    const usedAfter = (i, ref) => d.steps.slice(i + 1).some(([k, , add]) => k === 'cook' && add.includes(ref)) || d.fresh?.includes(ref);
    d.steps.forEach(([k, ...a], i) => {
      if (k === 'pick') for (const s of a) assert.ok(usedAfter(i, `@${s}`), `${d.id} @${s}`);
      if (k === 'chop' && !a[1]?.cooked) assert.ok(usedAfter(i, a[0]), `${d.id} ${a[0]}`);
      if (k === 'cook' && a[0] === 'mortar' && d.id !== 'somtam') assert.ok(makes.mortar.some((p) => usedAfter(i, p)), `${d.id} pounded`);
    });
    assert.deepEqual((steps(d, 'pick')[0] ?? ['pick']).slice(1).sort(), Object.keys(d.slots).sort(), d.id);
    for (const [, , add, , , , { swap }] of steps(d, 'cook')) for (const x of swap) assert.ok(add.includes(x), `${d.id} ${x}`);
    for (const x of d.fresh ?? []) assert.ok(x[0] === '@' ? d.slots[x.slice(1)] : ITEMS[x], x);
    const groupIds = (g) => (g.pick ? [...new Set(g.pick.flatMap((v) => v.ids))] : g.ids);
    const sauces = groups(d).flatMap(groupIds);
    for (const [, , add, , , , { eggs, sauces: gs }] of steps(d, 'cook')) { if (eggs) assert.ok(add.includes('egg'), d.id); for (const g of gs) if (g.ref) assert.ok(add.includes(g.ref), `${d.id} ${g.ref}`); }
    assert.equal(new Set(sauces).size, sauces.length, d.id);
    for (const x of [...Object.keys(d.spoons ?? {}), ...(d.avoid ?? [])]) assert.ok(SAUCES[x], x);
    for (const x of d.avoid ?? []) assert.ok(!sauces.includes(x), `${d.id} ${x}`);
    for (const o of [...Object.values(d.slots).flatMap(([, ...o]) => o), ...d.steps.at(-1).slice(1)]) assert.ok(!HIDDEN.has(o) || o === 'butter', o);
  }
  assert.deepEqual(Object.keys(SPOONS).sort(), Object.keys(SAUCES).sort());
});

test('wrong bottles come from the same kitchen', () => {
  for (const d of DISHES.filter((x) => x.decoys)) {
    const own = groups(d).flatMap((g) => (g.pick ? [...new Set(g.pick.flatMap((v) => v.ids))] : g.ids));
    for (const x of d.decoys) assert.ok(SAUCES[x] && !own.includes(x) && !d.avoid?.includes(x), `${d.id} ${x}`);
    assert.ok(new Set(d.decoys).size >= groups(d).length * LEVELS.at(-1).decoys, d.id);
    for (let seed = 1; seed <= 60; seed++) for (const s of makeRound(d.id, 2, rng(seed)).task.steps) for (const g of [...(s.bottles ? [s] : []), ...(s.sauces ?? [])]) for (const id of g.bottles) assert.ok(own.includes(id) || d.decoys.includes(id), `${d.id} ${id}`);
  }
});

test('som tam is made in the real order', () => {
  const d = DISHES.find((x) => x.id === 'somtam');
  assert.deepEqual(steps(d, 'cook').map((s) => s[2]), [['garlic', 'chili'], ['dried_shrimp'], ['tomato'], ['papaya'], ['peanut']]);
  assert.deepEqual(steps(d, 'cook').map((s) => s[6].sauces.flatMap((g) => g.ids)), [[], [], ['palm', 'fish', 'pla_ra', 'lime_juice', 'msg'], [], []]);
  for (const x of ['dark_soy', 'oyster', 'coconut', 'ketchup']) assert.ok(!d.decoys.includes(x));
  for (let seed = 1; seed <= 40; seed++) assert.ok(!JSON.stringify(makeRound('somtam', 2, rng(seed)).task).includes('"sticky_rice"'), 'no sticky rice beside it');
});

/** The order in the pan, the bottles, the choices: written out once more, so that a slip in dishes.js is noticed. */
const REAL = {
  khao_pad: { order: [['garlic', 'onion', 'carrot', 'shrimp', 'egg', 'rice', 'sauce_mix', 'spring_onion']], swap: [['onion', 'carrot']], bottles: ['soy', 'sugar', 'pepper'], never: ['palm', 'pla_ra', 'coconut', 'ketchup', 'chili_sauce', 'sesame_oil'] },
  krapao: { order: [['egg'], ['garlic', 'chili'], ['pounded', 'pork_mince'], ['sauce_mix'], ['basil']], bottles: ['fish', 'oyster', 'soy', 'sugar'], never: ['dark_soy', 'palm', 'pepper', 'msg', 'chili_flake', 'salt', 'ketchup', 'mayo'] },
  kai_jiao: { order: [['egg', 'pork_mince'], ['egg_mix']], bottles: ['fish', 'pepper', 'oyster'], never: ['soy', 'chili_sauce', 'coconut'] },
  padthai: { order: [['shallot', 'tofu', 'dried_shrimp', 'shrimp'], ['thin_noodle', 'sauce_mix', 'egg', 'sprout', 'chive']], bottles: ['tamarind', 'fish', 'palm'], never: ['sugar', 'lime_juice', 'chili_flake', 'ketchup', 'pla_ra'], swap: [['tofu', 'dried_shrimp', 'shrimp'], ['sprout', 'chive']] },
  padthai_river: { order: [['river_prawn'], ['shallot', 'tofu', 'dried_shrimp'], ['thin_noodle', 'sauce_mix', 'egg', 'sprout', 'chive']], bottles: ['tamarind', 'fish', 'palm'], never: ['sugar', 'lime_juice', 'chili_flake', 'ketchup', 'pla_ra'], swap: [[], ['tofu', 'dried_shrimp'], ['sprout', 'chive']] },
  mango_rice: { order: [['sticky_rice'], ['coco_sauce'], ['sticky_rice', 'coco_sauce']], bottles: ['coconut', 'sugar', 'salt'], never: ['palm', 'fish', 'pla_ra', 'soy', 'chili_flake'] },
  steak: { order: [['beef'], ['garlic', 'rosemary', 'butter'], [], ['stock', 'sauce_mix']], bottles: ['salt', 'olive_oil', 'pepper', 'cream', 'mustard', 'soy', 'red_wine', 'oregano', 'parmesan', 'ketchup', 'honey', 'vinegar'], never: ['pla_ra', 'fish', 'tamarind', 'coconut', 'palm', 'gochujang', 'miso', 'butter_melt', 'milk'] },
};
for (const [id, real] of Object.entries(REAL)) test(`${id} is made in the real order`, () => {
  const d = DISHES.find((x) => x.id === id), cooks = steps(d, 'cook');
  const allBottles = [...new Set(groups(d).flatMap((g) => (g.pick ? g.pick.flatMap((v) => v.ids) : g.ids)))];
  assert.deepEqual(cooks.map((s) => s[2]), real.order); assert.deepEqual(allBottles.sort(), [...real.bottles].sort());
  cooks.forEach((s, i) => assert.deepEqual(s[6].swap, s[1] === 'mortar' ? s[2] : real.swap?.[i] ?? []));
  assert.deepEqual(d.slots.meat?.slice(1), real.meat);
  for (const x of real.never) assert.ok(!d.decoys.includes(x), x);
  for (const x of d.look[2] ?? []) assert.ok(!d.steps.at(-1).includes(x), `${x} is on the plate anyway`);
});

test('krapao follows authentic no-veg order and scores 100 on every level', () => {
  for (const level of [0, 1, 2]) for (let seed = 1; seed <= 30; seed++) {
    const { task, answer } = makeRound('krapao', level, rng(seed)), w = newWork(task);
    assert.deepEqual(task.steps.map((s) => s.verb ?? s.kind), ['chop', 'chop', 'fry', 'pound', 'stir', 'toss', 'toss', 'plate', 'plate']);
    assert.equal(cookTime(task), COOK_MS + 55000 + 8000);
    for (const a of perfect(task, answer)) apply(task, w, a);
    const r = score(task, answer, w, { left: COOK_MS, burn: true });
    assert.equal(r.total, 100, JSON.stringify(r));
  }
});

test('krapao minced meat supports both coarse and fine hand-mincing with full score', () => {
  const found = makeRound('krapao', 2, rng(1)); assert.equal(found.task.steps[0].item, 'pork_mince');
  const runWith = (cuts) => {
    const w = newWork(found.task);
    for (const a of perfect(found.task, found.answer)) {
      if (a.k === 'cut' && w.at === 0) continue;
      if (a.k === 'done' && a.at === 0) for (const c of cuts) assert.ok(apply(found.task, w, c));
      assert.ok(apply(found.task, w, a));
    }
    return { w, r: score(found.task, found.answer, w, { left: COOK_MS, burn: true }) };
  };
  const coarse = runWith([0.15, 0.3, 0.45, 0.6, 0.75, 0.88].map((at) => ({ k: 'cut', at })));
  const fine = runWith([
    ...Array.from({ length: 18 }, (_, i) => ({ k: 'cut', at: 0.08 + (i % 9) * 0.1 })),
    ...Array.from({ length: 10 }, (_, i) => ({ k: 'cut', at: 0.15 + (i % 5) * 0.16, x: 1 })),
  ]);
  assert.equal(coarse.r.total, 100, JSON.stringify(coarse.r));
  assert.equal(fine.r.total, 100, JSON.stringify(fine.r));
  assert.ok((fine.w.st[0].fine ?? []).some((n) => n > 0), 'repeated chops should mince into fine zones');
  assert.ok(chopScale(chops(fine.w.st[0])) < chopScale(chops(coarse.w.st[0])), 'fine mince should be smaller than coarse mince');
});

// The owner's recipe: all 5 steakhouse doneness levels (Rare through Well Done) + 4 steak pan sauces, then butter baste and 5 minutes of rest.
test('steak goes in the order of the recipe', () => {
  const { task } = makeRound('steak', 2, rng(1));
  assert.deepEqual(task.steps.map((s) => s.verb ?? (s.on ? 'rub' : s.crush ? 'crush' : s.cooked ? 'slice' : s.kind)), ['rub', 'crush', 'sear', 'baste', 'rest', 'stir', 'slice', 'plate']);
});
const AT = { sear: 2, baste: 3, rest: 4 };
/** A steak cooked by the card, but for what `edit` changes in the list of actions. */
const steak = (level, seed, edit = (a) => a) => { const { task, answer } = makeRound('steak', level, rng(seed)), w = newWork(task); for (const a of edit(perfect(task, answer), answer)) apply(task, w, a); return { task, answer, w, r: score(task, answer, w, { left: COOK_MS, burn: true }) }; };
const lineOf = (x, key) => x.r.lines.find((l) => l.key === key).g;

test('a steak cooked by the card gets full marks across all 5 doneness levels and all 4 sauces', () => {
  const seenDone = new Set(), seenSauce = new Set();
  for (const level of [0, 1, 2]) for (let seed = 1; seed <= 60; seed++) {
    const x = steak(level, seed), n = x.answer['2:count'], side = x.answer['2:side'], dn = doneOf(n, side);
    assert.equal(x.r.total, 100, JSON.stringify(x.r)); assert.equal(x.answer.garnish, 'rosemary'); assert.ok(x.task.steps.at(-1).slot.opts.includes('rosemary'));
    const actual = donenessOf(steakOf(x.task, x.w)).name;
    assert.equal(actual, dn.name); seenDone.add(actual);
    seenSauce.add(x.answer['5:sauce']);
    assert.equal(steakSauceOf(x.w.st[5].spoons), x.answer['5:sauce']);
    assert.equal(describe(x.task, x.answer, '2:count').say(n), `${dn.name} · ย่าง ${n} ด้าน`);
    assert.equal(describe(x.task, x.answer, '2:side').say(side), side < 3 ? '0:30 นาที' : '1 นาที');
    assert.equal(describe(x.task, x.answer, '4:count').say(x.answer['4:count']), '5 นาที');
  }
  assert.deepEqual([...seenDone].sort(), STEAK_DONE.map((d) => d.name).sort());
  assert.deepEqual([...seenSauce].sort(), Object.keys(STEAK_SAUCES).sort());
});
test('a steak turned once too often or too little costs points, on easy too', () => {
  for (const level of [0, 2]) for (let seed = 1; seed <= 12; seed++) {
    const less = steak(level, seed, (l) => l.filter((a, i) => i !== l.findIndex((x) => x.k === 'flip'))), more = steak(level, seed, (l) => l.flatMap((a, i) => (i === l.findIndex((x) => x.k === 'flip') ? [a, a] : [a])));
    for (const x of [less, more]) { assert.equal(lineOf(x, '2:count'), 0.5); assert.ok(x.r.total < 100); }
  }
});
test('the fire counts both when the steak goes in and after', () => {
  const low = steak(2, 5, (l) => l.map((a, i) => (i === l.findIndex((x) => x.k === 'heat') ? { ...a, v: 1 } : a))), high = steak(2, 5, (l) => l.filter((a, i) => !(a.k === 'heat' && i === l.findIndex((x) => x.k === 'heat' && x.v === 1))));
  assert.deepEqual([lineOf(low, '2:inheat'), lineOf(low, '2:heat')], [0, 1]); assert.deepEqual([lineOf(high, '2:inheat'), lineOf(high, '2:heat')], [1, 0]);
  const cold = steak(2, 5, (l) => l.map((a) => (a.ref === 'beef' ? { ...a, warm: 0.2 } : a))); assert.ok(cold.r.prepNotes.length === 1 && cold.r.total < 100);
});
test('resting longer than asked is fine, shorter is not; one side forgotten is seen', () => {
  const rest = (s) => lineOf(steak(2, 5, (l) => l.map((a, i) => (a.k === 'time' && l[i + 1].at === AT.rest ? { ...a, s } : a))), '4:count');
  assert.deepEqual([rest(20), rest(4.6), rest(1)], [1, 1, 0]);
  assert.equal(lineOf(steak(2, 5, (l) => l.map((a, i) => (i === l.findIndex((x) => x.k === 'flip') ? { ...a, s: 11 } : a))), '2:side'), 0);
});
test('steak steps in the wrong order are refused, and starting a step over clears it', () => {
  const { task, answer } = makeRound('steak', 2, rng(5)), w = newWork(task), list = perfect(task, answer), upTo = (at) => { while (w.at < at) assert.ok(apply(task, w, list.shift())); };
  assert.ok(!apply(task, w, { k: 'spoon', id: 'salt' }), 'patted dry first'); upTo(AT.sear);
  assert.ok(!apply(task, w, { k: 'add', ref: 'beef' }), 'no fire yet'); assert.ok(!apply(task, w, { k: 'flip', s: 5 }));
  apply(task, w, { k: 'heat', v: 2 }); apply(task, w, { k: 'add', ref: 'beef' }); apply(task, w, { k: 'flip', s: 5 }); apply(task, w, { k: 'reset', at: AT.sear });
  assert.deepEqual(w.st[AT.sear], newWork(task).st[AT.sear]); upTo(AT.baste);
  assert.equal(w.st[AT.baste].heat, 1, 'the pan is still hot'); apply(task, w, { k: 'add', ref: 'butter' }); apply(task, w, { k: 'reset', at: AT.baste });
  assert.equal(w.st[AT.baste].heat, 1); assert.ok(!('order' in task.steps[AT.baste]));
});
test('steak pan sauce step scores 100 when followed and penalizes wrong order or decoy', () => {
  const { task, answer } = makeRound('steak', 2, rng(9)), at = task.steps.findIndex((s) => s.verb === 'stir');
  assert.equal(at, 5); assert.deepEqual(answer['5:order'], ['stock', 'sauce_mix']);
  const rightBottle = task.steps[at].sauces[0].bottles.find((id) => `sauce:${id}` in answer);
  const decoy = task.steps[at].sauces[0].bottles.find((id) => !(`sauce:${id}` in answer));
  const perfectRun = steak(2, 9);
  assert.equal(perfectRun.r.total, 100);
  const withDecoy = steak(2, 9, (l) => { const i = l.findIndex((a) => a.k === 'spoon' && a.id === rightBottle); return l.toSpliced(i, 0, { k: 'spoon', id: decoy }); });
  assert.ok(withDecoy.r.total < 100 && withDecoy.r.extra.some((e) => e.id === decoy));
  const wrongOrder = steak(2, 9, (l) => {
    const i = l.findIndex((a) => a.k === 'add' && a.ref === 'stock'), j = l.findIndex((a) => a.k === 'spoon' && a.id === rightBottle);
    return l.toSpliced(i, 1).toSpliced(j, 0, l[i]);
  });
  assert.equal(lineOf(wrongOrder, '5:order'), 0); assert.ok(wrongOrder.r.total < 100);
});

test('free-chop removes piece-count memorization and scales wok piece sizes', () => {
  const { task, answer } = makeRound('khao_pad', 2, rng(11));
  assert.ok(!answer.facts.some((f) => f.key.endsWith(':pieces')));
  const wCoarse = newWork(task), wFine = newWork(task);
  for (const a of perfect(task, answer)) {
    if (a.k === 'cut') { apply(task, wCoarse, { k: 'cut', at: 0.5 }); apply(task, wFine, a); }
    else { apply(task, wCoarse, a); apply(task, wFine, a); }
  }
  const sCoarse = score(task, answer, wCoarse, { left: COOK_MS / 2 }), sFine = score(task, answer, wFine, { left: COOK_MS / 2 });
  assert.equal(sCoarse.parts.accuracy, sFine.parts.accuracy);
  assert.ok(sFine.parts.skill > sCoarse.parts.skill);
});

test('wrong veg pick costs accuracy and flows into chop/cook; shrimp uses 3-step prep', () => {
  let picked;
  for (let seed = 1; seed <= 50; seed++) {
    const r = makeRound('pizza', 2, rng(seed));
    if (r.answer['slot:meat'] === 'shrimp') { picked = r; break; }
  }
  assert.ok(picked, 'found a pizza round with shrimp');
  const { task, answer } = picked, w = newWork(task); task.steps[1].item = '@meat'; // no dish chops both of its picks any more
  const wrongVeg = task.steps[0].slots.find((s) => s.key === 'slot:veg').opts.find((id) => id !== answer['slot:veg']);
  assert.ok(apply(task, w, { k: 'pick', slot: 'slot:meat', id: 'shrimp' }));
  assert.ok(apply(task, w, { k: 'pick', slot: 'slot:veg', id: wrongVeg }));
  assert.ok(apply(task, w, { k: 'done', at: 0 }));
  // On shrimp prep step: knife cut is rejected, out-of-order prep is rejected, head -> peel -> vein works
  assert.equal(apply(task, w, { k: 'cut', at: 0.5 }), false);
  assert.equal(apply(task, w, { k: 'prep', step: 'peel' }), false);
  assert.ok(apply(task, w, { k: 'prep', step: 'head' }));
  assert.ok(ready(task, w)); // can continue early, but gets teased in prepNotes
  assert.ok(apply(task, w, { k: 'done', at: 1 }));
  // Next chop steps use garlic and the wrong veg that the cook actually picked
  assert.equal(resolve(task, w.picks, task.steps[2].item), wrongVeg);
  const r = score(task, answer, w, { left: COOK_MS / 2 });
  assert.deepEqual(r.prepNotes, ['ลืมแกะเปลือกกุ้ง!', 'ลืมเอาขี้กุ้งออก!']);
  assert.ok(r.lines.find((l) => l.key === 'slot:veg').g === 0);
});

test('padthai_river: one big prawn, split and cleaned, never peeled', () => {
  const { task, answer } = makeRound('padthai_river', 2, rng(3)), chops = task.steps.map((s, i) => [s, i]).filter(([s]) => s.kind === 'chop' && s.item === 'river_prawn'); assert.equal(chops.length, 1); assert.equal(answer['count:river_prawn'] ?? 1, 1);
  const at = chops[0][1], grill = task.steps.findIndex((s) => s.kind === 'cook' && s.vessel === 'grill'); assert.ok(at < grill, 'split before it is grilled');
  const missed = (steps) => { const w = newWork(task); w.at = at; for (const step of steps) assert.ok(apply(task, w, { k: 'prep', step })); w.at = at + 1; return score(task, answer, w, { left: COOK_MS / 2 }).prepNotes; }, w = newWork(task); w.at = at;
  assert.equal(apply(task, w, { k: 'cut', at: 0.5 }), false); for (const step of ['head', 'peel', 'vein']) assert.equal(apply(task, w, { k: 'prep', step }), false, step);
  assert.ok(apply(task, w, { k: 'prep', step: 'split' })); assert.ok(apply(task, w, { k: 'prep', step: 'vein' })); assert.ok(ready(task, w));
  assert.deepEqual(missed([]), ['ลืมผ่ากลางตัวกุ้ง!', 'ลืมเอาขี้กุ้งออก!']); assert.deepEqual(missed(['split']), ['ลืมเอาขี้กุ้งออก!']); assert.deepEqual(missed(['split', 'vein']), []);
});

test('garlic and onion are peeled first, and can then be chopped for ever', () => {
  for (const [id, order] of [['garlic', ['break', 'peel']], ['onion', ['trim', 'peel']]]) {
    const { task } = makeRound('khao_pad', 2, rng(3)), w = newWork(task); w.at = 1; task.steps[1].item = id; const st = w.st[1];
    assert.equal(apply(task, w, { k: 'cut', at: 0.5 }), false, 'not with its skin on');
    assert.equal(apply(task, w, { k: 'prep', step: 'peel' }), false); assert.equal(apply(task, w, { k: 'prep', step: 'head' }), false);
    for (const step of order) { assert.ok(!ready(task, w)); assert.ok(apply(task, w, { k: 'prep', step })); }
    assert.equal(apply(task, w, { k: 'prep', step: 'peel' }), false); assert.ok(!ready(task, w), 'peeled is not chopped');
    const twin = structuredClone(st); // the cook's own screen says where the knife went; the server works out the same place
    for (let i = 0; i < 200; i++) { const at = 0.02 + ((i * 7) % 11) / 11 * 0.9, own = cutSpot(id, twin, at) ?? at; assert.ok(apply(task, w, { k: 'cut', at: own }), `chop ${i}`); const p = cutSpot(id, twin, own); if (p !== null) { twin.cuts.push(p); twin.cuts.sort((a, b) => a - b); } }
    assert.deepEqual(st.cuts, twin.cuts); assert.equal(st.n, 200); assert.ok(st.cuts.length <= DRAWN && st.cuts.length > 8); assert.equal(st.fine.reduce((a, b) => a + b), 200 - st.cuts.length, 'the rest chop it finer'); assert.ok(ready(task, w));
    const e = [0, ...st.cuts, 1]; for (let i = 1; i < e.length; i++) assert.ok(e[i] - e[i - 1] > THIN - 1e-6);
  }
});
test('a mango is peeled, then halved, and only once', () => {
  const { task } = makeRound('khao_pad', 2, rng(3)), w = newWork(task); w.at = 1; task.steps[1].item = 'mango';
  assert.equal(apply(task, w, { k: 'cut', at: 0.5 }), false, 'not with its skin on'); assert.equal(apply(task, w, { k: 'prep', step: 'head' }), false); assert.ok(!ready(task, w));
  assert.ok(apply(task, w, { k: 'prep', step: 'peel' })); assert.equal(apply(task, w, { k: 'prep', step: 'peel' }), false); assert.ok(!ready(task, w), 'peeled is not cut');
  assert.equal(apply(task, w, { k: 'cut', at: 0.5 }), false, 'not before it is halved'); assert.ok(apply(task, w, { k: 'prep', step: 'halve' })); assert.equal(apply(task, w, { k: 'prep', step: 'halve' }), false); assert.ok(!ready(task, w), 'halved is not sliced');
  for (let i = 1; i < 9; i++) assert.ok(apply(task, w, { k: 'cut', at: i / 9 })); assert.ok(ready(task, w));
});
test('a round from before the peeling goes on', () => {
  const { task } = makeRound('khao_pad', 2, rng(3)), w = newWork(task); w.at = 1; task.steps[1].item = 'garlic'; w.st[1] = { cuts: [0.3, 0.6] };
  assert.ok(ready(task, w)); assert.ok(apply(task, w, { k: 'cut', at: 0.8 })); assert.equal(w.st[1].n, 3);
});
/** Fried rice: its shrimps are step 0, its garlic step 1. */
const friedRice = (level) => makeRound('khao_pad', level, rng(1));
/** The perfect cook, but with `n` things prepared in step `at`. */
const cookWith = ({ task, answer }, at, n, extra = []) => { const w = newWork(task); for (const a of perfect(task, { ...answer, [task.steps[at].qty]: n })) { if (a.k === 'done' && a.at === at) for (const x of extra) assert.ok(apply(task, w, x), x.k); assert.ok(apply(task, w, a), `${a.k} ${a.at}`); } return w; };
test('a wrong number of things costs points on every level, the right number none', () => {
  for (const level of [0, 1, 2]) {
    const r = friedRice(level), { task, answer } = r, total = (n) => score(task, answer, cookWith(r, 0, n), { left: COOK_MS }).total;
    answer['0:qty'] = 6;
    assert.equal(total(6), 100); assert.ok(total(7) < 100, `7 on ${level}`); assert.ok(total(4) < total(7), `4 on ${level}`); assert.ok(total(1) <= total(4));
    assert.equal(describe(task, {}, '0:qty').say(6), '6 ตัว');
  }
});
test('one more taken but not touched neither counts nor stops the cook', () => {
  const r = friedRice(1), at = 1, n = r.answer[`${at}:qty`]; // garlic
  const w = cookWith(r, at, n, [{ k: 'more', n: n - 1 }]); assert.equal(score(r.task, r.answer, w, { left: COOK_MS }).total, 100);
  assert.equal(w.st[at].past.length, n); assert.deepEqual(w.st[at].prep, ['break']);
});
test('the next one only comes after this one is finished, once per tap, and never without end', () => {
  const { task } = friedRice(1), w = newWork(task);
  assert.ok(!apply(task, w, { k: 'more', n: 0 })); for (const step of ['head', 'peel']) apply(task, w, { k: 'prep', step }); assert.ok(!apply(task, w, { k: 'more', n: 0 }));
  apply(task, w, { k: 'prep', step: 'vein' }); assert.ok(apply(task, w, { k: 'more', n: 0 })); assert.ok(!apply(task, w, { k: 'more', n: 0 }));
  for (let i = 1; i < 40; i++) { for (const step of ['head', 'peel', 'vein']) apply(task, w, { k: 'prep', step }); apply(task, w, { k: 'more', n: i }); }
  assert.equal(w.st[0].past.length, MOST - 1); assert.ok(ready(task, w));
});
test('the cook is never told a number, and an older round without numbers goes on', () => {
  for (const d of DISHES) for (let seed = 1; seed <= 20; seed++) { const { task, answer } = makeRound(d.id, 1, rng(seed)), same = makeRound(d.id, 1, rng(seed)); 
    for (const s of task.steps) if (s.qty) { same.answer[s.qty] = 99; assert.ok(answer[s.qty] >= 1 && answer[s.qty] < MOST); for (const k of Object.keys(s)) assert.ok(['kind', 'item', 'key', 'qty', 'crush'].includes(k), k); }
    assert.equal(cookTime(task), cookTime(same.task)); }
  const { task, answer } = friedRice(1); task.ask = task.ask.filter((k) => !k.endsWith(':qty')); answer.facts = answer.facts.filter((f) => !f.key.endsWith(':qty')); for (const s of task.steps) delete s.qty;
  const w = newWork(task); for (const x of w.st) delete x.past; for (const a of perfect(task, answer)) assert.ok(apply(task, w, a)); assert.equal(score(task, answer, w, { left: COOK_MS }).total, 100); assert.equal(cookTime(task), COOK_MS + 8000 * 3); // four things on the plate
});
test('more chops, smaller pieces, never a worse score', () => {
  let was = 9; for (let n = 1; n <= 60; n++) { const k = chopScale(n); assert.ok(k <= was && k >= 0.499, String(n)); was = k; } assert.equal(chopScale(0), 1);
});

test('every round follows the real recipe', () => {
  for (const d of DISHES) for (const level of [0, 1, 2]) for (let seed = 1; seed <= 30; seed++) {
    const { task, answer } = makeRound(d.id, level, rng(seed)), all = groups(d).flatMap((g) => (g.pick ? [] : g.ids));
    d.steps.forEach(([k, ...a], i) => {
      if (k === 'cook') {
        const [, add, , lo, hi, { heat, swap }] = a, n = answer[`${i}:count`], got = answer[`${i}:order`] ?? add;
        assert.ok(n >= lo && n <= hi);
        if (heat) assert.ok(answer[`${i}:heat`] >= heat[0] && answer[`${i}:heat`] <= heat[1], d.id);
        add.forEach((x, j) => swap.includes(x) ? assert.ok(swap.includes(got[j])) : assert.equal(got[j], x, d.id));
        assert.deepEqual([...got].sort(), [...add].sort());
      }
      const pickIds = (g) => (g.pick ? g.pick.find((v) => v.id === answer[`${i}:sauce`]).ids : g.ids);
      const now = task.steps[i], pairs = k === 'season' ? [[now, a[1]]] : k === 'cook' ? a[5].sauces.map((g, j) => [now.sauces[j], pickIds(g)]) : [];
      for (const [s, ids] of pairs) {
        assert.ok(s.bottles.some((id) => ids.includes(id)), `${d.id}: nothing to ask in ${s.title}`);
        for (const id of s.bottles) if (!ids.includes(id)) assert.ok(!all.includes(id) && !d.avoid?.includes(id), `${d.id} ${id}`);
        for (const id of ids) { const [lo, hi] = d.spoons?.[id] ?? SPOONS[id], n = answer[`sauce:${id}`]; assert.ok(n >= lo && n <= hi); }
      }
    });
  }
});

test('burning: only food left alone on the fire, slowly at first, and never the pace of two people talking', () => {
  const { task, answer } = makeRound('khao_pad', 1, rng(3)), at = task.steps.findIndex((s) => s.kind === 'cook'), s = task.steps[at];
  const left = (heat, secs, touch = Infinity, step = s) => { let burn = 0, idle = 0; const w = { heat, added: ['x'] }; for (let t = 0; t < secs; t += 0.05) { idle = t % touch < 0.05 ? 0 : idle + 0.05; burn += charring(step, w, idle) * 0.05; } return burn; };
  assert.equal(left(2, 120, 7), 0); assert.equal(left(1, 120, 11), 0); assert.equal(left(0, 120, 19), 0);
  assert.ok(left(2, 12) < 0.15 && left(2, 25) >= 1 && left(1, 25) < left(2, 25) && left(1, 38) >= 1 && left(0, 25) < 0.15 && left(0, 56) >= 1);
  assert.equal(charring(s, { heat: null, added: ['x'] }, 99), 0); assert.equal(charring(s, { heat: 2, added: [] }, 99), 0); assert.equal(charring({ ...s, vessel: 'pot' }, { heat: 2, added: ['x'] }, 99), 0);
  for (const verb of Object.keys(VERBS).filter((v) => VERBS[v].timed)) for (const heat of [1, 2]) assert.equal(left(heat, 9, Infinity, { ...s, verb }), 0, verb); // the longest right time
  const w = newWork(task); let burnt = false;
  for (const a of perfect(task, answer)) {
    if (a.k === 'done' && a.at === at) {
      assert.ok(!apply(task, w, { k: 'burn', at: at + 1, v: 0.5 })); assert.ok(!apply(task, w, { k: 'burn', at, v: 2 })); assert.ok(!apply(task, w, { k: 'burn', at, v: 'x' }));
      assert.ok(apply(task, w, { k: 'burn', at, v: 0.3 })); assert.ok(!apply(task, w, { k: 'burn', at, v: 0.3 })); assert.ok(!apply(task, w, { k: 'burn', at, v: 0.1 }));
      const again = structuredClone(w); assert.ok(apply(task, again, { k: 'reset', at })); assert.equal(burnOf(again), 0); burnt = true;
    }
    assert.ok(apply(task, w, a), JSON.stringify(a));
  }
  assert.ok(burnt && burnOf(w) === 0.3);
  const plain = score(task, answer, w, { left: COOK_MS }), brown = score(task, answer, w, { left: COOK_MS, burn: true });
  assert.ok(!('burn' in plain.parts)); assert.equal(brown.total, plain.total); // a little brown is free
  w.st[at].burn = 1; assert.deepEqual(score(task, answer, w, { left: COOK_MS }), plain); // the mode is off
  const black = score(task, answer, w, { left: COOK_MS, burn: true }); assert.equal(black.parts.burn, -30); assert.equal(black.total, plain.total - 30);
  assert.equal(score(task, answer, Object.assign(newWork(task), { st: w.st.map((x, i) => i === at ? x : newWork(task).st[i]) }), { burn: true }).total >= 0, true);
});

test('cutting across: counts as chopping, never runs out, and stays with the piece it was done to', () => {
  const { task } = makeRound('khao_pad', 2, rng(3)), w = newWork(task); w.at = 1; task.steps[1].item = 'onion'; const st = w.st[1];
  assert.ok(!apply(task, w, { k: 'cut', x: 1, at: 0.5 }), 'not with its skin on'); for (const step of PREP.onion) assert.ok(apply(task, w, { k: 'prep', step }));
  let own = []; // the cook's own screen works out the same places as the server
  for (let i = 0; i < 30; i++) { const at = 0.02 + ((i * 7) % 11) / 11 * 0.95, p = cutSpot('onion', { cross: own }, at, 1); assert.ok(apply(task, w, { k: 'cut', x: 1, at: p ?? at }), `chop ${i}`); if (p !== null) own = [...own, p].sort((a, b) => a - b); }
  assert.deepEqual(st.cross, own); assert.ok(own.length > 1 && own.length <= CROSS); assert.equal(chops(st), 30); assert.equal(st.cuts.length, 0); assert.ok(ready(task, w));
  const e = [0, ...own, 1]; for (let i = 1; i < e.length; i++) assert.ok(e[i] - e[i - 1] >= WIDE - 1e-6);
  assert.ok(apply(task, w, { k: 'more', n: 0 })); assert.equal(st.cross, undefined); assert.deepEqual(st.past[0].cross, own); assert.equal(chops(st), 0);
});

test('krapao: the meat is hand-minced (a shrimp would be peeled) before the mortar', () => {
  for (const meat of ['pork_mince', 'chicken_mince', 'shrimp']) {
    const { task, answer } = makeRound('krapao', 1, rng(3)); task.steps[0].item = meat;
    const w = newWork(task), at = []; for (const a of perfect(task, answer)) { if (a.k === 'done') at.push(w.at); assert.ok(apply(task, w, a), meat + ' ' + JSON.stringify(a)); }
    assert.deepEqual(at, [0, 1, 2, 3, 4, 5, 6, 7, 8]); assert.ok(finished(task, w)); assert.equal(score(task, answer, w, { left: COOK_MS / 2 }).total, 100, meat);
  }
});

test('krapao: medium fire, then high for the sauce, and the basil goes in last', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const { task, answer } = makeRound('krapao', 2, rng(seed)), [egg, fry, sauce, basil] = task.steps.filter((s) => s.kind === 'cook' && s.vessel === 'wok');
    assert.deepEqual([egg.items, answer[egg.eggs]], [['egg'], 1]); assert.deepEqual([answer[fry.heat], answer[sauce.heat]], [1, 2]); assert.deepEqual(answer[fry.order], ['pounded', 'pork_mince']); assert.deepEqual(basil.items, ['basil']); assert.equal(task.steps.indexOf(basil), task.steps.findIndex((s) => s.kind === 'plate') - 1);
    assert.ok(answer[basil.count] <= 2); assert.ok(sauce.stays && basil.stays); // one wok, never emptied
  }
});
