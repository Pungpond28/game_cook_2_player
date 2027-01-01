// The rules, with no browser or server code, so both sides run exactly the same thing.
import { ITEMS, SAUCES, SPOONS, HEATS, DONE, STEAK_DONE, doneOf, VERBS, VESSELS, cookTitle, dishById } from './dishes.js';

export const LEVELS = [
  { name: 'ง่าย', note: 'คลาดได้นิดหน่อย', options: 3, decoys: 1, sweep: 6.5 },
  { name: 'กลาง', note: 'ขวดหลอก 2 ขวด', options: 4, decoys: 2, sweep: 5.4 },
  { name: 'ยาก', note: 'ขวดหลอก 3 ขวด', options: 5, decoys: 3, sweep: 4.4 },
];
export const COOK_MS = 180000, MEMO_MS = 40000, FREE_MS = 3600000, PEEK_MS = 5000, PEEKS = 2, INTRO_MS = 4000;
/** Garlic that is only pressed flat under the knife. */
export const CRUSH = ['break', 'peel', 'crush'];
/** What is done to a thing before (for the shrimp: instead of) cutting it. */
export const PREP = { shrimp: ['head', 'peel', 'vein'], river_prawn: ['split', 'vein'], garlic: ['break', 'peel'], onion: ['trim', 'peel'], mango: ['peel', 'halve'] };
/** How many of a thing the recipe takes: from, to, and what one is called. A thing that is not here is simply cut. */
export const QTY = {
  shrimp: [3, 6, 'ตัว'], river_prawn: [1, 2, 'ตัว'], pork: [2, 4, 'ชิ้น'], chicken: [1, 3, 'ชิ้น'], beef: [2, 4, 'ชิ้น'], squid: [1, 3, 'ตัว'], ham: [2, 5, 'แผ่น'], bacon: [2, 5, 'แผ่น'], chinese_sausage: [1, 3, 'แท่ง'], sausage: [2, 4, 'แท่ง'],
  garlic: [2, 4, 'กลีบ'], shallot: [2, 4, 'หัว'], onion: [1, 2, 'หัว'], spring_onion: [2, 4, 'ต้น'], chive: [2, 4, 'ต้น'], carrot: [1, 2, 'หัว'], kale: [2, 4, 'ต้น'], baby_corn: [2, 5, 'ฝัก'], long_bean: [1, 3, 'ฝัก'], tomato: [1, 3, 'ลูก'], bell: [1, 2, 'ลูก'], chili: [2, 5, 'เม็ด'],
};
/** The cook may go on preparing one more up to here. The same for every recipe, so it gives nothing away. */
export const MOST = 12;
/** What one of these is called when it is counted. */
export const unitOf = (id) => QTY[id]?.[2] ?? 'ชิ้น';
/** How big the pieces are in the wok after `n` chops: from coarse to minced. */
export const chopScale = (n) => (!n ? 1 : n <= 7 ? Math.max(0.66, Math.min(1.34, 1.4 - n * 0.11)) : 0.66 - 0.16 * Math.min(1, (n - 7) / 25));
/** The cook may chop for ever. Only this many cuts are drawn, though, and none leaves a piece thinner than THIN. */
export const DRAWN = 40, THIN = 0.012;
/** Where a chop at `at` parts the food: right there, or in the nearest piece that is thick enough still. Null when it is all minced. */
export function placeCut(cuts, at, most = DRAWN, thin = THIN) {
  if (cuts.length >= most) return null;
  if (cuts.every((c) => Math.abs(c - at) >= thin)) return at;
  const e = [0, ...cuts, 1]; let best = null, far = 9;
  for (let i = 0; i < e.length - 1; i++) { const a = e[i] + thin, b = e[i + 1] - thin; if (b < a) continue; const p = Math.min(b, Math.max(a, at)), d = Math.abs(p - at); if (d < far) { far = d; best = p; } }
  return best;
}
/** A cooked steak comes off one end in thin even slices: each stroke takes the next one, wherever the blade was. */
export const SLICE = 1 / 15;
/** Where a chop on `id` leaves a new cut, or null: then what lies there is chopped again. `x`: the other way, across the slices. */
export function cutSpot(id, w, at, x, cooked) {
  if (cooked && !x) { const next = Math.min(1, ...(w.cuts ?? [])) - SLICE; return next < SLICE - 1e-6 ? null : next; }
  if (x && id === 'mango') return null; // sliced, never diced
  const list = (x ? w.cross : w.cuts) ?? []; if (x) return placeCross(list, at); if (SAWN.has(id)) return placeCut(list, at); // across, cubes come first: only when they are all there is it minced
  const bit = ITEMS[id]?.[1] === 'mince' ? 0.06 : BIT;
  const i = list.filter((c) => c <= at).length, a = (i ? list[i - 1] : 0) + bit, b = (i < list.length ? list[i] : 1) - bit;
  return list.length >= DRAWN || b < a ? null : Math.min(b, Math.max(a, at));
}
/** Food that is sliced with a pulling blade. Everything else is chopped, and chopped again over what is cut already. */
export const SAWN = new Set(['pork', 'chicken', 'beef', 'ham', 'chinese_sausage', 'sausage', 'bacon', 'chashu', 'duck', 'squid', 'mango']);
/** A vegetable's slices get no thinner than BIT; a chop on one that thin minces that stretch of it (one of ZONES) instead, up to FINEST times to be seen. */
export const BIT = 0.04, ZONES = 8, FINEST = 8;
/** The same for a chop the other way, with the camera turned a quarter round: `cross` are the cuts across the first ones, which make cubes of the slices. */
export const CROSS = 5, WIDE = 0.08;
export const placeCross = (cross, at) => placeCut(cross ?? [], Math.min(1 - WIDE, Math.max(WIDE, at)), CROSS, WIDE);
/** How often the knife came down in this step, drawn or not. */
export const chops = (w) => Math.max(w?.n ?? 0, (w?.cuts?.length ?? 0) + (w?.cross?.length ?? 0));
const touched = (hand, w) => (hand ? (w.prep?.length ?? 0) > 0 : chops(w) > 0);
/** Everything prepared in this step: those done before, then the one on the board once there is any work in it. */
export const prepared = (task, picks, s, w) => [...(w.past ?? []), ...(touched(byHand(task, picks, s), w) ? [w] : [])];
/** The recipe says how many of this to prepare (rooms from before that do not ask). */
export const counted = (task, s) => s?.kind === 'chop' && !!s.qty && task.ask.includes(s.qty);
/** The one on the board is finished, so the next may be taken. */
export const mayMore = (task, picks, s, w) => counted(task, s) && (w.past?.length ?? 0) + 1 < MOST && touched(byHand(task, picks, s), w) && !nextPrep(task, picks, s, w);
/** Time to cook. Counting takes longer, by the same amount whatever the count is. */
export const cookTime = (task) => COOK_MS + 20000 * task.ask.filter((k) => k.endsWith(':qty')).length + (task.steps.some((s) => s.verb === 'sear') ? 60000 : task.dish === 'krapao' ? 55000 : 0) + 8000 * Math.max(0, task.steps.filter((s) => s.kind === 'plate').length - 1); // a steak or hand-minced krapao with its fried egg takes extra time

export function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const between = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));

/** Build one round. `task` is safe to show the cook; `answer` holds the full recipe and stays on the server. */
export function makeRound(dishId, level, rng = Math.random) {
  const dish = dishById(dishId), lv = LEVELS[level];
  const answer = {}, facts = [], steps = [];
  const slot = (key, opts) => { const o = shuffle(opts, rng).slice(0, lv.options); answer[key] = o[Math.floor(rng() * o.length)]; return o; };
  const fact = (key, w = 1) => facts.push({ key, w });
  const seasons = dish.steps.flatMap(([kind, , ids, , , , o]) => (kind === 'season' ? [ids] : kind === 'cook' ? o.sauces.map((g) => g.pick ? [] : g.ids) : []));
  const noDecoy = new Set([...seasons.flat(), ...(dish.avoid ?? [])]);

  const POOL = {
    th_savory: ['fish', 'pla_ra', 'msg', 'soy', 'dark_soy', 'oyster', 'sugar', 'palm', 'salt', 'pepper', 'chili_flake', 'lime_juice', 'tamarind', 'vinegar', 'chili_sauce', 'coconut', 'chili_paste', 'curry_powder', 'sesame_oil'],
    sweet: ['sugar', 'palm', 'salt', 'coconut', 'milk', 'cream', 'honey', 'syrup', 'butter_melt', 'cocoa'],
    world: ['soy', 'salt', 'pepper', 'chili_flake', 'vinegar', 'chili_sauce', 'curry_powder', 'sesame_oil', 'mirin', 'miso', 'gochujang', 'doubanjiang', 'cream', 'milk', 'parmesan', 'olive_oil', 'ketchup', 'mayo', 'mustard', 'honey', 'butter_melt', 'oregano', 'red_wine'],
  };
  const preferred = dish.look[0] === 'dessert' || dish.look[0] === 'pancake' ? POOL.sweet : dish.mode === 'th' ? POOL.th_savory : POOL.world;
  const shelf = (ids, extra = []) => { // the right bottles among plausible ones that do not belong; no wrong one turns up twice
    const forbid = new Set([...noDecoy, ...ids]);
    const primary = shuffle([...new Set([...extra, ...(dish.decoys ?? preferred)])].filter((x) => !forbid.has(x)), rng);
    const rest = dish.decoys ? [] : shuffle(Object.keys(SAUCES).filter((x) => !forbid.has(x) && !preferred.includes(x)), rng);
    const decoys = [...primary, ...rest].slice(0, lv.decoys);
    for (const id of [...ids, ...decoys]) noDecoy.add(id);
    for (const id of ids) { answer[`sauce:${id}`] = between(rng, ...(dish.spoons?.[id] ?? SPOONS[id])); fact(`sauce:${id}`); }
    return shuffle([...ids, ...decoys], rng);
  };
  dish.steps.forEach(([kind, ...a], i) => {
    const p = `${i}:`;
    if (kind === 'pick') {
      steps.push({ kind, slots: a.map((s) => { const key = `slot:${s}`; const [label, ...opts] = dish.slots[s]; fact(key); return { key, label, opts: slot(key, opts) }; }) });
    } else if (kind === 'chop') {
      const s = { kind, item: a[0], key: `${p}pieces`, ...a[1] }, slotted = a[0][0] === '@' && a[0].slice(1), many = (id) => (dish.count?.[id] ? [dish.count[id], dish.count[id]] : QTY[id]);
      if (s.pieces) { answer[s.key] = s.pieces; delete s.pieces; fact(s.key); } // one of it, sliced into so many: the number stays off the cook's screen
      if (!s.cooked && !s.only && (slotted ? dish.slots[slotted].slice(1) : [a[0]]).every(many)) { // all or none: whether it is counted must not tell what was picked
        s.qty = `${p}qty`; answer[s.qty] = between(rng, ...many(slotted ? answer[`slot:${slotted}`] : a[0])); fact(s.qty);
      }
      steps.push(s);
    } else if (kind === 'cook') {
      const [vessel, add, verb, lo, hi, { as, heat, swap, oil, eggs, sauces, any, stays, hot }] = a, s = { kind, vessel, verb, items: shuffle(add, rng), count: `${p}count` };
      if (as) s.title = as;
      if (oil) s.oil = true;
      if (eggs) { s.eggs = `${p}eggs`; answer[s.eggs] = between(rng, ...eggs); fact(s.eggs); }
      if (stays) s.stays = true;
      if (add.length > 1 && !any) { // the true order, where only the ingredients that may trade places do
        const mixed = shuffle(swap, rng);
        s.order = `${p}order`; answer[s.order] = add.map((x) => (swap.includes(x) ? mixed.pop() : x)); fact(s.order, add.length - 1);
      }
      if (hot !== undefined) { s.hot = `${p}inheat`; answer[s.hot] = hot; fact(s.hot); }
      if (VERBS[verb].doneness) {
        const d = STEAK_DONE[Math.floor(rng() * STEAK_DONE.length)];
        answer[s.count] = d.sides; fact(s.count, 3);
        s.side = `${p}side`; answer[s.side] = d.side; fact(s.side);
      } else {
        answer[s.count] = between(rng, lo, hi); fact(s.count);
      }
      if (heat) { s.heat = `${p}heat`; answer[s.heat] = between(rng, ...heat); fact(s.heat); }
      s.sauces = sauces.map(({ title, ids, ref, late, pick }) => {
        if (!pick) return { title, ...(ref && { ref }), ...(late && { late }), bottles: shelf(ids) };
        const chosen = pick[Math.floor(rng() * pick.length)], others = pick.filter((x) => x !== chosen).flatMap((x) => x.ids);
        answer[`${p}sauce`] = chosen.id;
        return { title, ...(ref && { ref }), ...(late && { late }), bottles: shelf(chosen.ids, others) };
      });
      steps.push(s);
    } else if (kind === 'season') {
      steps.push({ kind, title: a[0], bottles: shelf(a[1]), ...a[2] });
    } else if (kind === 'plate') {
      steps.push({ kind, slot: { key: 'garnish', label: 'ของแต่งจาน', opts: dish.always ? shuffle([dish.always, ...shuffle(a.filter((x) => x !== dish.always), rng).slice(0, lv.options - 1)], rng) : slot('garnish', a) } }); if (dish.always) answer.garnish = dish.always; fact('garnish');
      // one more round of choosing for each other thing that goes on the plate
      (dish.more ?? []).forEach(([right, ...wrong], n) => { const key = `garnish${n + 2}`; answer[key] = right; fact(key); steps.push({ kind, slot: { key, label: 'ของแต่งจาน', opts: shuffle([right, ...shuffle(wrong, rng).slice(0, lv.options - 1)], rng) } }); });
    }
  });

  // Everything on the card is left to the cook, so the card and the kitchen always match.
  const task = { dish: dishId, level, steps, given: {}, ask: facts.map((f) => f.key), sweep: lv.sweep };
  answer.facts = facts.map((f) => ({ ...f, secret: true }));
  return { task, answer };
}

/** A step as it starts. The pan of a step that goes on with the one before is as hot as it was left. */
const begin = (task, work, i) => { const s = task.steps[i], w = blank(s); if (s.stays) w.heat = work.st[i - 1]?.heat ?? null; return w; };
const blank = (step) => ({ chop: { cuts: [], prep: [] }, cook: { added: [], heat: null, oil: false, count: 0, eggs: [], spoons: {} }, season: { spoons: {} }, pick: {}, plate: {} })[step.kind];
export const newWork = (task) => ({ at: 0, picks: {}, st: task.steps.map(blank) });

/** What an ingredient reference means right now: '@meat' is whatever the cook picked. */
export const resolve = (task, picks, ref) => (ref[0] === '@' ? picks[`slot:${ref.slice(1)}`] ?? task.given[`slot:${ref.slice(1)}`] : ref);
export const isShrimpStep = (task, picks, s) => s?.kind === 'chop' && ['shrimp', 'river_prawn'].includes(resolve(task, picks, s.item));
/** A step that has nothing to do for the food the cook picked: mince needs no peeling. */
export const skipped = (task, picks, s) => !!s?.only && resolve(task, picks, s.item) !== s.only;
/** Made ready with the hands or the side of the knife only: nothing is cut. */
/** Prepared with the knife in set stages, never chopped freely. */
export const byHand = (task, picks, s) => !!s?.crush || isShrimpStep(task, picks, s);
export const prepOf = (task, picks, s) => (s?.crush ? CRUSH : s?.kind === 'chop' && !s.cooked && PREP[resolve(task, picks, s.item)]) || [];
/** The next thing to do before the knife may chop. What is cut already was peeled, or comes from a room older than the peeling. */
export const nextPrep = (task, picks, s, w) => (w.cuts?.length || w.cross?.length ? undefined : prepOf(task, picks, s)[w.prep?.length ?? 0]);

/** Needs a fire: one the cook has to choose, or one that only has to be lit. */
export const fired = (s) => !!s.heat || 'preset' in s;
/** What still has to happen before this can be stirred or timed: 'fire', 'oil', 'food' or nothing. */
export const missing = (s, w) => (fired(s) && w.heat === null ? 'fire' : s.oil && !w.oil ? 'oil' : w.added.length < s.items.length ? 'food' : '');
/** The sauce group a bottle on the stove belongs to. */
const groupOf = (s, id) => s.sauces?.find((g) => g.bottles.includes(id));
/** Eggs and sauces are cracked and poured, not put in from the tray. */
export const inTray = (s, ref) => !(s.eggs && ref === 'egg') && !s.sauces.some((g) => g.ref === ref);
/** The bottles that stand by the stove now. */
export const shelfNow = (s, w) => { const late = s.sauces.filter((g) => g.late), now = s.sauces.filter((g) => !g.late); return w.count > 0 && late.length && now.every((g) => poured(g, w)) ? late : now; };
const poured = (g, w) => g.bottles.some((id) => w.spoons[id]);
/** Something still has to be seasoned here before the cook may go on. */
export const unseasoned = (s, w) => (s.kind === 'season' ? (!!s.on && !w.dry) || !poured(s, w) : s.kind === 'cook' && !s.sauces.every((g) => poured(g, w)));

export function ready(task, work) {
  const s = task.steps[work.at], w = work.st[work.at];
  if (!s) return false;
  if (s.kind === 'pick') return s.slots.every((x) => work.picks[x.key]);
  if (s.kind === 'chop') return prepared(task, work.picks, s, w).length > 0;
  if (s.kind === 'cook') return !missing(s, w) && w.count > 0 && !unseasoned(s, w);
  if (s.kind === 'plate') return !!work.picks[s.slot.key];
  return !unseasoned(s, w);
}
export const finished = (task, work) => work.at >= task.steps.length;

const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;

/** Burning, when the room plays with it: how long hot food may be left alone, then how long until it is black, by low / medium / high fire (seconds). */
const GRACE = [20, 12, 8], CHAR = [30, 20, 13], RAMP = 6, SCORCHES = ['wok', 'pan', 'grill', 'fryer', 'oven'];
/** How fast the food burns now, per second, when nobody touched it for `idle` seconds. Frying by the clock is left alone on purpose, so it gets longer. */
export function charring(s, w, idle) {
  if (s?.kind !== 'cook' || (w.heat ?? null) === null || !w.added.length || !SCORCHES.includes(s.vessel)) return 0;
  const over = idle - GRACE[w.heat] - (VERBS[s.verb].timed || s.verb === 'sear' ? 4 : 0);
  return over <= 0 ? 0 : Math.min(1, over / RAMP) / CHAR[w.heat]; // slowly at first
}
/** The worst burn of the whole dish, 0 to 1. */
export const burnOf = (work) => Math.max(0, ...work.st.map((w) => w?.burn ?? 0));

/** Apply one action by the cook. Returns false, and changes nothing, if it is not allowed now. */
export function apply(task, work, act) {
  const s = task.steps[work.at], w = work.st[work.at];
  if (!s || !act || typeof act !== 'object') return false;
  switch (act.k) {
    case 'pick': {
      const list = s.kind === 'pick' ? s.slots : s.kind === 'plate' ? [s.slot] : [];
      if (!list.some((x) => x.key === act.slot && x.opts.includes(act.id))) return false;
      work.picks[act.slot] = act.id; return true;
    }
    case 'cut':
      if (s.kind !== 'chop' || byHand(task, work.picks, s) || nextPrep(task, work.picks, s, w) || !num(act.at, 0.01, 0.99)) return false;
      {
        const id = resolve(task, work.picks, s.item), at = cutSpot(id, w, act.at, act.x, s.cooked), list = act.x ? (w.cross ??= []) : w.cuts; w.n = chops(w) + 1;
        if (at !== null) { list.push(at); list.sort((a, b) => a - b); }
        else if (!SAWN.has(id)) { const f = w.fine ??= Array(ZONES).fill(0); if (!act.x) f[Math.min(ZONES - 1, Math.floor(act.at * ZONES))]++; else for (let k = 0; k < 3; k++) f[f.indexOf(Math.min(...f))]++; } // across, the blade goes through all of them
      } return true;
    case 'prep': {
      const next = nextPrep(task, work.picks, s, w);
      if (!next || act.step !== next) return false;
      (w.prep ??= []).push(next); return true; // a room from before this step had no list
    }
    case 'more': // the next one onto the board
      if (act.n !== (w.past?.length ?? 0) || !mayMore(task, work.picks, s, w)) return false; // `n` makes a double tap harmless
      (w.past ??= []).push({ n: chops(w), cuts: w.cuts, prep: w.prep, ...(w.cross?.length && { cross: w.cross }), ...(w.fine && { fine: w.fine }) });
      w.n = 0; w.cuts = []; delete w.cross; delete w.fine; w.prep = resolve(task, work.picks, s.item) === 'garlic' ? ['break'] : []; return true; // the head of garlic is broken only once
    case 'egg':
      if (s.kind !== 'cook' || !s.eggs || (s.oil && !w.oil) || !num(act.q, 0, 1) || w.eggs.length >= 6) return false;
      w.eggs.push(act.q); if (!w.added.includes('egg')) w.added.push('egg'); return true;
    case 'heat':
      if (s.kind !== 'cook' || !(s.heat ? [0, 1, 2].includes(act.v) : 'preset' in s && act.v === s.preset)) return false;
      w.heat = act.v; return true;
    case 'burn': // only ever gets worse; starting over is the way back
      if (s.kind !== 'cook' || act.at !== work.at || w.heat === null || !w.added.length || !num(act.v, 0, 1) || act.v <= (w.burn ?? 0)) return false;
      w.burn = act.v; return true;
    case 'oil':
      if (s.kind !== 'cook' || !s.oil || w.oil) return false;
      w.oil = true; return true;
    case 'add':
      if (s.kind !== 'cook' || !s.items.includes(act.ref) || w.added.includes(act.ref) || !inTray(s, act.ref) || (s.oil && !w.oil) || (s.hot && w.heat === null)) return false;
      w.added.push(act.ref); if (s.hot) { w.hot = w.heat; w.warm = num(act.warm, 0, 1) ? act.warm : 1; } return true; // how hot the pan was when it went in
    case 'dry': // patted dry before anything sticks to it
      if (s.kind !== 'season' || !s.on || w.dry) return false;
      w.dry = true; return true;
    case 'flip': // the side that was down had `s` seconds
      if (s.kind !== 'cook' || !VERBS[s.verb].doneness || missing(s, w) || !num(act.s, 0.1, 60) || w.count >= 12) return false;
      (w.sides ??= []).push(Math.round(act.s * 10) / 10); w.count = w.sides.length; return true;
    case 'count': // one more toss / stir / flip / pound
      if (s.kind !== 'cook' || VERBS[s.verb].timed || VERBS[s.verb].doneness || missing(s, w) || w.count >= 30 || (s.verb === 'toss' && act.mode === 'stir')) return false; // in a wok only a toss counts
      w.count++; return true;
    case 'time':
      if (s.kind !== 'cook' || !VERBS[s.verb].timed || missing(s, w) || !num(act.s, 0.1, 60)) return false;
      w.count = Math.round(act.s * 10) / 10; return true;
    case 'spoon': {
      const g = s.kind === 'cook' ? groupOf(s, act.id) : null;
      if (s.kind === 'season' ? !s.bottles.includes(act.id) || (s.on && !w.dry) : !g || (s.oil && !w.oil) || (g.late && !w.count)) return false;
      if ((w.spoons[act.id] ?? 0) >= 9) return false;
      w.spoons[act.id] = (w.spoons[act.id] ?? 0) + 1;
      if (g?.ref && !w.added.includes(g.ref)) w.added.push(g.ref);
      return true;
    }
    case 'reset':
      if (act.at !== work.at) return false;
      for (const x of s.kind === 'pick' ? s.slots : s.kind === 'plate' ? [s.slot] : []) delete work.picks[x.key];
      work.st[work.at] = begin(task, work, work.at); return true;
    case 'done': // `at` makes a double tap harmless
      if (act.at !== work.at || !ready(task, work)) return false;
      do work.at++; while (skipped(task, work.picks, task.steps[work.at])); if (task.steps[work.at]?.stays) work.st[work.at] = begin(task, work, work.at); return true;
  }
  return false;
}

/** 1 for equal pieces, falling to 0 for very uneven ones. */
export function evenness(cuts) {
  const p = [0, ...cuts, 1], sizes = p.slice(1).map((v, i) => v - p[i]), mean = 1 / sizes.length;
  const cv = Math.sqrt(sizes.reduce((t, v) => t + (v - mean) ** 2, 0) / sizes.length) / mean;
  return Math.max(0, Math.min(1, 1 - (cv - 0.12) / 0.6));
}

/** How even the pieces are, counting only the ways that were cut. */
const neat = (w) => { const all = [w.cuts, w.cross].filter((c) => c?.length).map(evenness); return all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0; };
const bottlesOf = (s) => (s.kind === 'season' ? s.bottles : (s.sauces ?? []).flatMap((g) => g.bottles));
/** What the cook really did for each fact; undefined if they never got there. */
function made(task, work, answer) {
  const m = { ...task.given, ...work.picks };
  task.steps.forEach((s, i) => {
    const w = work.st[i], reached = i < work.at;
    if (s.kind === 'cook') { if (s.order) m[s.order] = w.added.length ? w.added : undefined; m[s.count] = w.count || undefined; if (s.heat) m[s.heat] = w.heat ?? undefined; if (s.hot) m[s.hot] = w.hot; if (s.side) { const want = answer?.[s.side] ?? VERBS[s.verb].min; m[s.side] = w.sides?.reduce((a, b) => (Math.abs(b - want) > Math.abs(a - want) ? b : a)); } if (s.eggs) m[s.eggs] = w.eggs.length || undefined; }
    if (s.kind === 'chop' && task.ask.includes(s.key)) m[s.key] = w.cuts?.length ? w.cuts.length + 1 : undefined;
    if (counted(task, s)) m[s.qty] = prepared(task, work.picks, s, w).length || undefined;
    for (const id of bottlesOf(s)) m[`sauce:${id}`] = reached || w.spoons[id] ? w.spoons[id] ?? 0 : undefined;
  });
  return m;
}

function grade(key, want, got, timed, atLeast) {
  if (got === undefined) return 0;
  if (Array.isArray(want)) return want.filter((r, i) => got[i] === r).length / want.length;
  if (typeof want === 'string' || key.endsWith('heat')) return want === got ? 1 : 0;
  const d = atLeast ? Math.max(0, want - got) : Math.abs(want - got);
  return timed ? (d <= 0.7 ? 1 : d <= 1.6 ? 0.5 : 0) : d === 0 ? 1 : d === 1 ? 0.5 : 0;
}

export function score(task, answer, work, { left = 0, peeks = 0, burn = false } = {}) {
  const m = made(task, work, answer);
  const cooks = task.steps.filter((s) => s.kind === 'cook'), timed = new Set([...cooks.filter((s) => VERBS[s.verb].timed).map((s) => s.count), ...cooks.map((s) => s.side)]), least = new Set(cooks.filter((s) => VERBS[s.verb].atLeast).map((s) => s.count)), sides = new Set(cooks.filter((s) => s.side).map((s) => s.count));
  let sum = 0, got = 0;
  const lines = answer.facts.filter((f) => f.secret).map(({ key, w }) => {
    let g = grade(key, answer[key], m[key], timed.has(key), least.has(key)); if (task.level === 0 && g === 0.5 && !key.endsWith(':qty') && !sides.has(key) && typeof answer[key] === 'number') g = 1; // easy forgives being off by one, but a wrong number of things was asked to cost points
    sum += w; got += g * w;
    return { key, want: answer[key], got: m[key] ?? null, g };
  });
  const extra = [];
  task.steps.forEach((s, i) => { for (const [id, n] of Object.entries(work.st[i].spoons ?? {})) if (!(`sauce:${id}` in answer)) extra.push({ id, n }); });
  const accuracy = Math.max(0, got - extra.length * 0.5) / sum;
  const q = [], prepNotes = [];
  task.steps.forEach((s, i) => {
    const w = work.st[i];
    if (s.kind === 'chop' && !skipped(task, work.picks, s)) {
      const all = prepared(task, work.picks, s, w), mean = (f) => q.push(all.length ? all.reduce((t, x) => t + f(x), 0) / all.length : 0);
      if (isShrimpStep(task, work.picks, s)) {
        const steps = PREP[resolve(task, work.picks, s.item)]; mean((x) => (x.prep?.length ?? 0) / steps.length);
        const no = (step) => (all.length ? all.some((x) => !x.prep?.includes(step)) : i < work.at);
        if (steps.includes('peel') && no('peel')) prepNotes.push('ลืมแกะเปลือกกุ้ง!');
        if (steps.includes('split') && no('split')) prepNotes.push('ลืมผ่ากลางตัวกุ้ง!');
        if (no('vein')) prepNotes.push('ลืมเอาขี้กุ้งออก!');
      } else if (s.crush) mean((x) => (x.prep?.length ?? 0) / CRUSH.length);
      else if (ITEMS[resolve(task, work.picks, s.item)]?.[1] === 'mince') mean((x) => Math.min(1, chops(x) / 4)); // coarse or fine mince are both authentic
      else mean((x) => { const n = chops(x); return Math.min(1, n / 4) * (0.45 + 0.55 * Math.max(s.cooked && !x.cross?.length ? 1 : neat(x), Math.min(1, (n - 14) / 16))); }); // minced is even enough
    }
    if (s.hot) { q.push(w.warm ?? 0); if (w.warm < 0.6) prepNotes.push('วางเนื้อตอนกระทะยังไม่ร้อนจัด'); }
    if (s.eggs) q.push(w.eggs.length ? w.eggs.reduce((a, b) => a + b, 0) / w.eggs.length : 0);
  });
  const skill = q.length ? q.reduce((a, b) => a + b, 0) / q.length : 1;
  const time = finished(task, work) ? Math.min(1, left / (COOK_MS * 0.2)) : 0;
  const parts = { accuracy: Math.round(accuracy * 75), skill: Math.round(skill * 15), time: Math.round(time * 10), peeks: -6 * peeks };
  const burnt = burn ? burnOf(work) : 0; if (burn) parts.burn = -Math.round(Math.max(0, burnt - 0.3) / 0.7 * 30); // a little brown costs nothing
  const total = Math.max(0, parts.accuracy + parts.skill + parts.time + parts.peeks + (parts.burn ?? 0));
  return { total, stars: total >= 85 ? 3 : total >= 65 ? 2 : total >= 40 ? 1 : 0, parts, lines, extra, prepNotes };
}

/** How far a steak is cooked, in the seconds of DONENESS: all its minutes in the pan, more over a high fire and less over a low one. Undefined for any other dish. */
export function steakOf(task, work) {
  const i = task.steps.findIndex((s) => s.side); if (i < 0) return undefined;
  const w = work.st[i], next = work.st[i + 1], b = task.steps[i + 1]?.verb === 'baste' && next?.count ? next.count / VERBS.baste.min : 0;
  const m = ((w.sides ?? []).reduce((a, x) => a + x, 0) / VERBS.sear.min + b) * [0.7, 1, 1.25][w.heat ?? 1], MAP = [0, 1, 2, 4, 6, 8, 10, 12], k = Math.min(6.999, m), n = Math.floor(k);
  return MAP[n] + (MAP[n + 1] - MAP[n]) * (k - n);
}

// ---- Words ----
export const itemName = (id) => ITEMS[id]?.[0] ?? '?';
export const sauceName = (id) => SAUCES[id]?.[0] ?? '?';
/** Seconds at the stove as the time in the recipe: '1 นาที', '1:24 นาที'. */
export const clock = (sec, verb) => { const t = Math.round(sec / VERBS[verb].min * 60); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
export const minutes = (sec, verb) => `${clock(sec, verb).replace(':00', '')} นาที`;
export const refName = (task, picks, ref) => itemName(resolve(task, picks, ref));

/** Where a fact belongs and how to say its value. `picks` decides what '@meat' is called. */
export function describe(task, picks, key) {
  if (/^garnish\d*$/.test(key)) return { icon: 'plate', title: key === 'garnish' ? 'แต่งจานด้วย' : `แต่งจานรอบ ${key.slice(7)} ด้วย`, say: itemName };
  if (key.startsWith('slot:')) { const s = dishById(task.dish).slots[key.slice(5)]; return { icon: 'pick', title: s[0], say: itemName }; }
  if (key.startsWith('sauce:')) return { icon: 'season', title: sauceName(key.slice(6)), say: (v) => (v ? `${v} ช้อน` : 'ไม่ใส่') };
  const i = Number(key.split(':')[0]), s = task.steps[i], where = s.title ?? VESSELS[s.vessel], what = key.split(':')[1];
  if (what === 'pieces') return { icon: 'chop', title: `${resolve(task, picks, s.item) === 'mango' ? 'ปาด' : 'หั่น'}${refName(task, picks, s.item)}`, say: (v) => `${v} ชิ้น` };
  if (what === 'qty') { const id = resolve(task, picks, s.item); return { icon: 'chop', title: `ใช้${itemName(id)}`, say: (v) => `${v} ${unitOf(id)}` }; }
  if (what === 'eggs') return { icon: 'egg', title: 'ตอกไข่', say: (v) => `${v} ฟอง` };
  if (what === 'inheat') return { icon: 'heat', title: `ไฟตอนวาง${refName(task, picks, s.items[0])}`, say: (v) => HEATS[v] };
  if (what === 'side') return { icon: 'time', title: 'ย่างด้านละ', say: (v) => minutes(v, s.verb) };
  if (what === 'heat') return { icon: 'heat', title: `ไฟตอน${s.title ?? cookTitle(s.verb, s.vessel)}`, say: (v) => HEATS[v] };
  if (what === 'count') return { icon: 'cook', title: s.title ?? cookTitle(s.verb, s.vessel), say: (v) => { const d = VERBS[s.verb].doneness ? doneOf(v, picks?.[s.side]) : null; return VERBS[s.verb].doneness ? `${d ? `${d.name} · ` : ''}ย่าง ${v} ด้าน` : VERBS[s.verb].min ? minutes(v, s.verb) : `${v} ${VERBS[s.verb].unit}`; } };
  return { icon: 'order', title: `ลำดับใส่ (${where})`, say: (v) => v.map((r) => refName(task, picks, r)).join(' → ') };
}
