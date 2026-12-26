// Lets layout.js move what the plate builders place. It never decides what is on a plate, only where.
import { LAYOUT } from './layout.js';
import { DISHES } from './dishes.js';

let now = null, seen = null;
export const dishOfLook = (look) => DISHES.find((d) => d.look === look);
export const layoutOf = (look) => LAYOUT[dishOfLook(look)?.id] ?? {};
export const viewOf = (look) => layoutOf(look).view ?? {};
/** Builds a plate with this dish's layout in force; the studio reads what was placed from userData.places. */
export function plated(look, make) {
  const was = [now, seen]; now = layoutOf(look); seen = {};
  try { const g = make(now); g.userData.places = seen; g.userData.dish = dishOfLook(look)?.id; return g; } finally { [now, seen] = was; }
}
/** Where `key` goes: the builder's own numbers, with the owner's over them. */
export function place(key, base) { const at = { ...base, ...now?.pieces?.[key] }; if (seen) seen[key] = { base, at }; return at; }
/** Everything added to `g` since it had `from` children belongs to `key`. */
export function mark(g, from, key) { for (const o of g.children.slice(from)) o.userData.put = key; }
