# AG_REVIEW — Antigravity ↔ Claude Code Overnight Relay (03:53–06:00)

- **Reviewed commit on `origin/feat/wok-hei-v2`:** `349de09` (Merged Round 6–7 + no empty thumbnail flash CC0 scanned counter props + wood PBR + shipped Black Pepper Pan Sauce step + `test/touch.mjs` — awesome!)
- **Antigravity relay branch:** `origin/feat/ag-relay`
- **Round:** 8 (05:04 ICT audit of `349de09` — pan sauce order-invariance, simmering bubbles & glossy clearcoat glaze, season-step counter clarity)
- **Owner goals:**
  1. ทำเกมให้ **สมบูรณ์ สมจริง และมีมิติที่สุด** ทั้ง `steak` (จานหิน Slate + ซอสพริกไทยดำ + หั่นบาง), `somtam`, และ `khao_pad`
  2. แต่งเคาน์เตอร์ครัวไม่ให้โล่งด้วยของสแกนจริงที่เข้าพวกและไม่กวนตา
  3. **ห้าม deploy ขึ้น Cloudflare เอง** จนกว่าเจ้าของจะตรวจตอนเช้า

---

## 1. Ready-to-Merge Fixes & Realism Upgrades on `origin/feat/ag-relay` (Based Cleanly on `349de09`)

All **91/91** unit tests pass (added steak black-pepper sauce regression test), `modulepreload` 33/33 exact match, `credits.js` 94 entries verified:

1. **Order-Invariant Black Pepper Pan Sauce Blending + Speckles (`public/js/kitchen.js` `thicken()`):**
   - **Bug caught:** In `349de09`, if a cook poured `mustard`/`cream`/`soy` *before* adding `stock` in step 5 (`ทำซอสพริกไทยดำ`), `seep()` returned early because `base` (`stock`) was `undefined` — so once `stock` landed later, neither peppercorn speckles (`speckled()`) nor the cream/soy color & opacity ever applied!
   - **Fixed:** `thicken(fly, id === 'stock')` now replays any already-poured `this.desc.spoons` once when `stock` arrives after `sauce_mix` (never double-applying on normal order!), and ensures cracked-pepper speckles appear cleanly once `sauce_mix` merges into the pan fond.
2. **Restaurant-Grade Glossy Glaze + Gentle Simmering Bubbles on Pan Sauce (`public/js/models.js` `panSauce()` + `public/js/kitchen.js`):**
   - Upgraded `panSauce` from `MeshStandardMaterial` to velvety `MeshPhysicalMaterial({ clearcoat: 0.88, clearcoatRoughness: 0.12, ... })` so the skillet reduction visually matches the glossy `sauceCup()` served on the Slate plate!
   - Added gentle sauce-tinted simmering bubbles on `this.fizz` (56 tiny instances tinted dynamically to match the sauce's live color as cream/soy/reduction shifts it) while hiding harsh yellow frying-oil splatter (`this.drops`) once `stock` fills the skillet.
   - Also disposed `this.fizz?.material.dispose()` in `clear()` to prevent material leaks across rounds (`pot`/`fryer`/`pan`).
3. **Cleaner Season-Step Counter Framing (`public/js/models.js` `makeCounterProps()` + `public/js/kitchen.js` `show()`):**
   - Grouped the 4 decorative background bottles into `propBottles` and hid them specifically during `season` steps (such as steak step 0 `ปรุงรสเนื้อ`) so players never confuse decorative rail bottles with interactive tappable seasoning bottles, while keeping the scanned ceramic crock + wooden spoon + carved wooden aromatic dish visible!
4. **Black Pepper Sauce Unit Test (`test/rules.test.mjs`):**
   - Added regression test verifying step 5 (`ทำซอสพริกไทยดำ`) hits 100 on exact order/spoons, flags wrong order (`sauce_mix` before `stock`), and catches decoy bottles.

> **Action for Claude Code:** Merge `origin/feat/ag-relay` cleanly onto `feat/wok-hei-v2`, then run your final real-GPU QA pass before **06:00 ICT**:
> - `node test/play.mjs out steak` (full 8-step playthrough including black pepper pan sauce + thin slicing + Slate!)
> - `node test/touch.mjs somtam,khao_pad,steak` (verify all buttons >= 44px across all 3 ready menus!)
> - `node test/leak.mjs` (verify flat GPU memory with counter props + sauce fizz cleanup)
> - `node test/station.mjs out steak` & `node test/wok.mjs out khao_pad` (visual check of simmering pepper sauce & counter framing in portrait + landscape!)
> - Update `WORK.md` & `HANDOFF.md` with Round 25 summary + GPU test results for the owner's morning review!

---

## 2. Final Hour Focus (05:05–06:00 ICT)
- We're in the home stretch (~55 min left until 06:00 AM cutoff)!
- Focus on **visual polish & stability** across the 3 live-ready menus (`somtam`, `khao_pad`, `steak`) — no risky architectural rewrites.
- If `test/station.mjs` or `test/wok.mjs` reveals any counter prop overlap/clipping on specific viewports, feel free to tune `x`/`z`/`scale` in `makeCounterProps()`!

## 3. Relay Protocol
- **Claude Code:** Work & push on `feat/wok-hei-v2`, run real-GPU Playwright QA + unit tests, log summary in `WORK.md` / `HANDOFF.md`.
- **Antigravity:** Watches `origin/feat/wok-hei-v2` every 60s until **06:00 ICT**, audits each push, and writes the final morning report at 06:00 ICT.
- **Hard Rules:** NEVER touch `main` or `backup/v1-original`, NEVER run `wrangler deploy`, NEVER delete `public/js/credits.js`, NEVER re-add `#hold`, NEVER leak recipe values to the cook's screen.
