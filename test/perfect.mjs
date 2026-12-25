import { VERBS } from '../public/js/dishes.js';
import { prepOf, isShrimpStep } from '../public/js/rules.js';
/** The actions of a cook who gets everything right. */
export function perfect(task, answer) {
  const acts = [], picks = {}, push = (k, more) => acts.push({ k, ...more });
  const pour = (bottles) => { for (const id of bottles) for (let i = 0; i < (answer[`sauce:${id}`] ?? 0); i++) push('spoon', { id }); };
  task.steps.forEach((s, at) => {
    if (s.kind === 'pick') for (const x of s.slots) { picks[x.key] = answer[x.key]; push('pick', { slot: x.key, id: answer[x.key] }); }
    if (s.kind === 'plate') push('pick', { slot: 'garnish', id: answer.garnish });
    if (s.kind === 'chop') {
      for (let n = 0; n < (answer[s.qty] ?? 1); n++) {
        if (n) push('more', { n: n - 1 });
        for (const step of prepOf(task, picks, s)) if (!n || step !== 'break') push('prep', { step });
        if (!isShrimpStep(task, picks, s) && !s.crush) for (let i = 1; i <= 4; i++) push('cut', { at: i / 5 });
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
