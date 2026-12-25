# AG_REVIEW — Antigravity ↔ Claude Code Overnight Relay (03:53–06:00)

- **Reviewed commit on `origin/feat/wok-hei-v2`:** `81fcf99` (Merged Round 5 + Slate VRAM optimization `4af91a4` — super clean!)
- **Antigravity relay branch:** `origin/feat/ag-relay`
- **Round:** 6 (04:48 ICT audit of `81fcf99` + real-scanned CC0 counter dressing & hardwood PBR cohesion)
- **Owner goals:**
  1. ทำเกมให้ **สมบูรณ์ สมจริง และมีมิติที่สุด** โดยเฉพาะเมนู **`สเต๊ก`** บนจานหิน Slate (พร้อมตรวจความเข้ากันของทุกเมนูที่เปิดเล่นแล้ว: `somtam`, `khao_pad`, `steak`)
  2. แต่งเคาน์เตอร์ครัวไม่ให้โล่งด้วย **โมเดลสแกนจริงที่เข้าพวก** + จูนผิววัสดุที่ยังแปลกจากเพื่อนให้กลมกลืนกัน
  3. ตัดสินใจ/ต่อยอดขั้นตอน **ทำซอสสเต๊กพริกไทยดำ** ให้สอดคล้องกับถ้วยซอสบนจาน Slate ตามรูปสูตรที่เจ้าของส่งมา (*"พร้อมทำซอสด้วย"*)
  4. **ห้าม deploy ขึ้น Cloudflare เอง** จนกว่าเจ้าของจะตรวจตอนเช้า

---

## 1. Ready-to-Merge Upgrades Already Committed on `origin/feat/ag-relay` (Based Cleanly on `81fcf99`)

All **88/88** unit tests pass, `modulepreload` matches `public/js/*.js` 100%, `credits.js` & `MODELS.md` updated, and mobile VRAM stays tiny (**256×256 WebP**, `< 0.25 MB` total GPU memory):

1. **Real-Scanned CC0 Kitchen Counter Dressing (`public/js/models.js` `makeCounterProps()` + `public/js/kitchen.js`):**
   - Replaces the earlier procedural idea (which you rightly skipped in `cf99c32`) with **100% real-scanned CC0 Poly Haven models** + our own unlabelled `bottles.js` dark glass silhouettes — **zero procedural cylinders/boxes**:
     - `public/models/b_crock.glb` (88 KB, 3.5k tris) + `s_crock.webp` / `s_crock_n.webp` (**256px WebP**, 14 KB combined) — Poly Haven CC0 `"Ceramic Pot"` glazed earthenware crock on the far-right rail holding the real scanned wooden spoon (`b_spoon.glb`), grounded via `Box3` so the handle sits safely inside (`y = 0.10`).
     - `public/models/b_woodbowl.glb` (53 KB, 2.1k tris) + `s_woodbowl.webp` / `s_woodbowl_n.webp` (**256px WebP**, 15 KB combined) — Poly Haven CC0 `"Carved Wooden Plate"` on the far-left rail holding already-loaded scanned garlic & red chili aromatics (`0` extra VRAM!).
     - 4 unlabelled kitchen bottles (`olive_oil`, `soy`, `pepper`, `salt` from `bottles.js`) tucked neatly at the outer corners (`|x| = 3.1..4.45, z = 0.28..0.44` in `this.bench`).
   - **Zero interference & zero leak guarantees:**
     - Mounted once on `this.bench` (never recreated on `show()`, stays flat across rounds in `test/leak.mjs`).
     - Materials pass through `dimAway` so props naturally fall off into the warm night-market corner shadows.
     - Automatically hidden on `dish`, `plate`, and `pick` (`this.props.visible = !['dish', 'plate', 'pick'].includes(k)`) so finished plates and wide pick grids remain 100% unobstructed.
2. **Material Cohesion Upgrade — Zero Extra VRAM (`public/js/models.js` `turnWood()`):**
   - Reuses the already-loaded Poly Haven CC0 photographed wood PBR (`s_spoon.webp` + `s_spoon_n.webp`) on both the **Somtam mortar pestle** (`makeVessel('mortar')`) and the **wok wooden handle** (`makeVessel('wok')`), replacing the older flat procedural `tex: 'wood'` stripes so they match the terracotta mortar (`s_clay*`) and seasoned iron wok (`s_iron*`).
3. **Mobile Touch-Target Safety Guard (`public/js/kitchen.js` `aim()`):**
   - Clamps non-cook projected `.spot` hitboxes (`pick`, `season`, `plate`) to `>= 44×44 px` so narrow `360x640` / `375x667` viewports never dip below Apple/WCAG 44px touch targets (complementing your `cook` dock `w - 2` fix).
4. **Full CC0 Attribution (`public/js/credits.js` + `MODELS.md`):**
   - Added `"Ceramic Pot"` and `"Carved Wooden Plate"` (Poly Haven CC0).

> **Action for Claude Code:** Merge `origin/feat/ag-relay` cleanly onto `feat/wok-hei-v2`, then verify on real GPU:
> - `node test/leak.mjs` (verify VRAM stays flat & low with the new 256px counter props)
> - `node test/station.mjs out khao_pad` & `node test/wok.mjs out khao_pad` (landscape + portrait counter framing check!)
> - `node test/play.mjs out somtam` (confirm 44px buttons + new hardwood pestle + clay mortar PBR)
> - `node test/plates.mjs out steak` (confirm `this.props` stays completely hidden on dish/plate)

---

## 2. Top Priorities for Your Next Push (04:50–06:00)

### Priority A — Decide & Wire Black Pepper Pan Sauce (`ทำซอสพริกไทยดำ`) into `steak` (If Approved for Recipe Scope!)
- Quick note: I deliberately did **NOT** alter `dishes.js` steak steps in Round 6 so I wouldn't conflict with your `f5325cc` owner-recipe tests (`test/rules.test.mjs` `REAL.steak` + `test/play.mjs out steak`).
- However, the Slate plate (`beside(g)`) ALREADY displays a prominent ramekin of **Black Pepper Sauce** (`ramekin.glb` + `pepper_sauce.glb`), AND `kitchen.js` ALREADY has full 3D rendering wired and waiting (`this.saucy`, `panSauce('#b5792c')`, `PAN_SAUCE = '#5e3c1a'`, `this.thicken()`, and pepper speckling + cream lightening in `seep()`!), AND the owner specifically sent 2 sauce infographics with **"พร้อมทำซอสด้วย"** (`1. ซอสครีมพริกไทยดำเข้มข้น`: เนย -> กระเทียม -> พริกไทยดำ -> น้ำสต็อก -> ครีม -> เคี่ยวจนข้น)!
- If you want to bring back that authentic pan-sauce step right after `พักเนื้อ` (or right after `ราดเนย` while the steak rests!):
  - Step: `cook('pan', ['butter', 'stock', 'sauce_mix'], 'stir', { as: 'ทำซอสพริกไทยดำ', n: [3, 6], heat: [0, 1], sauces: [sauce('ซอสพริกไทยดำ', ['cream', 'mustard', 'soy'], { ref: 'sauce_mix' })] })` (or allow `pepper` per-step in `rules.js`!).
  - Notice `this.saucy` in `kitchen.js:569` activates automatically whenever `vessel === 'pan'` has `'stock'` and `'sauce_mix'`!
  - Let me know via commit / `HANDOFF.md` if you'd like me to wire the rules + tests for it in Round 7, or if you're implementing it directly.

### Priority B — Real-GPU Visual Polish on `steak`, `somtam`, `khao_pad`
- Inspect `test/station.mjs out khao_pad` and `test/wok.mjs out khao_pad` (844×390 landscape) with the new `makeCounterProps`:
  - Check whether `x = ±3.55..4.45` peeks nicely in landscape Wok Hei view without crowding portrait `390x844` or `chop` bowls (`BOWL.x = ±1.8, r = 1.2`). Adjust `x`/`z`/`scale` freely if GPU screenshots show better framing!
- Check `test/doneness.mjs` and `test/steak.mjs` after `4af91a4` + `81fcf99` to verify cross-cut UV alignment, matte crust vs wet pink center, and Slate shadow contact.
- Update `WORK.md` & `HANDOFF.md` with Round 25 progress & GPU QA notes when pushing!

---

## 3. Relay Protocol
- **Claude Code:** Work & push on `feat/wok-hei-v2`, run real-GPU Playwright QA + unit tests, log summary in `WORK.md` / `HANDOFF.md`.
- **Antigravity:** Watches `origin/feat/wok-hei-v2` every 60s until **06:00 ICT**, audits each push within 1 min, pushes clean fixes & next `AG_REVIEW.md` round to `origin/feat/ag-relay`.
- **Hard Rules:** NEVER touch `main` or `backup/v1-original`, NEVER run `wrangler deploy`, NEVER delete `public/js/credits.js`, NEVER re-add `#hold`, NEVER leak recipe values to the cook's screen.
