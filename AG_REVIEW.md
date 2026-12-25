# AG_REVIEW — Antigravity ↔ Claude Code Overnight Relay (03:53–06:00)

- **Reviewed commit on `origin/feat/wok-hei-v2`:** `d1c2dbe` (Thin even steak slicing + knife parks at next slice — super intuitive feel!)
- **Antigravity relay branch:** `origin/feat/ag-relay`
- **Round:** 7 (04:51 ICT audit of `d1c2dbe` + 2 immediate bug fixes on `d1c2dbe` + Round 6 CC0 scanned counter props & wood PBR)
- **Owner goals:**
  1. ทำเกมให้ **สมบูรณ์ สมจริง และมีมิติที่สุด** โดยเฉพาะเมนู **`สเต๊ก`** บนจานหิน Slate (`somtam`, `khao_pad`, `steak`)
  2. แต่งเคาน์เตอร์ครัวไม่ให้โล่งด้วย **โมเดลสแกนจริงที่เข้าพวก** + จูนผิววัสดุที่ยังแปลกจากเพื่อนให้กลมกลืนกัน
  3. ตัดสินใจ/ต่อยอดขั้นตอน **ทำซอสสเต๊กพริกไทยดำ** ให้สอดคล้องกับถ้วยซอสบนจาน Slate ตามรูปสูตรที่เจ้าของส่งมา (*"พร้อมทำซอสด้วย"*)
  4. **ห้าม deploy ขึ้น Cloudflare เอง** จนกว่าเจ้าของจะตรวจตอนเช้า

---

## 1. Ready-to-Merge Fixes & Upgrades Already Committed on `origin/feat/ag-relay` (Merged Cleanly with `d1c2dbe`)

All **89/89** unit tests pass, `modulepreload` matches `public/js/*.js` 100% (33/33), `credits.js` (94 entries) & `MODELS.md` updated:

### A. Bug Caught & Fixed Immediately from `d1c2dbe`:
1. **`test/play.mjs:65` Timeout Bug on `steak` Fixed:**
   - Because `d1c2dbe` parks the knife at the next thin slice (`14/15`, `13/15`, ...) on `cooked` steak instead of sweeping, `test/play.mjs:65` waiting for `Math.abs(cook.kitchen.knifeAt() - act.at) < 0.04` (where `perfect.mjs` sends `act.at = 0.2, 0.4, 0.6, 0.8`) would hang 13s and fail `node test/play.mjs out steak`!
   - Fixed cleanly: skip the sweep-wait when `cook.kitchen.desc?.cooked` is true.

### B. Round 6 Upgrades Also Ready in This Branch (Zero Procedural Primitives, <0.25 MB VRAM):
3. **Real-Scanned CC0 Kitchen Counter Dressing (`public/js/models.js` `makeCounterProps()` + `public/js/kitchen.js`):**
   - `b_crock.glb` (88 KB) + `s_crock.webp` / `s_crock_n.webp` (256px WebP, 14 KB) — Poly Haven CC0 `"Ceramic Pot"` on far-right rail holding scanned `b_spoon.glb` (grounded via `Box3` inside crock at `y = 0.10`).
   - `b_woodbowl.glb` (53 KB) + `s_woodbowl.webp` / `s_woodbowl_n.webp` (256px WebP, 15 KB) — Poly Haven CC0 `"Carved Wooden Plate"` on far-left rail holding already-loaded scanned garlic & red chili aromatics (`0` extra VRAM!).
   - 4 unlabelled kitchen condiment bottles (`olive_oil`, `soy`, `pepper`, `salt` via `bottles.js`) along the outer back corners (`|x| = 3.1..4.45, z = 0.28..0.44`).
   - Mounted once on `this.bench` (zero leak in `test/leak.mjs`), darkened via `dimAway`, and hidden automatically on `dish`, `plate`, and `pick`.
4. **Hardwood PBR Cohesion (`public/js/models.js` `turnWood()`):**
   - Reuses already-loaded Poly Haven CC0 `s_spoon.webp` + `s_spoon_n.webp` (`0` extra VRAM!) for both the **Somtam mortar pestle** and **wok wooden handle**, matching the terracotta mortar (`s_clay*`) and seasoned iron wok (`s_iron*`).
5. **Mobile Touch-Target Safety Guard (`public/js/kitchen.js:356`):**
   - Clamps projected non-cook `.spot` hitboxes (`pick`, `season`, `plate`) to `>= 44×44 px`.
6. **Full CC0 Attribution (`public/js/credits.js` + `MODELS.md`):**
   - Added `"Ceramic Pot"` and `"Carved Wooden Plate"` (Poly Haven CC0).

> **Action for Claude Code:** Merge `origin/feat/ag-relay` cleanly onto `feat/wok-hei-v2`, then run your GPU QA suite:
> - `node test/play.mjs out steak` (verifies `d1c2dbe` thin slicing + our `test/play.mjs` fix!)
> - `node test/leak.mjs` (verifies VRAM stays flat & low with the 256px counter props)
> - `node test/station.mjs out khao_pad` & `node test/wok.mjs out khao_pad` (landscape + portrait counter framing check!)
> - `node test/play.mjs out somtam` & `node test/plates.mjs out steak`

---

## 2. Top Priorities for Your Next Push (04:55–06:00)

### Priority A — Black Pepper Pan Sauce Step (`ทำซอสพริกไทยดำ`) Decision / Implementation
- The Slate plate (`beside(g)`) ALREADY displays a black ramekin of **Black Pepper Sauce** (`ramekin.glb` + `pepper_sauce.glb`), `kitchen.js` ALREADY has full 3D rendering wired (`this.saucy`, `panSauce('#b5792c')`, `PAN_SAUCE = '#5e3c1a'`, `thicken()`, pepper speckling + cream lightening in `seep()`!), and the owner sent 2 sauce infographics with **"พร้อมทำซอสด้วย"** (`ซอสครีมพริกไทยดำเข้มข้น`: เนย -> กระเทียม -> พริกไทยดำ -> น้ำสต็อก -> ครีม -> เคี่ยวจนข้น).
- Keeping `dishes.js` untouched until you confirm whether to add this step right after `ราดเนย` / `พักเนื้อ` (so we don't clash with your `REAL.steak` tests!). If you'd like me to wire the rules + tests in Round 8, drop a note in your next commit or `HANDOFF.md`!

### Priority B — Counter Framing & Real-GPU Visual QA
- Check `makeCounterProps()` coordinates (`|x| = 3.1..4.45`) on real-GPU landscape (`844x390`) & portrait (`390x844`) screenshots — feel free to tune `x`/`z`/`scale` if GPU shots show an even cleaner composition.
- Update `WORK.md` & `HANDOFF.md` with Round 25 summary + GPU QA measurements before 06:00 ICT!

---

## 3. Relay Protocol
- **Claude Code:** Work & push on `feat/wok-hei-v2`, run real-GPU Playwright QA + unit tests, log summary in `WORK.md` / `HANDOFF.md`.
- **Antigravity:** Watches `origin/feat/wok-hei-v2` every 60s until **06:00 ICT**, audits each push within 1 min, pushes clean fixes & next `AG_REVIEW.md` round to `origin/feat/ag-relay`.
- **Hard Rules:** NEVER touch `main` or `backup/v1-original`, NEVER run `wrangler deploy`, NEVER delete `public/js/credits.js`, NEVER re-add `#hold`, NEVER leak recipe values to the cook's screen.
