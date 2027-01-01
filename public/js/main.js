// The game on one device: what the room says, what the player taps, and what is on screen.
import { DISHES, MODES, HEATS, VERBS, DONE, doneOf, STEAK_SAUCES, steakSauceOf, cookTitle, VESSELS, dishById, dishesFor, HIDDEN, READY, readyFor } from './dishes.js';
import { LEVELS, COOK_MS, PEEKS, PEEK_MS, MEMO_MS, prepOf, nextPrep, cutSpot, SAWN, chops, isShrimpStep, chopScale, apply, finished, ready, resolve, unseasoned, itemName, sauceName, refName, describe, fired, missing, inTray, shelfNow, charring, burnOf, prepared, counted, mayMore, unitOf, byHand, steakOf, clock, minutes, skipped } from './rules.js';
import { Kitchen, CAM_VIEWS } from './kitchen.js';
import { loadScene, POT, WOK, BOARD } from './potscene.js';
import { loadPlates } from './garnishscene.js';
import { loadBroth } from './broth.js';
import { loadRice } from './ricebed.js';
import { photoOf, ROOM } from './photo.js';
import { Net, createRoom } from './net.js';
import { Solo } from './solo.js';
import { Echo } from './echo.js';
import { loadModels, loadShapes } from './assets.js';
import { loadBeef, scan, stone } from './steak.js';
import { loadBottles, loadGrill, loadPan, loadPrawn } from './models.js';
import { loadRiver } from './river.js';
import { loadPeel } from './peel.js';
import { CREDITS } from './credits.js';
import { sfx, unlock, setVolume, sizzling, pause as pauseSound } from './audio.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const load = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

const S = {
  v: null, status: 'off', end: null, peekEnd: null, // the room
  task: null, work: null, seq: 0, unacked: [], slot: null, // the cooking, possibly a step ahead of the room
  name: load('cook-name', ''), invited: (new URLSearchParams(location.search).get('r') ?? '').match(/^\d{4}$/)?.[0] ?? '',
  side: 0, warmth: 0, // seconds this side of the steak has had, and how hot the empty pan is
  busy: false, dark: false, volume: Math.min(100, Math.max(0, Number(load('cook-volume', load('cook-sound', '1') === '1' ? 100 : 0)) || 0)), effects: load('cook-effects', '1') === '1', demo: 0, timing: 0,
};
const kitchen = new Kitchen($('gl'), $('spots'), tapSpot);
const on = { message, refused, status(s) { S.status = s; render(); } }, online = new Net(on), alone = new Solo(on);
const echo = new Echo((m) => net.send(m)), here = () => ({ n: S.v.n, at: S.work.at }); // the stirring, for the other player to see
let net = online; // or `alone`, when one person plays both parts

const playing = () => ['intro', 'memo', 'cook'].includes(S.v?.phase);
const isHolder = () => S.v?.seat === S.v?.holder;
const isCook = () => S.v?.phase === 'cook' && !isHolder();
/** The cook, already at the first step, while the other one is still learning the recipe: to look at, nothing can be picked yet. */
const waiting = () => S.v?.phase === 'memo' && !isHolder() && !!S.task;
const canCook = () => isCook() && !S.v.paused && S.status === 'open' && S.task && !finished(S.task, S.work);
const step = () => S.task?.steps[S.work.at];
const mine = () => S.work.st[S.work.at];

// ---- Talking to the room ----
function message(m) {
  if (m.t === 'view') return onView(m.v);
  if (m.t === 'ack') S.unacked = S.unacked.filter((x) => x.seq > m.seq);
  if (m.t === 'stir') {
    if (!S.work || isCook() || S.v?.phase !== 'cook' || m.n !== S.v.n || m.at !== S.work.at || document.body.dataset.screen !== 'watch') return;
    if (m.to) echo.take(m.to); else kitchen.stir(m.mode === 'toss' && step().verb !== 'toss' ? undefined : m.mode);
    return;
  }
  if (m.t === 'act' && S.v?.phase === 'cook') {
    if (m.seq !== S.seq + 1 || !apply(S.task, S.work, m.a)) return net.send({ t: 'act', n: S.v.n, seq: 0 }); // out of step: ask for everything again
    S.seq = m.seq; shown(m.a);
  }
}
// Fetch only this dish's models, while the recipe is still being read.
const idsIn = (o, out = new Set()) => { if (typeof o === 'string') out.add(o); else if (o && typeof o === 'object') Object.values(o).forEach((x) => idsIn(x, out)); return out; };
const ALSO = { rice: ['rice'], somtam: ['cucumber', 'lime', 'shrimp', 'tomato', 'chili', 'peanut', 'dried_shrimp'], tomyum: ['chili', 'green_chili', 'lemongrass', 'galangal', 'kaffir', 'coriander'], side: ['rice', 'ramekin', 'chili'], krapao: ['rice', 'ramekin', 'krapao_egg', 'chili', 'green_chili', 'garlic', 'basil'], noodle: ['thin_noodle'], sushi: ['rice'], dessert: ['sticky_rice'], burger: ['bun', 'tomato', 'lettuce'], skewer: ['cucumber'], pakbung: ['garlic', 'chili'], steak: ['rosemary', 'garlic', 'slate', 'ramekin', 'pepper_sauce', 'cherry', 'broccoli3', 'spears', 'mushroom', 'carrot'] }; // on the plate without being in the recipe
let preloaded = null; loadModels(['board']); loadShapes(['turner', 'chef']); loadBottles();
function preload(v) { const d = playing() && v.dish; if (d && d !== preloaded) { preloaded = d; photoOf(d); const x = dishById(d); loadModels([...idsIn(x), ...(ALSO[x.look[0]] ?? []), ...(x.look[2] ?? [])]); if (x.look[0] === 'tomyum') loadBroth(), loadShapes(['cutlery', 'tybowl', 'champignon', 'river_prawn']); if (idsIn(x).has('shrimp')) loadPrawn(); if (idsIn(x).has('sticky_rice')) loadRice(); if (x.steps.some((t) => t[0] === 'chop' && t[1] === 'river_prawn')) loadRiver(); for (const [k, s] of [['pot', POT], ['wok', WOK]]) if (x.steps.some((t) => t[0] === 'cook' && t[1] === k)) loadScene(s); if (x.steps.some((t) => t[0] === 'chop')) loadScene(BOARD); if (x.steps.some((t) => t[1] === 'grill')) loadGrill(); if (x.steps.some((t) => t[1] === 'pan')) { loadPan(); loadShapes(['paddle', 'cutlery']); scan('carrot_cut', true); stone(); } if (x.steps.some((t) => t[3] === 'sear')) loadBeef(); for (const id of ['garlic', 'onion']) if (idsIn(x).has(id)) loadPeel(id); } if (v.task) loadModels([...idsIn(v.task)]); }
function onView(v) {
  const old = S.v, now = performance.now(), fresh = !old || old.n !== v.n || old.phase !== v.phase;
  if (!old || old.n !== v.n) { kitchen.forget(); station.key = null; }
  S.v = v; preload(v); if (v.task && S.plated !== v.n) { S.plated = v.n; loadPlates([...new Set(v.task.steps.flatMap((x) => x.slot?.opts ?? []))], innerWidth, innerHeight); } S.end = v.left === null || v.paused ? null : now + v.left; S.peekEnd = v.peekLeft ? now + v.peekLeft : null;
  if (v.paused) S.timing = 0;
  if (v.phase === 'cook') {
    if (fresh) { S.unacked = []; S.work = null; }
    S.task = v.task;
    const w = v.work, still = [];
    for (const u of S.unacked) if (u.seq > v.seq && apply(v.task, w, u.a)) still.push({ seq: v.seq + still.length + 1, a: u.a });
    S.unacked = still; S.seq = v.seq + still.length;
    if (JSON.stringify(w) !== JSON.stringify(S.work)) { S.work = w; station.key = null; S.timing = 0; }
    for (const u of still) net.send({ t: 'act', n: v.n, ...u });
  } else { S.unacked = []; S.task = v.task ?? null; S.work = v.work ?? null; if (fresh && v.phase === 'memo') S.slot = null; }
  if (fresh) S.admire = false;
  if (fresh && old) {
    station.key = null;
    if (v.phase === 'memo') sfx.begin();
    if (v.phase === 'cook') sfx.done();
    if (v.phase === 'result') sfx.end(v.result.stars);
    $('panel').scrollTop = 0;
  }
  if ($('ask').open && (!playing() || (old && old.n !== v.n))) $('ask').close();
  S.busy = false;
  render();
  skipEmpty();
}
function refused(code) {
  S.v = null; S.busy = false; S.status = 'off'; S.invited = '';
  history.replaceState(null, '', location.pathname + location.hash);
  toast({ none: 'ไม่พบห้องนี้ ลองเช็กเลขห้องอีกที', full: 'ห้องนี้มีคนครบสองคนแล้ว', replaced: 'ห้องนี้ถูกเปิดจากอีกหน้าจอหนึ่ง' }[code] ?? 'เข้าห้องไม่ได้');
  render();
}
function enter(code) {
  S.busy = true; net.join(code, S.name);
  history.replaceState(null, '', `${location.pathname}?r=${code}${location.hash}`); render();
}

// ---- Cooking ----
function act(a) {
  if (!canCook() || !apply(S.task, S.work, a)) return false;
  if (a.k !== 'burn') { S.idle = 0; if (a.k === 'done' || a.k === 'reset') S.glow = 0; }
  const u = { seq: ++S.seq, a }; S.unacked.push(u); net.send({ t: 'act', n: S.v.n, ...u });
  shown(a); return true;
}
/** An action was applied, by this cook or by the one we are watching. */
function shown(a) {
  if (a.k === 'burn') return kitchen.play(a); // seen, not heard
  const s = step();
  if (a.k === 'done' || a.k === 'reset') { S.slot = null; S.timing = 0; station.key = null; a.k === 'done' ? sfx.done() : sfx.tap(); }
  else {
    if (a.k === 'flip') S.side = 0;
    if (a.k === 'pick' && s.kind === 'pick' && S.slot !== a.slot) { S.slot = a.slot; station(); }
    kitchen.play(a.k === 'more' || a.k === 'cut' ? { ...a, w: mine() } : a);
    ({ more: sfx.add, pick: sfx.pick, cut: () => (!kitchen.saws ? sfx.cut : kitchen.knifeDown >= 1 ? sfx.through : sfx.slice)(), prep: () => (a.step === 'vein' ? sfx.vein : a.step === 'break' ? sfx.crack : a.step === 'crush' ? sfx.pound : a.step !== 'peel' ? sfx.cut : isShrimpStep(S.task, S.work.picks, s) ? sfx.peel : sfx.skin)(), egg: sfx.egg, dry: sfx.scrape, flip: () => sfx.toss(true), heat: sfx.fire, add: sfx.add, time: sfx.done, spoon: sfx.pour, oil: sfx.pour, count: () => (s.verb === 'pound' ? sfx.pound() : a.mode === 'stir' ? sfx.scrape() : sfx.toss(mine()?.heat === 2)) })[a.k]?.();
    if (s.kind === 'cook' && (a.k === 'count' || a.k === 'time' || a.k === 'flip')) kitchen.restock(stationDesc()[1]().spots); // some sauces only go in at the end
    if (a.k === 'pick' && s.kind === 'pick') {
      const next = s.slots.find((x) => !S.work.picks[x.key]), at = S.work.at;
      if (next) setTimeout(() => { if (S.work?.at === at && S.slot === a.slot && S.v.phase === 'cook') { S.slot = next.key; render(); } }, 480);
    }
  }
  render(); skipEmpty();
}
/** Nothing to choose here, because the recipe gave it all away. */
function skipEmpty() { const s = isCook() && S.work && step(); if (s && s.kind === 'pick' && !s.slots.length) act({ k: 'done', at: S.work.at }); }
function tapSpot(id) {
  unlock(); if (!canCook()) return;
  const s = step();
  if (s.kind === 'pick') act({ k: 'pick', slot: S.slot, id });
  if (s.kind === 'plate') act({ k: 'pick', slot: s.slot.key, id });
  if (s.kind === 'cook') {
    if (s.oil && !mine().oil) return toast('ใส่น้ำมันก่อนนะ');
    if (s.eggs && id === 'egg') return mine().count ? toast('เริ่มทำไปแล้ว ตอกไข่เพิ่มไม่ได้') : act({ k: 'egg', q: 1 }); // one tap, one egg
    if (s.hot && mine().heat === null) return toast('เปิดไฟอุ่นกระทะก่อน');
    act(s.items.includes(id) ? { k: 'add', ref: id, ...(s.hot && { warm: Math.round(S.warmth * 100) / 100 }) } : { k: 'spoon', id });
  }
  if (s.kind === 'season') { if (s.on && !mine().dry) return toast('ซับเนื้อให้แห้งก่อน'); act({ k: 'spoon', id }); }
}
function work(mode) { // the big button of a cooking or chopping step; mode is 'stir' | 'toss' on wok steps
  if (!canCook()) return; const s = step();
  if (s.kind === 'chop') {
    const w = mine(), next = nextPrep(S.task, S.work.picks, s, w), id = resolve(S.task, S.work.picks, s.item), at = kitchen.knifeAt();
    if (next) return act({ k: 'prep', step: next });
    if (byHand(S.task, S.work.picks, s)) return;
    return act(kitchen.facing() ? { k: 'cut', x: 1, at: cutSpot(id, w, at, 1) ?? at } : { k: 'cut', at: cutSpot(id, w, at, 0, s.cooked) ?? at }); // the way the camera looks is the way it is cut
  }
  if (s.kind === 'season' && s.on && !mine().dry) return act({ k: 'dry' });
  if (s.kind !== 'cook') return;
  if (VERBS[s.verb].doneness) return !missing(s, mine()) && act({ k: 'flip', s: Math.min(60, Math.max(0.1, Math.round(S.side * 100) / 100)) });
  const m = mode === true ? 'toss' : (mode === 'stir' || mode === 'toss' ? mode : undefined);
  if (missing(s, mine()) || (s.verb === 'toss' && m === 'stir')) { // stirring a wok never counts, tossing it early does not count yet; both look the same
    if (!VERBS[s.verb].timed && (mine().added.length || (m === 'stir' && mine().oil))) { // the oil alone can be stirred too
      S.idle = 0; kitchen.stir(m); net.send({ t: 'stir', ...here(), mode: m ?? 'toss' });
      if (s.verb === 'pound') sfx.pound();
      else if (m === 'stir') sfx.scrape();
      else sfx.toss(mine().heat === 2);
    }
    return;
  }
  if (!VERBS[s.verb].timed) return act(m ? { k: 'count', mode: m } : { k: 'count' });
  if (S.timing) return stopTimer();
  S.idle = 0; S.timing = performance.now(); kitchen.running = true; sfx.fire(); render();
}
function stopTimer() { const t = Math.min(60, Math.max(0.1, (performance.now() - S.timing) / 1000)); S.timing = 0; act({ k: 'time', s: t }); }

// ---- What the counter shows ----
const picksOf = (answer) => Object.fromEntries(Object.entries(answer).filter(([k]) => k.startsWith('slot:') || k === 'garnish'));
const soyOf = (work) => work ? work.st.reduce((n, x) => n + (x?.spoons?.soy ?? 0) + (x?.spoons?.dark_soy ?? 0) * 1.5, 0) : undefined;
/** What can be seen on the plate: the chosen things first, then the rest of what was cooked. Pastes and liquids are not pieces. */
function foodsOf(dish, picks = {}) {
  const cooks = dish.steps.filter((s) => s[0] === 'cook'), paste = cooks.some((s) => s[2].some((x) => /_paste$/.test(x)));
  const cooked = cooks.filter((s) => !(paste && s[1] === 'mortar')).flatMap((s) => s[2]);
  const refs = [...Object.keys(dish.slots).map((k) => '@' + k), ...cooked, ...(dish.fresh ?? [])];
  return [...new Set(refs.map((r) => (r[0] === '@' ? picks[`slot:${r.slice(1)}`] ?? dish.slots[r.slice(1)][1] : r)))].filter((id) => !HIDDEN.has(id));
}
const hotDish = (d) => d.steps.some((s) => s[0] === 'cook' && !['mortar', 'bowl', 'mat'].includes(s[1])); // a som tam does not steam
const dishDesc = (id, picks, garnish, extra) => { const d = dishById(id); return { kind: 'dish', dish: id, look: d.look, foods: foodsOf(d, picks), garnish: garnish ?? d.steps.at(-1)[1], extra, steam: hotDish(d), leaf: d.mode === 'th' && !['krapao', 'tomyum', 'khao_pad'].includes(id), sticks: ['padseeew', 'yum_woonsen', 'ramen', 'sushi', 'bibimbap', 'mapo'].includes(id) }; };
const allPicks = () => ({ ...S.task.given, ...S.work.picks });
/** How big the cook cut each thing, in the wok and on the plate alike. */
function cutsNow() {
  const by = {}; S.task.steps.slice(0, S.work.at).forEach((x, i) => { if (x.kind !== 'chop' || x.crush || x.cooked) return; const id = resolve(S.task, S.work.picks, x.item); const all = id && !['shrimp', 'river_prawn'].includes(id) ? prepared(S.task, S.work.picks, x, S.work.st[i]) : []; if (all.length) by[id] = all.reduce((n, w) => n + chopScale(chops(w)), 0) / all.length; });
  return by;
}
const burnNow = () => { const i = S.task.steps.findIndex((s) => s.side); return S.v.settings.burn ? burnOf(i < 0 ? S.work : { st: S.work.st.slice(0, i + 2) }) : 0; }; // a sauce that burns does not burn the steak
const searNow = () => (S.task && S.work ? steakOf(S.task, S.work) : undefined);
const sauceNow = () => { const i = S.task?.steps.findIndex((s) => s.vessel === 'pan' && s.items?.includes('stock') && s.items?.includes('sauce_mix')) ?? -1; return i >= 0 ? steakSauceOf(S.work?.st[i]?.spoons) : undefined; };
const served = () => ({ soy: soyOf(S.work), cuts: cutsNow(), burn: burnNow(), sear: searNow(), sauce: sauceNow() });

function stationDesc() {
  const v = S.v, item = (id) => ({ id, item: id, label: itemName(id) });
  if (!v) { const id = READY[S.demo % READY.length]; return ['dish' + id, () => dishDesc(id)]; }
  if (v.phase === 'lobby' || !S.task) return ['table', () => ({ kind: 'pick', spots: [], dish: undefined })]; // the finished plate is not shown before it is made
  if (v.phase === 'result') return [`result${v.n}`, () => ({ ...dishDesc(v.dish, allPicks(), allPicks().garnish, served()), still: true, undone: S.work.at < S.task.steps.length })];
  const s = step(), w = mine(), k = `${v.n}/${S.work.at}`;
  if (!s) return [k, () => ({ ...dishDesc(v.dish, allPicks(), allPicks().garnish, served()), still: true })];
  if (s.kind === 'pick') {
    if (!s.slots.some((x) => x.key === S.slot)) S.slot = (s.slots.find((x) => !S.work.picks[x.key]) ?? s.slots[0])?.key;
    const slot = s.slots.find((x) => x.key === S.slot);
    return [`${k}/${S.slot}`, () => ({ kind: 'pick', spots: (slot?.opts ?? []).map(item), sel: S.work.picks[S.slot] })];
  }
  const ref = (r) => resolve(S.task, S.work.picks, r);
  const done = S.task.steps.slice(0, S.work.at).filter((x) => x.kind === 'cook' && ('heat' in x || 'preset' in x)).flatMap((x) => x.items.filter((i) => inTray(x, i)));
  const cutScales = cutsNow();
  // the same wok or mortar goes on with what is in it already
  const past = []; if (s.stays || s.verb === 'rest') { for (let i = S.work.at - 1; i >= 0 && S.task.steps[i].kind === 'cook' && (s.verb === 'rest' || S.task.steps[i].vessel === s.vessel); i--) past.unshift(i); } else if (['toss', 'pound'].includes(s.verb)) for (let i = S.work.at - 1; i >= 0; i--) { const x = S.task.steps[i]; if (x.kind !== 'cook' || x.vessel !== s.vessel || x.verb !== s.verb) break; past.unshift(i); }
  const stays = past.flatMap((i) => S.task.steps[i].items).filter((r) => ref(r) && !r.startsWith('sauce') && !(s.verb === 'rest' && HIDDEN.has(ref(r)))).map((r) => ['old:' + r, ref(r)]), before = past.flatMap((i) => Object.entries(S.work.st[i].spoons));
  return [k, () => ({
    chop: () => ({ kind: 'chop', item: ref(s.item), cuts: w.cuts, prep: w.prep, past: w.past, cross: w.cross, fine: w.fine, crush: !!s.crush, cooked: !!s.cooked, sear: searNow(), burnt: burnNow() }),
    cook: () => ({ kind: 'cook', look: dishById(v.dish).look[0], given: w.count ? [] : (dishById(v.dish).steps[S.work.at][6]?.sauces ?? []).filter((g) => !g.late).flatMap((g) => g.ids).map((id) => [id, S.task.given[`sauce:${id}`]]).filter((x) => x[1]), vessel: s.vessel, verb: s.verb, cracks: !!s.eggs, spots: [...s.items.filter((r) => inTray(s, r) || (s.eggs && r === 'egg')).map((r) => ({ id: r, item: ref(r), label: itemName(ref(r)) })), ...shelfNow(s, w).flatMap((g) => g.bottles).map((id) => ({ id, sauce: id, label: sauceName(id) }))],
      items: Object.fromEntries([...s.items.map((r) => [r, ref(r)]), ...stays]), cutScales, added: w.added, stays, before, sear: searNow(), sides: (s.stays || s.verb === 'rest' ? S.work.st[past[0]] : w).sides?.length ?? 0, done: [...done, ...(s.verb === 'toss' ? stays.map((x) => x[0]) : [])], heat: w.heat, burn: S.v.settings.burn ? Math.max(w.burn ?? 0, ...past.map((i) => S.work.st[i].burn ?? 0)) : 0, count: w.count, needsOil: !!s.oil, oil: w.oil, eggs: w.eggs, spoons: w.spoons }),
    season: () => ({ kind: 'season', on: s.on, dry: w.dry, spots: s.bottles.map((id) => ({ id, sauce: id, label: sauceName(id) })), spoons: w.spoons }),
    plate: () => ({ kind: 'plate', look: dishById(v.dish).look, foods: foodsOf(dishById(v.dish), allPicks()), spots: s.slot.opts.map(item), garnish: S.work.picks[s.slot.key], steam: hotDish(dishById(v.dish)), extra: served(), from: S.task.steps.some((x) => x.side) ? 'board' : S.task.steps.slice(0, S.work.at).findLast((x) => x.kind === 'cook')?.vessel }),
  })[s.kind]()];
}
kitchen.again = () => { station.key = null; station(); };
function station() {
  const [key, make] = stationDesc();
  if (key === station.key) return;
  station.key = key;
  kitchen.live = isCook(); kitchen.sweep = S.task?.sweep ?? 6;
  kitchen.show({ dish: S.v?.dish, ...make() }); if (kitchen.serving) sfx.scrape();
  if (S.v?.phase === 'cook' || waiting()) kitchen.warm([...new Set(S.task.steps.filter((x) => x.kind === 'cook').flatMap((x) => [...x.items.map((r) => resolve(S.task, S.work.picks, r)), ...(x.sauces ?? []).flatMap((g) => g.bottles.map((id) => `#${id}`))]))].filter(Boolean));
}

// ---- Pieces of page ----
const ICON = {
  cut: '<svg class="ic" viewBox="0 0 24 24"><path d="M3 15L18 3c2.500 3 2 7-2 10l-4 3zM12 16l-5 5"/></svg>',
  time: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 8.500V13l3 2M9.500 2.500h5"/></svg>',
  pound: '<svg class="ic" viewBox="0 0 24 24"><path d="M4 11h16c0 5-2.500 7-5 8v2H9v-2c-2.500-1-5-3-5-8zM11 11l4-8.500 2.500 1.200L14 11"/></svg>',
  heat: '<svg class="ic" viewBox="0 0 24 24"><path d="M12 3c1 4 5.500 5.500 5.500 11a5.500 5.500 0 01-11 0c0-2.500 1.200-3.800 2.300-5 .4 1.500 1 2.200 1.700 2.500C10 8.500 10.500 5.500 12 3z"/></svg>',
  cook: '<svg class="ic" viewBox="0 0 24 24"><path d="M3 10h13a6.500 6.500 0 01-13 0zM16 11l6-2.500"/></svg>',
};
const pic = (p) => `<img ${p[0] === 'd' ? `src="./dish/${p.slice(2)}.webp"` : `data-pic="${p}"`} alt="" draggable="false">`; // dishes are files, taken by test/bake.mjs
const btn = (what, text, cls = '', more = '') => `<button class="btn ${cls}" data-do="${what}" ${more}>${text}</button>`;
const seg = (what, opts, now) => `<div class="seg" role="group">${opts.map(([v, t]) => `<button data-do="${what}" data-v="${v}" aria-pressed="${String(v) === String(now)}">${t}</button>`).join('')}</div>`;
const chip = (t, cls = '') => `<span class="chip ${cls}">${t}</span>`;
const stars = (n) => `<div class="stars" aria-label="${n} ดาว">${[1, 2, 3].map((i) => `<svg viewBox="0 0 24 24" class="${i <= n ? 'on' : ''}" style="--i:${i}"><path d="M12 2.500l2.900 6.100 6.600.9-4.800 4.600 1.200 6.700L12 17.500l-5.900 3.300 1.200-6.700L2.500 9.500l6.600-.9z"/></svg>`).join('')}</div>`;
const who = (i) => esc(S.v.players[i]?.name ?? 'อีกคน');

function home() {
  const join = S.invited
    ? `${btn('join', `เข้าห้อง ${S.invited}`, 'big', S.busy ? 'disabled' : '')}${btn('uninvite', 'ไม่ใช่ห้องนี้', 'text')}`
    : `${btn('create', S.busy ? 'กำลังเปิดห้อง…' : 'เปิดห้องใหม่', 'big', S.busy ? 'disabled' : '')}
       <form class="join" data-form="join"><input id="code" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="เลขห้อง 4 ตัว" aria-label="เลขห้อง"><button class="btn ghost" ${S.busy ? 'disabled' : ''}>เข้าห้อง</button></form>`;
  return `<div class="hello"><h1>ครัวสองใจ</h1><p>คนหนึ่งจำสูตร อีกคนลงมือทำ<br>เล่นคนละเครื่อง คุยกันให้รู้เรื่อง</p></div>
    <label class="name"><span>ชื่อเชฟ</span><input id="name" maxlength="14" autocomplete="off" value="${esc(S.name)}" placeholder="ใส่ชื่อเล่น"></label>${join}${btn('solo', 'เล่นคนเดียว<small>จำสูตรเอง ทำเอง</small>', 'ghost', S.busy ? 'disabled' : '')}${btn('credits', 'เครดิตโมเดล', 'text small')}`;
}
function streakOf(history = []) {
  let n = 0;
  for (let i = history.length - 1; i >= 0; i--) { if (history[i].stars >= 2) n++; else break; }
  return n;
}
/** One way of playing that is on or off by itself, with what that means right now under its name. */
const way = (what, yes, no, is, name, off, on) => `<button data-do="${what}" data-v="${is ? no : yes}" aria-pressed="${!!is}">${name}<small>${is ? on : off}</small></button>`;
function lobby() {
  const v = S.v, s = v.settings, both = v.players.every((p) => p?.online), st = streakOf(v.history);
  const stTag = st >= 2 ? `<span class="streak-badge">🔥 ติดกัน ${st} จาน</span>` : '';
  const seat = (i) => { const p = v.players[i]; return `<div class="seat ${p?.online ? '' : 'off'}"><b>${p ? esc(p.name) : 'รออีกคน…'}</b><small>${i === v.seat ? 'คุณ · ' : ''}${p && !p.online ? 'หลุดอยู่' : i === v.holder ? 'จำสูตร' : 'ลงมือทำ'}</small></div>`; };
  const top = v.solo ? `<div class="room"><div><small>เล่นคนเดียว</small><strong>เลือกเมนู</strong></div>${stTag}</div>` : `<div class="room"><div><small>เลขห้อง</small><strong>${v.code}</strong></div>${stTag}${btn('share', 'ส่งลิงก์ชวน', both ? 'ghost' : '')}</div>
    <div class="seats">${seat(v.seat)}<button class="round" data-do="swap" aria-label="สลับหน้าที่"><svg viewBox="0 0 24 24"><path d="M4 9h15l-4-4M20 15H5l4 4"/></svg></button>${seat(1 - v.seat)}</div>`;
  return `${top}
    ${seg('mode', Object.entries(MODES), s.mode)}
    <div class="strip" id="strip"><button data-do="dish" data-v="" aria-pressed="${!s.dish}"><span class="dice">?</span><b>สุ่มเมนู</b></button>${dishesFor(s.mode).sort((a, b) => READY.includes(b.id) - READY.includes(a.id)).map((d) => { const open = READY.includes(d.id); return `<button data-do="dish" data-v="${d.id}" aria-pressed="${s.dish === d.id}" ${open ? '' : 'disabled'}>${pic('d:' + d.id)}<b>${d.name}</b>${open ? '' : '<small>เร็วๆ นี้</small>'}</button>`; }).join('')}</div>
    ${seg('level', LEVELS.map((l, i) => [i, `${l.name}<small>${l.note}</small>`]), s.level)}
    <div class="ways">${way('memo', 'free', 'timed', s.memo === 'free', 'จำอิสระ', `จำได้ ${MEMO_MS / 1000} วิ`, 'ไม่จับเวลา')}${way('cooktime', 'free', 'timed', s.cook === 'free', 'ทำอิสระ', 'จับเวลาทำ', 'ไม่จับเวลา')}${way('heatmode', 'on', 'off', s.burn, 'โหมดไหม้', 'ปิดอยู่', 'ระวังไหม้')}</div>
    <div class="foot">${btn('start', both ? 'เริ่มทำอาหาร' : 'รออีกคนเข้าห้อง', 'big', both ? '' : 'disabled')}</div>`;
}
/** The table behind the menu: one picture of a counter, and on it the plate of the dish that is chosen. Only the plate and its name change. */
const COUNTER = { w: 1449, x: 726, y: 701, plate: 723, flat: 0.92 }; // public/menu/table.webp in its own pixels: where the plate stands, how wide it is, how much the view flattens it
const LOW = { steak: 0.25, kai_jiao: 0.4, mango_rice: 0.4 }; // how far below its middle a long plate ends; its name lies on that edge
let plateAt = 0;
function plateOf(id) {
  const el = $('plate'); if (el.dataset.dish === id) return; el.dataset.dish = id; const at = ++plateAt; // only the last tap counts, however the pictures arrive
  const put = document.createElement('div'), img = (src, size) => { const i = new Image(); i.alt = ''; i.draggable = false; i.style.scale = `${size} ${size * (id === 'steak' ? 1 : COUNTER.flat)}`; i.src = src; return i; }, room = (ROOM[id] ?? 1.04) / 1.04;
  const big = img(id ? `./plate/${id}.webp` : './menu/plate.webp', room), small = id && img(`./dish/${id}.webp`, Math.min(room, 1.12 / 1.04)); // the card's picture is here already; the sharp one takes its place when it has come
  if (small) put.append(small); else put.insertAdjacentHTML('beforeend', '<span>?</span>');
  const seen = () => { if (at !== plateAt) return; const old = [...el.children]; el.append(put); $('table').querySelector('b').textContent = id ? dishById(id).name : 'สุ่มเมนู'; $('table').style.setProperty('--low', LOW[id] ?? 0.46); requestAnimationFrame(() => requestAnimationFrame(() => put.classList.add('on'))); setTimeout(() => old.forEach((x) => x.remove()), 320); };
  const sharp = big.decode().then(() => { put.prepend(big); small?.remove(); }).catch(() => {}); (small ? small.decode().catch(() => sharp) : sharp).then(seen);
}
/** The plate stands in the room the menu leaves: the picture slides up under the bar, and only then does the plate get smaller. Sideways the menu has a side of its own. */
function setTable() {
  if (document.body.dataset.screen !== 'lobby') return;
  const p = $('panel').getBoundingClientRect(), bar = $('top').getBoundingClientRect().bottom + 6, side = innerWidth > innerHeight, w = side ? p.left - 12 : innerWidth, end = side ? innerHeight - 24 : p.top - 10, k = w / COUNTER.w;
  const d = Math.min(COUNTER.plate * k, (end - bar - 8) / COUNTER.flat), half = d * COUNTER.flat / 2, y = Math.max(bar + 4 + half, Math.min(bar + COUNTER.y * k, end - half));
  for (const [n, v] of Object.entries({ w, bar, d, x: COUNTER.x * k, y, top: y - COUNTER.y * k })) $('table').style.setProperty(`--${n}`, `${v.toFixed(1)}px`);
}
new ResizeObserver(setTable).observe($('panel'));
/** Behind the cover, while the reader has stopped the game. */
const soon = () => `<div class="hello"><small>จานที่ ${S.v.n}</small><h1>${dishById(S.v.dish).name}</h1></div>`;
/** The whole recipe, step by step. What the cook will ask for stands out; the rest is there so the method makes sense. */
function card() {
  const v = S.v, { task, answer } = v.recipe, picks = picksOf(answer), peek = v.phase === 'cook', raw = dishById(task.dish).steps;
  const fact = (key, text, img = '') => (task.ask.includes(key) ? `<b>${img}${text}</b>` : `<span>${text}</span>`);
  const say = (key) => describe(task, picks, key).say(answer[key]), name = (ref) => refName(task, picks, ref), shot = (ref) => pic('i:' + resolve(task, picks, ref));
  const whole = (id) => (dishById(task.dish).whole?.[id] ? ` ${dishById(task.dish).whole[id]}` : ''); // goes in as it is, so nobody counts it on the board
  const sauce = (id) => fact(`sauce:${id}`, `${sauceName(id)} ${answer[`sauce:${id}`]} ช้อน`, pic('s:' + id));
  const facts = (s, i) => ({
    pick: () => raw[i].slice(1).map((x) => fact(`slot:${x}`, `<small>${dishById(task.dish).slots[x][0]}</small> ${name('@' + x)}`, shot('@' + x))),
    chop: () => [counted(task, s) ? fact(s.qty, say(s.qty)) : '', task.ask.includes(s.key) ? fact(s.key, say(s.key)) : '', s.crush ? '<span>แกะกลีบ · ปอกเปลือก · บุบ</span>' : s.cooked ? '<span>หั่นบางๆ</span>' : isShrimpStep(task, picks, s) ? `<span>${s.item === 'river_prawn' ? 'ผ่ากลางตัว' : 'ปาดหัว · แกะเปลือก'} · ดึงเส้นดำ</span>` : `<span>${prepOf(task, picks, s).length ? `ปอกเปลือก · ${prepOf(task, picks, s).includes('halve') ? 'ผ่าครึ่ง · ' : ''}` : ''}${task.ask.includes(s.key) ? `${cutWord(s)}เป็นแผ่น` : `${cutWord(s)}ละเอียดตามใจ`}</span>`],
    cook: () => {
      const order = s.order && task.ask.includes(s.order), items = s.order ? answer[s.order] : s.items, v = VERBS[s.verb], dn = v.doneness ? doneOf(answer[s.count], answer[s.side]) : null;
      const count = dn ? `${dn.name}${dn.th ? ` (${dn.th})` : ''}</b> <span>${dn.temp}</span> <b>พลิก ${answer[s.count]} ครั้ง` : v.min ? `${v.do} ${minutes(answer[s.count], s.verb)}${v.atLeast ? 'ขึ้นไป' : ''}` : `${v.do} ${answer[s.count]} ${v.unit}`;
      const resolveG = (g) => { const c = g.pick?.find((x) => x.id === answer[`${i}:sauce`]) ?? g.pick?.[0]; return c ? { ...g, title: c.title, ids: c.ids } : g; };
      const groups = raw[i][6].sauces.map(resolveG), pour = (g) => `<small>${g.title}</small> ${g.ids.map(sauce).join(' ')}`;
      const plainItems = items.filter((x) => !groups.some((g) => g.ref === x));
      const fire = `${i}:heat` in answer ? fact(`${i}:heat`, `${s.stays ? 'เปลี่ยนเป็น' : ''}${HEATS[answer[`${i}:heat`]]}`, ICON.heat) : ''; // food that is cooking already gets its sauce first, then the other fire
      return [s.hot ? fact(s.hot, `${HEATS[answer[s.hot]]} จนควันขึ้น`, ICON.heat) : s.stays ? '' : fire, s.oil ? '<span>ใส่น้ำมัน</span>' : '', order ? `<b class="chain">${items.map((x) => `<em>${shot(x)}${name(x)}${whole(x)}</em>`).join('')}</b>` : plainItems.length ? `<span>ใส่ ${plainItems.map((x) => name(x) + whole(x)).join(', ')}</span>` : '',
        s.hot && s.heat ? fact(s.heat, `ลดเป็น${HEATS[answer[s.heat]]}`, ICON.heat) : '', s.eggs ? fact(s.eggs, say(s.eggs), pic('i:egg')) : '', ...groups.filter((g) => !g.late).map(pour), s.stays ? fire : '',
        fact(s.count, count, VERBS[s.verb].timed ? ICON.time : s.verb === 'pound' ? ICON.pound : ICON.cook), s.side ? fact(s.side, `ด้านละ ${minutes(answer[s.side], s.verb)}`, ICON.time) : '', ...groups.filter((g) => g.late).map(pour)];
    },
    season: () => [s.on ? '<span>พักนอกตู้เย็น 30 นาที · ซับให้แห้ง · ทาทั้งสองด้าน</span>' : '', ...raw[i][2].map(sauce)],
    plate: () => [...task.steps.filter((x) => x.kind === 'plate').map(({ slot: { key } }) => fact(key, `${name(answer[key])}${dishById(task.dish).serve?.[answer[key]] ? ` ${dishById(task.dish).serve[answer[key]]}` : ''}`, shot(answer[key]))), dishById(task.dish).beside ? `<span>กับ${dishById(task.dish).beside}</span>` : ''],
  })[s.kind]().join(' ');
  const head = (s, i) => ({ pick: () => 'เลือกของ', chop: () => (isShrimpStep(task, picks, s) ? 'เตรียมกุ้ง' : `${cutWord(s)}${name(s.item)}`), cook: () => (answer[`${i}:sauce`] && STEAK_SAUCES[answer[`${i}:sauce`]] ? `ทำ${STEAK_SAUCES[answer[`${i}:sauce`]].title}` : s.title ?? cookTitle(s.verb, s.vessel)), season: () => s.title ?? 'ปรุงรส', plate: () => 'แต่งจาน' })[s.kind]();
  let no = 0; const rows = task.steps.map((s, i) => skipped(task, picks, s) || (s.kind === 'plate' && s.slot.key !== 'garnish') ? '' /* every garnish is on one line */ : `<li><i>${++no}</i><div><h3>${head(s, i)}</h3><p>${facts(s, i)}</p></div></li>`).join('');
  return `<div class="card"><div class="cardtop"><h2>${dishById(task.dish).name}</h2><small>${peek ? 'แอบดูได้แป๊บเดียว' : `จานที่ ${v.n} · ${v.solo ? 'จำให้ครบ แล้วลงมือทำเอง' : `คุณเป็นคน<b>จำสูตร</b> แล้วบอก ${who(1 - v.seat)}`}`}</small></div>${v.free && !peek ? '' : '<div class="bar"><i id="bar"></i></div>'}<ul>${rows}</ul>${peek ? '' : btn('ready', 'จำได้แล้ว เริ่มเลย', 'big')}</div>`;
}
const sawing = () => { const s = step(); return s?.kind === 'chop' && !s.crush && SAWN.has(resolve(S.task, S.work.picks, s.item)) && !nextPrep(S.task, S.work.picks, s, mine()); };
const isMinceItem = (id) => ['pork_mince', 'chicken_mince', 'beef_mince'].includes(id);
const cutWord = (s) => { const id = S.task && S.work ? resolve(S.task, S.work.picks, s.item) : s.item; return s.crush ? 'บุบ' : s.cooked ? 'หั่น' : id === 'mango' ? 'ปาด' : ['papaya', 'garlic'].includes(id) || isMinceItem(id) ? 'สับ' : SAWN.has(id) ? 'เฉือน' : 'หั่น'; };
const ASK = { pieces: 'ปาดกี่ชิ้น', eggs: 'กี่ฟอง', heat: 'ใช้ไฟแค่ไหน', order: 'ใส่อะไรก่อนหลัง' };
const PREP_BTN = { shrimp: { head: 'ปาดหัวกุ้ง', peel: 'แกะเปลือกกุ้ง', vein: 'ผ่าหลังดึงเส้นดำ' }, river_prawn: { split: 'ผ่ากลางตัวกุ้ง', vein: 'ดึงเส้นดำ' }, garlic: { break: 'แกะกลีบกระเทียม', peel: 'ปอกเปลือกกระเทียม', crush: 'บุบกระเทียม' }, onion: { trim: 'ตัดหัวตัดท้าย', peel: 'ปอกเปลือกหอม' }, mango: { peel: 'ปอกเปลือกมะม่วง', halve: 'ผ่าครึ่งตามยาว' } };
const PREP_HINT = { shrimp: 'ปาดหัว → แกะเปลือก → ดึงเส้นดำ', river_prawn: 'ผ่ากลางตัว → ดึงเส้นดำ', garlic: 'แกะกลีบ → ปอกเปลือก → สับ', onion: 'ตัดหัวท้าย → ปอกเปลือก → หั่น', mango: 'ปอกเปลือก → ผ่าครึ่งตามยาว → ปาดขวางเป็นชิ้น' };
/** Food that is ready for the knife can be cut from another side. */
const canTurn = () => { const s = step(); return s?.kind === 'chop' && !byHand(S.task, S.work.picks, s) && !nextPrep(S.task, S.work.picks, s, mine()); };
/** What the cook has to ask for in this step. The screen never shows a value from the recipe. */
function hints() {
  const { task, work: { at } } = S, s = task.steps[at], raw = dishById(task.dish).steps[at], out = [];
  const fact = (key, ask, free) => out.push(task.ask.includes(key) ? chip(`ถาม: ${ask}`, 'ask') : chip(free));
  if (s.kind === 'pick') { out.push(chip('ถาม: ใช้อะไร', 'ask')); if (s.slots.length < raw.length - 1) out.push(chip('อย่างอื่นเตรียมให้แล้ว')); }
  if (s.kind === 'chop') { const id = resolve(task, S.work.picks, s.item); if (counted(task, s)) out.push(chip(`ถาม: ใช้กี่${unitOf(id)}`, 'ask')); if (task.ask.includes(s.key)) out.push(chip(`ถาม: ${ASK.pieces}`, 'ask')); out.push(chip(s.crush ? 'แกะกลีบ → ปอกเปลือก → บุบ' : isShrimpStep(S.task, S.work.picks, s) || nextPrep(task, S.work.picks, s, mine()) ? PREP_HINT[id] : s.cooked ? 'หั่นบางๆ ทีละชิ้น · ลากมีดไปมา หรือแตะครั้งเดียวก็ได้' : isMinceItem(id) ? 'สับกี่ทีก็ได้ แบบหยาบหรือละเอียดตามใจ · หมุนกล้องแล้วสับอีกทางได้' : SAWN.has(id) ? 'ลากมีดไปมาเพื่อเฉือน · แตะครั้งเดียวก็ได้ · หมุนกล้องแล้วเฉือนอีกทางได้' : `${cutWord(s)}กี่ทีก็ได้ สับซ้ำให้ละเอียดได้เรื่อยๆ · หมุนกล้องแล้วหั่นอีกทางได้`)); }
  if (s.kind === 'cook') {
    const t = VERBS[s.verb], unit = t.min ? 'นาที' : t.timed ? 'วินาที' : 'ที';
    if (s.hot) fact(s.hot, 'ไฟตอนวางเนื้อ กับไฟตอนย่าง', '');
    if (s.order) fact(s.order, ASK.order, 'ใส่อะไรก่อนหลังก็ได้');
    if (s.heat && !s.hot) fact(s.heat, ASK.heat, 'ไฟเท่าไรก็ได้');
    if (s.side) fact(s.side, 'ด้านละกี่นาที', '');
    fact(s.count, t.doneness ? 'สุกระดับไหน พลิกกี่ครั้ง' : `${t.do}กี่${unit}`, `${t.do}กี่${unit}ก็ได้ตามใจ`);
    if (s.eggs) fact(s.eggs, `ไข่${ASK.eggs}`, 'ไข่กี่ฟองก็ได้');
    if (s.sauces.length) { out.push(chip(raw[6].sauces.some((g) => g.pick) ? 'ถาม: ซอสอะไร ขวดไหน กี่ช้อน' : 'ถาม: ขวดไหน กี่ช้อน', 'ask')); if (raw[6].sauces.some((g) => (g.ids ?? []).some((id) => `sauce:${id}` in task.given))) out.push(chip('เครื่องปรุงอื่นใส่ให้แล้ว')); }
  }
  if (s.kind === 'season') { out.push(chip('ถาม: ขวดไหน กี่ช้อน', 'ask')); if (raw[2].some((id) => `sauce:${id}` in task.given)) out.push(chip('เครื่องปรุงอื่นใส่ให้แล้ว')); }
  if (s.kind === 'plate') { const [n, all] = plateRound(s); fact(s.slot.key, all > 1 ? `รอบ ${n} แต่งจานด้วยอะไร` : 'แต่งจานด้วยอะไร', 'แต่งจานตามใจ'); }
  return `<div class="hints">${S.v.solo ? out.join('').replaceAll('ถาม:', 'นึก:') : out.join('')}</div>`;
}
/** Which round of dressing the plate this is, and how many there are. */
const plateRound = (s) => { const all = S.task.steps.filter((x) => x.kind === 'plate'); return [all.indexOf(s) + 1, all.length]; };
function title(s) {
  const p = S.work.picks, id = s.kind === 'chop' ? resolve(S.task, p, s.item) : null;
  const minceTitle = { pork_mince: 'สับเนื้อหมู', chicken_mince: 'สับเนื้อไก่', beef_mince: 'สับเนื้อวัว' }[id];
  return { pick: () => `เลือก${s.slots.find((x) => x.key === S.slot)?.label ?? 'ของ'}`, chop: () => (isShrimpStep(S.task, p, s) ? 'เตรียมกุ้ง' : minceTitle ?? `${cutWord(s)}${refName(S.task, p, s.item)}`), cook: () => s.title ?? cookTitle(s.verb, s.vessel), season: () => s.title ?? 'ปรุงรส', plate: () => { const [n, all] = plateRound(s); return all > 1 ? `แต่งจาน รอบ ${n}/${all}` : 'แต่งจาน'; } }[s.kind]();
}
const ordinal = (s, n) => `${unitOf(resolve(S.task, S.work.picks, s.item))}ที่ ${n}`; // which one is on the board; never how many are wanted
function progress(s, w) { // one line saying how far this step is
  if (s.kind === 'chop') {
    const id = resolve(S.task, S.work.picks, s.item);
    const done = counted(S.task, s) ? `<b>${ordinal(s, (w.past?.length ?? 0) + 1)}</b> · ` : '';
    if (byHand(S.task, S.work.picks, s) || nextPrep(S.task, S.work.picks, s, w)) return `${done}${w.prep?.length ?? 0}/${prepOf(S.task, S.work.picks, s).length} ขั้น`;
    const n = chops(w);
    if (isMinceItem(id)) return done + (n === 0 ? 'ยังไม่สับ' : `${n} มีด · ${n <= 4 ? 'หั่นชิ้น' : n <= 10 ? 'สับหยาบ' : n <= 20 ? 'สับพอดี' : 'สับละเอียด'}`);
    return done + (n === 0 ? `ยังไม่${cutWord(s)}` : s.cooked && !w.cross?.length ? `${w.cuts.length} ชิ้นบาง` : S.task.ask.includes(s.key) && !w.cross?.length ? `${w.cuts.length + 1} ชิ้น` : `${n} มีด · ${n <= 2 ? 'ชิ้นใหญ่' : n <= 5 ? 'พอดีคำ' : n < 20 ? 'ละเอียด' : 'ละเอียดมาก'}`);
  }
  if (s.kind === 'cook') {
    const v = VERBS[s.verb];
    if (v.doneness) return `<span id="count">${clock(S.side, s.verb)}</span> <small>พลิกแล้ว ${w.count || 0} ครั้ง</small>`; // never says how done it is
    if (v.min) return `<span id="count">${clock(w.count || 0, s.verb)}</span> ${v.unit}`;
    return `<span id="count">${w.count || 0}</span> ${v.unit}`;
  }
  return '';
}
function cooking() {
  const s = step(); if (!s) return '<p class="wait">กำลังยกเสิร์ฟ…</p>';
  const w = mine(); let ctl = '';
  if (s.kind === 'pick' && s.slots.length > 1) ctl = seg('slot', s.slots.map((x) => [x.key, S.work.picks[x.key] ? `${x.label}<small>${itemName(S.work.picks[x.key])}</small>` : `${x.label}<small>ยังไม่เลือก</small>`]), S.slot);
  if (s.kind === 'chop') {
    const id = resolve(S.task, S.work.picks, s.item), next = nextPrep(S.task, S.work.picks, s, w), over = byHand(S.task, S.work.picks, s) && !next, more = mayMore(S.task, S.work.picks, s, w), another = `${unitOf(id)}ต่อไป`;
    ctl = `<div class="go">${btn('work', next ? PREP_BTN[id][next] : over ? `${unitOf(id)}นี้เสร็จ ✓` : cutWord(s), 'big', over ? 'disabled' : '')}${counted(S.task, s) ? btn('more', another, over && more ? 'big' : '', more ? '' : 'disabled') : ''}<output>${progress(s, w)}</output></div>`;
  }
  if (s.kind === 'season' && s.on) ctl = `<div class="go">${btn('work', w.dry ? 'ซับแห้งแล้ว ✓' : 'ซับเนื้อด้วยทิชชู', 'big', w.dry ? 'disabled' : '')}</div>`;
  if (s.kind === 'cook') {
    const t = VERBS[s.verb], need = missing(s, w), food = w.added.length > 0;
    const fire = s.heat ? seg('heat', HEATS.map((h, i) => [i, h]), w.heat) : 'preset' in s && w.heat === null ? btn('heat', `${ICON.heat} เปิดไฟ<small>${HEATS[s.preset]}</small>`, 'fire', `data-v="${s.preset}"`) : '';
    const oil = s.oil && !w.oil ? btn('oil', 'ใส่น้ำมัน', 'oil') : '';
    const why = t.timed ? { fire: 'เปิดไฟก่อน', oil: 'ใส่น้ำมันก่อน', food: 'ใส่ของให้ครบก่อน' }[need] : food ? '' : 'ใส่ของก่อน';
    const actBtn = t.doneness ? btn('work', need === 'fire' ? 'เปิดไฟก่อน' : need ? 'วางเนื้อก่อน' : 'พลิกเนื้อ', 'big', need ? 'disabled' : '')
      : s.verb === 'toss'
      ? `${btn('stir', 'คน<small>ไม่นับ</small>', 'big stir', why && !w.oil ? 'disabled' : '')}${btn('work', why || (need ? 'โยนกระทะ<small>ใส่ครบจะเริ่มนับ</small>' : 'โยนกระทะ'), 'big', why ? 'disabled' : 'data-v="toss"')}`
      : btn('work', why || (S.timing ? 'หยุด!' : t.timed ? (w.count ? `${t.do}ใหม่` : `เริ่ม${t.do}`) : need ? `${t.do}<small>ใส่ครบแล้วจะเริ่มนับ</small>` : t.do), `big ${S.timing ? 'stop' : ''}`, why ? 'disabled' : '');
    ctl = `${fire || oil ? `<div class="go set">${fire}${oil}</div>` : ''}<div class="go">${actBtn}${need && !t.timed ? '' : `<output>${progress(s, w)}</output>`}</div>`;
  }
  return `<h2>${title(s)}</h2>${hints()}${ctl}<div class="row">${btn('reset', 'เริ่มใหม่', 'ghost')}${S.v.solo ? peekBtn('small') : ''}${btn('done', S.work.at === S.task.steps.length - 1 ? 'เสิร์ฟ' : unseasoned(s, w) && (w.count || s.kind === 'season') ? 'ปรุงรสก่อน' : s.verb === 'baste' ? 'ปิดไฟ ยกขึ้นพัก' : 'เสร็จ ไปต่อ', 'next', ready(S.task, S.work) && !S.timing ? '' : 'disabled')}</div>`;
}
/** The same page while the other one reads: what will be asked for, and no buttons that do anything yet. */
function ahead() {
  const s = step(), slots = s.kind === 'pick' && s.slots.length > 1 ? seg('slot', s.slots.map((x) => [x.key, x.label]), S.slot) : '';
  return `<h2>${title(s)}</h2>${hints()}${slots}<p class="wait">จานที่ ${S.v.n} · คุณเป็นคน<b>ลงมือทำ</b><br>${who(1 - S.v.seat)} กำลังจำสูตรอยู่ เดี๋ยวฟังแล้วค่อยเริ่ม</p>`;
}
const peekBtn = (cls = '', left = PEEKS - S.v.peeks) => btn('peek', left ? `แอบดูสูตร ${PEEK_MS / 1000} วิ<small>เหลือ ${left} ครั้ง −6 คะแนน</small>` : 'แอบดูครบแล้ว', 'ghost ' + cls, left && !S.timing ? '' : 'disabled');
const did = (s, w) => [w.heat !== null && HEATS[w.heat], w.oil && 'ใส่น้ำมันแล้ว', s.eggs && w.eggs.length && `ไข่ ${w.eggs.length} ฟอง`, ...Object.entries(w.spoons).map(([id, n]) => `${sauceName(id)} ${n} ช้อน`)].filter(Boolean).map((x) => chip(x)).join('');
function watching() {
  const s = step(), p = s && progress(s, mine());
  return `<small>${who(1 - S.v.seat)} กำลัง</small><h2>${s ? title(s) : 'ยกเสิร์ฟ'}${p ? ` <output>${p}</output>` : ''}</h2>
    ${s?.kind === 'cook' ? `<div class="hints">${did(s, mine())}</div>` : ''}<p>บอกสูตรจากความจำ ดูในจอว่าทำถูกไหม</p>${peekBtn()}`;
}
const burntWords = (b) => b <= -20 ? ['ไหม้ดำเลย ลองใหม่อีกจาน', '🔥 เผลอแป๊บเดียว ไหม้ทั้งกระทะ'] : b <= -5 ? ['ไหม้ไปหน่อย รอบหน้าอย่าทิ้งไว้บนไฟ', '🔥 หอมไหม้ เกือบเอาไม่อยู่'] : null;
function duoTitle(r, peeks, solo) {
  const burnt = burntWords(r.parts.burn ?? 0); if (burnt) return burnt[1];
  if (r.stars === 3 && !peeks && r.parts.time >= 7) return solo ? '🔥 เชฟกระทะเหล็กตัวจริง' : '🔥 คู่หูเชฟกระทะเหล็ก';
  if (r.stars === 3) return solo ? '✨ ความจำทองคำ เป๊ะทุกคำ' : '✨ จำแม่น ผัดเป๊ะ รู้ใจสุดๆ';
  if (r.stars === 2 && r.extra.length >= 2) return '🧂 เชฟสายฟิวชันสูตรลับ';
  if (r.stars === 2 && peeks) return '👀 แอบดูนิดหน่อย แต่รอดเฉย';
  if (r.stars === 2) return solo ? '👍 ฝีมือดี เกือบเป๊ะแล้ว' : '🤝 คู่หูมือทอง เกือบเป๊ะแล้ว';
  if (r.extra.length >= 1) return '🧪 เชฟสายทดลอง ใส่เกือบทุกขวด';
  return r.stars === 1 ? '🍳 พอกินได้ คราวหน้าเอาใหม่' : '💨 ครัวเกือบไหม้ แต่ใจยังสู้';
}
function extraNote(r, dishName) {
  const notes = [];
  if (r.prepNotes?.length) notes.push(`<div class="callout">${S.task.steps.some((s) => s.hot) ? '🥩' : '🦐'} <b>${esc(r.prepNotes.join(' · '))}</b> — ${S.task.steps.some((s) => s.hot) ? 'รอบหน้ารอให้ควันขึ้นก่อนค่อยวาง' : 'รอบหน้าอย่าลืมเตรียมกุ้งให้ครบ'}นะ!</div>`);
  if (r.parts.burn) notes.push(`<div class="callout">🔥 <b>จานนี้ไหม้</b> — รอบหน้า${S.task.steps.some((s) => s.side) ? 'พลิกให้ทันเวลา' : 'คนหรือโยนบ่อยๆ'} อย่าทิ้งไว้บนไฟนานนะ!</div>`);
  if (r.extra.length) {
    const names = r.extra.slice(0, 2).map((x) => sauceName(x.id)).join(' กับ ');
    notes.push(`<div class="callout">เผลอใส่ <b>${esc(names)}</b> ลงใน${esc(dishName)} — เปิดเมนูฟิวชันใหม่ประจำร้านเลยนะ!</div>`);
  }
  return notes.join('');
}
function result() {
  const { result: r, history, peeks = 0 } = S.v, dishName = dishById(S.v.dish).name;
  const want = Object.fromEntries(r.lines.map((l) => [l.key, l.want])), got = { ...allPicks(), ...Object.fromEntries(r.lines.map((l) => [l.key, l.got])) };
  const lines = r.lines.map((l) => {
    const a = describe(S.task, want, l.key), b = describe(S.task, got, l.key), ok = l.g === 1;
    return `<li class="${ok ? 'ok' : l.g > 0 ? 'near' : 'bad'}"><span>${a.title}</span><b>${a.say(l.want)}</b>${ok ? '' : `<em>ทำไป ${l.got === null ? '—' : b.say(l.got)}</em>`}</li>`;
  }).join('') + r.extra.map((x) => `<li class="bad"><span>${sauceName(x.id)}</span><b>ไม่ต้องใส่</b><em>ใส่ไป ${x.n} ช้อน</em></li>`).join('');
  const part = (t, v, max) => `<div><small>${t}</small><b>${v}${max ? `<i>/${max}</i>` : ''}</b></div>`;
  const all = history.length, avg = Math.round(history.reduce((t, h) => t + h.total, 0) / all), st = streakOf(history);
  return `<div class="res-head"><div class="score">${stars(r.stars)}<div class="score-main"><strong>${r.total}</strong><div><h2>${dishName}</h2><p>${burntWords(r.parts.burn ?? 0)?.[0] ?? ['ยังไม่ลงตัว ลองใหม่อีกจาน', 'พอกินได้ คราวหน้าคุยกันอีกนิด', 'อร่อย เกือบเป๊ะแล้ว', 'เป๊ะทุกคำ รู้ใจกันสุดๆ'][r.stars]}</p></div></div><div class="duo-tags"><span class="duo-badge">${duoTitle(r, peeks, S.v.solo)}</span>${st >= 2 ? `<span class="streak-badge">🔥 อร่อยติดกัน ${st} จาน!</span>` : ''}</div></div>
    <div class="parts">${part('ตรงสูตร', r.parts.accuracy, 75)}${part('ฝีมือ', r.parts.skill, 15)}${part('เวลา', r.parts.time, 10)}${r.parts.peeks ? part('แอบดู', r.parts.peeks) : ''}${r.parts.burn ? part('ไหม้', r.parts.burn) : ''}</div></div>
    <div class="res-scroll">${extraNote(r, dishName)}<ul class="lines">${lines}</ul>${all > 1 ? `<p class="avg">${S.v.solo ? 'ทำมาแล้ว' : 'ทำด้วยกันมา'} ${all} จาน เฉลี่ย ${avg} คะแนน</p>` : ''}</div>
    <div class="foot row">${btn('lobby', 'เลือกเมนู', 'ghost')}${btn('admire', 'ถัดไป')}</div>`;
}
/** After the score: only the dish, and one button. If the other player has gone it leads to the menu, so nobody gets stuck here. */
function dish() { return btn(S.v.players.every((p) => p?.online) ? 'start' : 'lobby', 'ไปต่อ', 'big'); }

// ---- Drawing the page ----
const last = new Map(), pics = [];
function html(el, text) {
  if (last.get(el) === text) return; last.set(el, text);
  const strip = $('strip')?.scrollLeft, down = $('strip')?.scrollTop, top = el.scrollTop; el.innerHTML = text;
  if (down && $('strip')) $('strip').scrollTop = down;
  if (strip && $('strip')) $('strip').scrollLeft = strip; el.scrollTop = top;
  for (const img of el.querySelectorAll('img[data-pic]')) draw(img, true) || pics.push(img);
}
/** Small pictures come from the same 3D models; new ones are made one per frame so the page stays smooth. */
function draw(img, cachedOnly) {
  const [k, id] = img.dataset.pic.split(':');
  if (cachedOnly && !kitchen.thumbs.has(k + id)) return false;
  img.src = k === 'i' ? kitchen.itemPic(id) : kitchen.saucePic(id);
  return true;
}
kitchen.onModels = () => { for (const img of document.querySelectorAll('img[data-pic]')) if (!kitchen.thumbs.has(img.dataset.pic.replace(':', '')) && !pics.includes(img)) pics.push(img); };
function fitCard() { // a long recipe on a short screen shrinks a little, so nothing hides below the edge
  const p = $('panel'), ul = p.querySelector('.card ul'); if (!ul) return;
  let z = 1; ul.style.zoom = '';
  while (z > 0.7 && p.scrollHeight - p.clientHeight > 1) { z -= 0.04; ul.style.zoom = z; }
}
document.fonts?.ready.then(fitCard); document.fonts?.addEventListener?.('loadingdone', fitCard); // Thai fonts arrive in pieces, after the card is first drawn
function render() {
  const v = S.v, reading = !!v?.recipe;
  const screen = !v ? 'home' : reading ? 'card' : v.phase === 'cook' ? (isHolder() ? 'watch' : 'cook') : waiting() ? 'cook' : v.phase === 'result' && S.admire ? 'dish' : v.phase;
  document.body.dataset.screen = screen;
  document.body.dataset.step = (v?.phase === 'cook' || waiting()) && S.work && step() ? step().kind : ''; document.body.toggleAttribute('data-wait', waiting());
  if (!['cook', 'watch'].includes(screen) || step()?.kind !== 'cook') document.body.classList.remove('close');
  if (!v || v.phase !== 'cook' || S.work) station();
  html($('panel'), { home, lobby, intro: soon, card, memo: soon, watch: watching, cook: waiting() ? ahead : cooking, result, dish }[screen]());
  fitCard(); if (screen === 'lobby') { plateOf(v.settings.dish || ''); setTable(); }
  html($('where'), !v ? '' : (v.phase === 'cook' || waiting()) && S.work ? `<b>${dishById(v.dish).name}</b><span class="dots">${S.task.steps.map((_, i) => `<i class="${i < S.work.at ? 'did' : i === S.work.at ? 'now' : ''}"></i>`).join('')}</span>` : v.phase === 'lobby' ? '<b>ครัวสองใจ</b>' : v.solo ? '<b>เล่นคนเดียว</b>' : `<b>ห้อง ${v.code}</b>`);
  const views = $('views');
  if (views) { const chop = step()?.kind === 'chop'; views.hidden = !['cook', 'watch'].includes(screen) || !((step()?.kind === 'cook' && step().vessel !== 'pot') || (chop && canTurn())); $('cam-name').textContent = chop ? 'หมุนมุมหั่น' : CAM_VIEWS[kitchen.camView]?.name ?? 'มุม'; }
  menu();
  const lost = v && S.status !== 'open', paused = v?.paused && !lost;
  $('cover').hidden = !(S.dark || lost || paused);
  html($('cover'), S.dark ? `<div><h2>ภาพหายไป</h2><p>เครื่องพักภาพ 3D ไว้ กำลังรอเปิดเกมใหม่ให้เอง ปกติไม่เกิน 2 นาที${v?.solo ? ' แต่จานนี้ต้องเริ่มใหม่' : ''}</p>${btn('again', 'เปิดเกมใหม่')}</div>` : lost ? '<div><h2>สัญญาณหลุด</h2><p>กำลังต่อใหม่ให้อยู่…</p></div>' : v?.held && v.players[1 - v.seat]?.online ? `<div><h2>หยุดเกมอยู่</h2><p>เวลาหยุดไว้ให้แล้ว${v.solo ? '' : ' ใครกดเล่นต่อก็ได้'}</p>${holdBtn()}${btn('menu', 'เปิดเมนู', 'text')}</div>` : paused ? `<div><h2>พักก่อน</h2><p>รอ ${who(1 - v.seat)} กลับเข้ามา เวลาหยุดไว้ให้แล้ว</p>${btn('share', 'ส่งลิงก์ชวนอีกครั้ง', 'ghost')}${btn('leave', 'ออกจากห้อง', 'text')}</div>` : '');
}
const sign = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const SIGN = { hold: sign('<path fill="currentColor" d="M6 4h4v16H6zM14 4h4v16h-4z"/>'), go: sign('<path fill="currentColor" d="M7 4l13 8-13 8z"/>'), again: sign('<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5"/>') };
/** One button that stops the game or lets it go on, whichever fits now. */
const holdBtn = () => (S.v.held ? btn('hold', `${SIGN.go}เล่นต่อ`) : btn('hold', `${SIGN.hold}หยุดเกม`, 'ghost'));
/** What the menu shows. The slider is left alone while a finger is on it. */
function menu() {
  const v = S.v, set = (what, is) => document.querySelector(`#menu [data-do=${what}]`).setAttribute('aria-checked', String(!!is));
  if (document.activeElement !== $('volume')) $('volume').value = S.volume;
  $('volume-now').textContent = S.volume || 'ปิด'; set('effects', S.effects);
  $('menu-room').hidden = !v; if (!v) return;
  set('burn', v.settings.burn); set('free', v.settings.cook === 'free');
  $('menu-play').hidden = $('menu-skip').hidden = !playing();
  html($('menu-play'), holdBtn() + btn('restart', `${SIGN.again}เริ่มใหม่`, 'ghost'));
  html($('skips'), readyFor(v.settings.mode).filter((d) => d.id !== v.dish).map((d) => btn('skip', d.name, 'ghost', `data-v="${d.id}"`)).join('') + btn('skip', 'สุ่มเมนู', 'ghost', 'data-v=""'));
}
let toastTimer;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 3200); }

async function share() {
  const url = `${location.origin}${location.pathname}?r=${S.v.code}`, data = { title: 'ครัวสองใจ', text: `มาทำอาหารด้วยกัน ห้อง ${S.v.code}`, url };
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('คัดลอกลิงก์แล้ว ส่งให้อีกคนได้เลย'); } catch { toast(`เปิด ${location.host} แล้วใส่เลขห้อง ${S.v.code}`); }
}
const saveName = () => { const el = $('name'); if (el) { S.name = el.value.trim().slice(0, 14); keep('cook-name', S.name); } };
function leave() {
  net.leave(); S.v = null; S.task = S.work = null; S.status = 'off'; S.timing = 0;
  if (net === online) { S.invited = ''; history.replaceState(null, '', location.pathname + location.hash); } // playing alone leaves an invitation as it was
  net = online; render();
}
let onYes = null;
function ask(text, no, yes, then) { const d = $('ask'); d.firstElementChild.textContent = text; d.querySelector('[data-do="ask-no"]').textContent = no; d.querySelector('[data-do="ask-yes"]').textContent = yes; onYes = then; d.showModal(); }

const DO = {
  more() { act({ k: 'more', n: mine().past?.length ?? 0 }); },
  async create() { saveName(); S.busy = true; render(); try { enter(await createRoom()); } catch { S.busy = false; toast('เปิดห้องไม่ได้ ลองใหม่อีกที'); render(); } },
  join() { saveName(); enter(S.invited); },
  solo() { saveName(); net = alone; net.join(S.name); },
  again() { location.reload(); },
  uninvite() { saveName(); S.invited = ''; history.replaceState(null, '', location.pathname + location.hash); render(); },
  share, work, stir() { work('stir'); },
  swap() { net.send({ t: 'set', holder: 1 - S.v.holder }); },
  mode(v) { net.send({ t: 'set', mode: v }); },
  level(v) { net.send({ t: 'set', level: Number(v) }); },
  dish(v) { net.send({ t: 'set', dish: v || null }); },
  start() { net.send({ t: 'start', n: S.v.n }); },
  lobby() { net.send({ t: 'lobby', n: S.v.n }); },
  ready() { net.send({ t: 'ready' }); },
  peek() { if (!S.timing) net.send({ t: 'peek' }); },
  slot(v) { S.slot = v; render(); },
  memo(v) { net.send({ t: 'set', memo: v }); },
  oil() { act({ k: 'oil' }); },
  heat(v) { act({ k: 'heat', v: Number(v) }); },
  reset() { act({ k: 'reset', at: S.work.at }); },
  done() { act({ k: 'done', at: S.work.at }); },
  'cam-l'() { if (document.body.dataset.screen === 'result') kitchen.spinPlate(-0.55); else kitchen.nudgeYaw(step()?.kind === 'chop' ? -Math.PI / 2 : -0.34); },
  'cam-r'() { if (document.body.dataset.screen === 'result') kitchen.spinPlate(0.55); else kitchen.nudgeYaw(step()?.kind === 'chop' ? Math.PI / 2 : 0.34); },
  'cam-next'() { if (step()?.kind === 'chop') return kitchen.nudgeYaw(kitchen.quarter() ? -kitchen.targetYaw : Math.PI / 2); kitchen.setView((kitchen.camView + 1) % CAM_VIEWS.length); const el = $('cam-name'); if (el) el.textContent = CAM_VIEWS[kitchen.camView].name; },
  admire() { S.admire = true; render(); },
  menu() { menu(); $('menu').showModal(); },
  'menu-close'() { $('menu').close(); },
  effects() { S.effects = !S.effects; keep('cook-effects', S.effects ? '1' : '0'); kitchen.effects = S.effects; render(); },
  hold() { const on = !S.v.held; if (!net.send({ t: 'pause', n: S.v.n, on })) toast('ยังต่อเน็ตไม่ได้ ลองใหม่อีกที'); else if (!on) $('menu').close(); },
  restart() {
    const { n } = S.v; $('menu').close();
    ask('เริ่มจานนี้ใหม่ตั้งแต่ต้นไหม', 'ทำต่อ', 'เริ่มใหม่', () => { if (!net.send({ t: 'restart', n })) toast('ยังต่อเน็ตไม่ได้ ลองใหม่อีกที'); });
  },
  burn() { net.send({ t: 'set', burn: !S.v.settings.burn }); },
  free() { net.send({ t: 'set', cook: S.v.settings.cook === 'free' ? 'timed' : 'free' }); },
  heatmode(v) { net.send({ t: 'set', burn: v === 'on' }); },
  cooktime(v) { net.send({ t: 'set', cook: v }); },
  skip(v) {
    const { n } = S.v, name = v ? dishById(v).name : 'เมนูใหม่'; $('menu').close();
    ask(`เลิกจานนี้แล้วไปทำ${name}ไหม`, 'ทำต่อ', 'ไปเลย', () => { if (!net.send({ t: 'skip', n, dish: v || null })) toast('ยังต่อเน็ตไม่ได้ ลองใหม่อีกที'); });
  },
  leave() {
    if (playing() && (!S.v.paused || S.v.held)) ask('เลิกทำจานนี้แล้วกลับไปเลือกเมนูไหม', 'ทำต่อ', 'เลิกจานนี้', () => net.send({ t: 'lobby', n: S.v.n }));
    else if (S.v?.solo) leave(); else ask('ออกจากห้องนี้ไหม', 'อยู่ต่อ', 'ออกจากห้อง', leave);
  },
  credits() {
    $('credits').querySelector('.list').innerHTML = `<p>โมเดลเหล่านี้ย่อขนาดและปรับสีแล้วเพื่อใช้ในเกม</p>${CREDITS.map(([n, a, u, l]) => `<p><a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a><br>${esc(a)} · ${esc(l)}</p>`).join('')}<p>โมเดลและพื้นผิวอื่นจาก <a href="https://polyhaven.com" target="_blank" rel="noopener">Poly Haven</a> · CC0</p><p><a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">อ่านสัญญาอนุญาต CC BY 4.0</a></p>`;
    $('credits').showModal();
  },
  'credits-close'() { $('credits').close(); },
  'ask-no'() { $('ask').close(); },
  'ask-yes'() { $('ask').close(); if (S.v) onYes?.(); },
};

// ---- Touch, mouse and keyboard ----
let cutBy = 0; // when a finger last cut by landing: the click that follows it is the same tap
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]'); if (!b || b.disabled) return;
  if (e.detail && cutBy) { cutBy = 0; return; } // whatever button has taken its place by now
  if (!['work', 'more', 'stir', 'done', 'reset', 'heat', 'oil'].includes(b.dataset.do)) sfx.tap();
  DO[b.dataset.do]?.(b.dataset.v);
});
$('volume').addEventListener('input', (e) => { S.volume = Number(e.target.value); keep('cook-volume', S.volume); setVolume(S.volume / 100); $('volume-now').textContent = S.volume || 'ปิด'; });
$('volume').addEventListener('change', () => { sfx.tap(); $('volume').blur(); }); // hear how loud it is now
$('menu').addEventListener('click', (e) => { // a tap beside the menu closes it
  const r = $('menu').getBoundingClientRect(); if (e.target === $('menu') && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) $('menu').close();
});
document.addEventListener('submit', (e) => {
  e.preventDefault(); if (e.target.dataset.form !== 'join') return;
  const code = $('code').value.replace(/\D/g, ''); if (code.length !== 4) return toast('ใส่เลขห้องให้ครบ 4 ตัว');
  saveName(); $('code').blur(); enter(code);
});
document.addEventListener('pointerdown', (e) => {
  cutBy = 0; if (e.target.id === 'stage' && !e.button && canCook() && sawing() && kitchen.onBoard(e.clientX, e.clientY)) { blade = { id: e.pointerId, lx: e.clientX, ly: e.clientY, path: 0, way: 0 }; swipe = null; kitchen.bite(); return; } // the blade is set on the meat
  if (((e.target.id === 'stage' && !(canTurn() && !kitchen.onBoard(e.clientX, e.clientY))) || e.target.closest('[data-do=work]:not([disabled])')) && !e.button && canCook() && step()?.kind === 'chop') { cutBy = 1; work(); return; } // the knife falls as the finger lands
  if (e.target.id === 'stage') swipe = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, at: performance.now(), path: 0, sweep: 0, id: e.pointerId, turn: 0, went: 0, last: null, scrapeAt: 0 };
});
let swipe = null, blade = null; // blade: the finger that saws
const sawTo = (e) => {
  if (!canCook() || !sawing()) { blade = null; return; }
  const dx = e.clientX - blade.lx, dy = e.clientY - blade.ly, way = Math.sign(dx + dy); blade.lx = e.clientX; blade.ly = e.clientY; blade.path += Math.hypot(dx, dy); if (blade.path < 8) return;
  if (way && way !== blade.way && performance.now() - (blade.at ?? 0) > 110) { blade.way = way; blade.at = performance.now(); sfx.saw(way < 0); }
  if (kitchen.saw(dx, dy, Math.min(230, innerWidth * 0.55))) work();
};
// Stirring: the spatula goes wherever the finger goes in the wok; full turns count in a bowl or pot (or drag horizontally on a plated dish to spin it 360°).
document.addEventListener('pointermove', (e) => {
  if (blade?.id === e.pointerId) return sawTo(e);
  if (!swipe || e.pointerId !== swipe.id) return;
  const screen = document.body.dataset.screen;
  if (['result', 'dish', 'lobby', 'home'].includes(screen) || (screen === 'cook' && step()?.kind === 'plate')) {
    const dx = e.clientX - swipe.lx; swipe.lx = e.clientX;
    if (Math.abs(dx) > 0.5) { swipe.went += Math.abs(dx) * 0.05; kitchen.spinPlate(dx * 0.012); }
    return;
  }
  if (screen !== 'result' && canTurn()) { const dx = e.clientX - swipe.lx; swipe.lx = e.clientX; swipe.path += Math.abs(dx); if (swipe.path > 8) { swipe.went = 1; kitchen.nudgeYaw(-dx * 0.009); } return; } // beside the board: the camera goes round it
  if (!canCook()) return; const s = step(); if (s.kind !== 'cook' || !['stir', 'mix', 'toss'].includes(s.verb)) return;
  const moved = Math.hypot(e.clientX - swipe.lx, e.clientY - swipe.ly), now = performance.now(); swipe.lx = e.clientX; swipe.ly = e.clientY; swipe.path += moved; swipe.sweep += moved;
  const free = kitchen.loose; if (free && swipe.path > 6) echo.add(kitchen.follow(e.clientX, e.clientY), here());
  if (s.verb === 'toss') { // any way of stirring will do here, it only works the sauce in
    if (swipe.path > 6 && now - swipe.scrapeAt > 170 && moved > 2) { swipe.scrapeAt = now; sfx.scrape(); }
    if (swipe.sweep > innerWidth * 0.9) { swipe.sweep = 0; work('stir'); } return;
  }
  const m = kitchen.middle(), dx = e.clientX - m.x, dy = (e.clientY - m.y) * 1.4; if (Math.hypot(dx, dy) < 14) { swipe.last = null; return; }
  const a = Math.atan2(dy, dx);
  if (swipe.last !== null) {
    const d = Math.atan2(Math.sin(a - swipe.last), Math.cos(a - swipe.last));
    swipe.turn += d; swipe.went += Math.abs(d);
    if (!free) kitchen.swirl(-d, a);
    if (Math.abs(swipe.turn) >= Math.PI * 2) { swipe.turn -= Math.sign(swipe.turn) * Math.PI * 2; work('stir'); }
  }
  swipe.last = a;
});
document.addEventListener('pointerup', (e) => {
  if (blade?.id === e.pointerId) { const tap = blade.path < 8; blade = null; if (tap && canCook() && sawing()) work(); return; } // a tap saws it through by itself; let go halfway and the blade stays in
  if (swipe) echo.up(); kitchen.gripped = false;
  if (swipe && canTurn()) { if (swipe.went) kitchen.squareUp(); else if (canCook()) work(); swipe = null; return; }
  if (swipe && swipe.went < 0.8 && canCook()) {
    const up = swipe.y - e.clientY, s = step(), flick = up > 40 && performance.now() - swipe.at < 320 && swipe.path < up * 1.35, tap = swipe.path < 10; // a quick straight flick tosses; anything slower was stirring
    if (s.kind === 'cook' && !VERBS[s.verb].timed && (flick || (tap && !s.side))) work(flick ? 'toss' : s.verb === 'toss' ? 'stir' : undefined);
  }
  swipe = null;
});
document.addEventListener('pointercancel', () => { echo.up(); kitchen.gripped = false; swipe = blade = null; });
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || document.querySelector('dialog[open]')) return;
  if (e.key >= '1' && e.key <= '5' && step()?.kind === 'cook' && !$('views')?.hidden) { kitchen.setView(Number(e.key) - 1); const el = $('cam-name'); if (el) el.textContent = CAM_VIEWS[kitchen.camView].name; }
  if (e.key === 'ArrowLeft' && !$('views')?.hidden) DO['cam-l']();
  if (e.key === 'ArrowRight' && !$('views')?.hidden) DO['cam-r']();
  if (e.key === 'Home' && step()?.kind === 'cook' && !$('views')?.hidden) { kitchen.resetView(); const el = $('cam-name'); if (el) el.textContent = CAM_VIEWS[0].name; }
  if ((e.key === 's' || e.key === 'S') && canCook() && step()?.kind === 'cook' && !VERBS[step().verb].timed) work('stir');
  if ((e.key === 't' || e.key === 'T') && canCook() && step()?.kind === 'cook' && !VERBS[step().verb].timed) work('toss');
});
for (const t of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(t, unlock, { capture: true, passive: true });
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, (e) => { if (!e.target.closest('input')) e.preventDefault(); }, { passive: false });
addEventListener('pagehide', (e) => { if (!e.persisted) kitchen.renderer.forceContextLoss(); }); // gives the graphics memory back at once: the next page needs it
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseSound(); });

// ---- Every frame ----
function size() { kitchen.resize(innerWidth, innerHeight); fitCard(); }
addEventListener('resize', size); addEventListener('resize', setTable);
let frames = 0, spent = 0, before = 0, settled = false;
function tune(dt) { // drop the resolution if this device cannot keep up
  if (settled || dt > 0.2 || kitchen.flowing) return; frames++; spent += dt; if (frames < 100) return;
  const avg = spent / frames; frames = spent = 0;
  if (avg < 1 / 45) return;
  if (kitchen.quality < 0.6 || (before && avg > before * 0.9)) { settled = true; return; }
  before = avg; kitchen.quality *= 0.78; size();
}
let was = 0, demoAt = 0, sec = -1, darkFor = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = was ? Math.min(0.25, (now - was) / 1000) : 0; was = now; now = performance.now();
  const v = S.v;
  darkFor = kitchen.lost ? darkFor + dt : 0; if (S.dark !== darkFor > 8) { S.dark = darkFor > 8; if (S.dark) boot.whenBack(() => !kitchen.lost); render(); }
  let drew = false; // pictures are drawn on the main canvas, so it has to be painted again afterwards
  for (let img; !kitchen.lost && (img = pics.shift());) if (img.isConnected) { draw(img); drew = true; break; }
  if (!v && now > demoAt) {
    demoAt = now + 6000;
    S.demo = (S.demo + 1) % READY.length;
    station();
  }
  const left = S.end === null ? v?.left ?? null : Math.max(0, S.end - now), s = left === null ? -1 : Math.ceil(left / 1000);
  if (s !== sec) {
    sec = s; const c = $('clock'); c.textContent = s < 0 || v.phase === 'lobby' || v.phase === 'result' || v.free ? '' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    c.classList.toggle('low', v?.phase === 'cook' && !v.free && s <= 20); if (v?.phase === 'cook' && !v.paused && !v.free && s <= 10 && s > 0) sfx.tick();
  }
  const bar = $('bar'); if (bar) bar.style.transform = `scaleX(${v.phase === 'memo' ? left / MEMO_MS : Math.max(0, S.peekEnd - now) / PEEK_MS})`;
  if (S.timing) { const t = (now - S.timing) / 1000, c = $('count'), verb = step()?.verb; if (c) c.textContent = VERBS[verb]?.min ? clock(t, verb) : t.toFixed(1); if (t >= 60) stopTimer(); }
  const w = v?.phase === 'cook' && S.work && step()?.kind === 'cook' ? mine() : null;
  if (w && step().hot) { // the pan gets hot, and then the side that is down has a clock of its own
    if (w.heat === null) S.warmth = 0; else if (!v.paused) S.warmth = Math.min([0.3, 0.55, 1][w.heat], S.warmth + dt * [0.08, 0.16, 0.3][w.heat]);
    if (!w.added.length) S.side = 0; else if (!v.paused) { S.side += dt; const c = $('count'), t = clock(S.side, step().verb); if (c && c.textContent !== t) c.textContent = t; }
    kitchen.warmth = S.warmth; kitchen.paused = !!v.paused;
  } else { S.side = S.warmth = 0; kitchen.warmth = 1; }
  const burnerHeat = w && (fired(step()) || step().stays) && w.heat !== null && !v.paused ? w.heat : null;
  sizzling(burnerHeat !== null && (w.added.length || w.oil) ? 0.3 + burnerHeat * 0.35 : 0, burnerHeat);
  if (burnerHeat !== null && v.settings.burn && canCook() && document.body.dataset.screen === 'cook' && !$('menu').open) { // left alone on the fire
    S.idle = (S.idle ?? 0) + dt; S.glow = (S.glow ?? 0) + charring(step(), w, S.idle) * dt; const had = w.burn ?? 0;
    if (S.glow >= 0.1) { S.glow -= 0.1; if (had < 1 && act({ k: 'burn', at: S.work.at, v: Math.min(1, Math.round(had * 10 + 1) / 10) }) && had === 0) toast(VERBS[step().verb].doneness ? 'เริ่มไหม้แล้ว พลิกเร็ว!' : VERBS[step().verb].timed ? 'เริ่มไหม้แล้ว!' : 'เริ่มไหม้แล้ว คนหรือโยนเร็ว!'); }
  }
  if (drew || document.body.dataset.screen !== 'card') {
    const r = $('stage').getBoundingClientRect(), land = innerWidth > innerHeight, close = !!w && ['cook', 'watch'].includes(document.body.dataset.screen);
    document.body.classList.toggle('close', close);
    kitchen.layout({ x: r.x, y: r.y, w: r.width, h: r.height, foot: !close ? 0 : land ? 48 : $('panel').offsetHeight + 8 });
    const led = echo.tick(dt); if (led && w && !isCook()) kitchen.lead(led);
    kitchen.tick(dt); tune(dt);
  }
}
setVolume(S.volume / 100); kitchen.effects = S.effects; size(); render(); boot.done();
if (S.invited && load(`cook-seat-${S.invited}`, null) !== null) enter(S.invited); // back to the room this device was in
 requestAnimationFrame(frame);
if (location.hash === '#debug') window.cook = { S, kitchen, dishDesc, get net() { return net; }, act };
