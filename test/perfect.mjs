import { VERBS, dishById } from '../public/js/dishes.js';
import { prepOf, isShrimpStep, skipped } from '../public/js/rules.js';
/** The actions of a cook who gets everything right. */
export function perfect(task, answer) {
  const acts = [], picks = {}, push = (k, more) => acts.push({ k, ...more });
  const pour = (bottles) => { for (const id of bottles) for (let i = 0; i < (answer[`sauce:${id}`] ?? 0); i++) push('spoon', { id }); };
  task.steps.forEach((s, at) => {
    if (skipped(task, picks, s)) return;
    if (s.kind === 'pick') for (const x of s.slots) { picks[x.key] = answer[x.key]; push('pick', { slot: x.key, id: answer[x.key] }); }
    if (s.kind === 'plate') push('pick', { slot: s.slot.key, id: answer[s.slot.key] });
    if (s.kind === 'chop') {
      for (let n = 0; n < (answer[s.qty] ?? 1); n++) {
        if (n) push('more', { n: n - 1 });
        for (const step of prepOf(task, picks, s)) if (!n || step !== 'break') push('prep', { step });
        if (!isShrimpStep(task, picks, s) && !s.crush) { const all = answer[s.key] ?? 5; for (let i = 1; i < all; i++) push('cut', { at: i / all }); }
      }
    }
    if (s.kind === 'cook') {
      if (s.hot) { push('heat', { v: answer[s.hot] }); for (const ref of s.items) push('add', { ref, warm: 1 }); push('heat', { v: answer[s.heat] }); for (let i = 0; i < answer[s.count]; i++) push('flip', { s: answer[s.side] + 0.2 }); push('done', { at }); return; }
      if (s.heat) push('heat', { v: answer[s.heat] }); else if ('preset' in s) push('heat', { v: s.preset });
      if (s.oil) push('oil');
      for (const ref of s.order ? answer[s.order] : s.items) {
        const g = s.sauces.find((x) => x.ref === ref);
        if (s.eggs && ref === 'egg') for (let i = 0; i < answer[s.eggs]; i++) push('egg', { q: 1 });
        else if (g) pour(g.bottles);
        else push('add', { ref });
      }
      for (const g of s.sauces) if (!g.ref && !g.late) pour(g.bottles);
      if (VERBS[s.verb].timed) push('time', { s: answer[s.count] + 0.3 }); else for (let i = 0; i < answer[s.count]; i++) push('count');
      for (const g of s.sauces) if (g.late) pour(g.bottles);
    }
    if (s.on) push('dry');
    if (s.kind === 'season') pour(s.bottles);
    push('done', { at });
  });
  return acts;
}
/** PICK=shrimp,carrot puts these in the recipe of a running round, so that every choice can be looked at. */
export function force(room, want = process.env.PICK) {
  const { task, answer } = room.round;
  for (const id of want?.split(',') ?? []) for (const x of task.steps.flatMap((s) => s.slots ?? [])) { const all = dishById(task.dish).slots[x.key.slice(5)]; if (all.includes(id)) { answer[x.key] = id; if (!x.opts.includes(id)) x.opts[0] = id; } }
}
