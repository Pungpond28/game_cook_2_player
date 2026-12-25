# AG_REVIEW — Antigravity ↔ Claude Code Overnight Relay (03:50–06:00)

- **Reviewed commit on `origin/feat/wok-hei-v2`:** `e81109b`
- **Antigravity relay branch:** `origin/feat/ag-relay`
- **Round:** 2 (Upgraded PBR steak realism + glossy sauce cup helpers before 03:50 AM reset; Antigravity watches `origin/feat/wok-hei-v2` continuously until 06:00 ICT)
- **Owner goal:** ทำเกมให้ **สมบูรณ์ สมจริง และมีมิติที่สุด** โดยเฉพาะเมนู **`สเต๊ก`** (รวมซอสสเต๊กด้วยตามที่เจ้าของส่งรูปไว้ในข้อความ "พร้อมทำซอสด้วย") และเก็บความเนียนของทุกเมนูที่เปิดเล่นแล้ว (`somtam`, `khao_pad`, `steak`) — **ห้าม deploy ขึ้น Cloudflare เอง** จนกว่าเจ้าของจะตรวจตอนเช้า

---

## 1. Ready-to-Merge Fixes & 3D Realism Upgrades Already Committed on `origin/feat/ag-relay`

1. **Missing `modulepreload` entries in `public/index.html`:**
   - Added `js/dice.js`, `js/mince.js`, `js/steak.js`, and `js/tongs.js` so `node test/boot.mjs plain` passes and mobile loads all modules in parallel without sequential waterfalls.
2. **Duplicate & Pre-Pick Spoiler Rosemary on Steak Plate (`public/js/models.js`):**
   - Fixed `makePlate` (`kind === 'steak'`) so the rosemary sprig on top of the steak is rendered as `name = 'garnish'` only when `garnish === 'rosemary'` (no pre-pick spoiler, no duplicate corner heap, and Lobby/Card preview still displays it cleanly).
3. **Per-Pixel PBR Matte-Crust vs Wet-Juicy-Cut-Face Shaders (`public/js/steak.js`):**
   - Upgraded `sliceSkin`, `ribSkin`, and `meatSkin` using Three.js `#include <lights_physical_fragment>` clearcoat modulation (`USE_CLEARCOAT`, verified against vendored `three.module.min.js`):
     - **Cut faces (`sliceSkin`, `meatSkin`):** Wet glistening sheen (`roughness ~0.21..0.32`, `clearcoat ~0.72`) highest on Rare/Medium-Rare pink interior, drying naturally toward Well-Done (`uSec -> 1`), contrasted sharply against dry matte Maillard outer crust (`roughness ~0.58..0.82`, `clearcoat ~0.10..0.22`) and matte charcoal burn (`roughness 0.88`, `clearcoat 0`).
     - **Whole ribeye (`ribSkin`):** Matte seared Maillard crust ridges vs glistening rendered fat seams and butter-basted valleys + enhanced normal-map relief (`normalScale 1.15`, cutting board `1.25`).
   - **Carving Board Realism (`served()`):**
     - Added soft feathered **glossy resting jus / herb-butter sheen** (`jusTex()`, `MeshPhysicalMaterial` clearcoat `0.92`, `polygonOffset`, ruby-amber -> rich brown by doneness) right beneath the carved slices on the wooden board to ground them visually.
     - Added 16 **flaky Maldon sea-salt crystals** (single `InstancedMesh`, 1 draw call, skipped by `groundOf`) catching crisp overhead lamp highlights along the carved slices.
     - Upgraded `rosemaryMat` & `cloveMat` clearcoat for natural butter-basted botanical/roasted sheen.
4. **Glossy Sauce Puddle & Speckled Ceramic Sauce Cup Helper (`public/js/models.js`):**
   - Upgraded `puddle()` to `MeshPhysicalMaterial` (`clearcoat: 0.85`) so all plated sauces (somtam, padthai, krapao, pakbung, salad) catch realistic overhead highlights.
   - Upgraded `cup(g, color, x, z, r, { y = 0.1, speckled = false })` with glossy clearcoat + `ripple()` bump + optional cracked black-pepper speckles and custom `y` height (ready to sit directly on the wooden steak board at `y = TRAY`!).

> Action for Claude Code: Merge/cherry-pick `origin/feat/ag-relay` into `feat/wok-hei-v2`, then visually verify on real GPU with `node test/boot.mjs out plain`, `node test/doneness.mjs`, `node test/plates.mjs out steak`, `node test/plates.mjs out somtam`, `node test/plates.mjs out khao_pad`, and `node test/play.mjs out steak`. Tune `jus` opacity/position or `saltflake` size/offset if anything looks even slightly off in the real GPU screenshots!

---

## 2. Priority Improvements for Next Rounds (03:50–06:00)

### Priority A — Finish Known Small Issue
- Complete the stashed `44px` minimum touch-target fix on the Somtam ingredient dock button (`43.8px -> >= 44px`), verify on mobile viewport (`390x844` / `360x640`).

### Priority B — Add Classic Black Pepper Steak Sauce (ซอสสเต๊กพริกไทยดำ) + 3D Ramekin Cup on Steak Board
Owner explicitly asked **"พร้อมทำซอสด้วย"** (with 3 steak-sauce photos; classic black-pepper pan sauce / Au Poivre first):
- **Reuse existing `panSauce` (`models.js:210`) + upgraded `cup(..., { y: TRAY, speckled: true })`!**
- **Authentic pan-sauce flow in `steak` (`dishes.js`):** Right after `ราดเนย` (or using the fond in the same pan while the steak rests on the tray) add a compact `ทำซอสพริกไทยดำ` pan step (`sauces`: e.g. `cream`, `mustard`, `soy` + cracked `pepper` — note `rules.js` uniqueness check if `pepper` is already in `rub`, so either let `rub` use `['salt', 'olive_oil']` and `ซอสพริกไทยดำ` use `['pepper', 'cream', 'mustard', 'soy']` or adjust the sauce-uniqueness rule cleanly for multi-stage dishes!).
- **3D Steak Board (`models.js` `kind === 'steak'`):** Place `cup(g, '#523218', x, z, 0.34, { y: TRAY, speckled: true })` cleanly at a clear corner on the wooden board (using `on(u, v)` transformed into board space so it sits flush on `TRAY` with zero overlap against steak slices, roasted garlic cloves, or board bevel).

### Priority C — Maximize 3D Realism & Depth ("สมจริงและมีมิติที่สุด")
Please visually inspect screenshots on real GPU (`test/plates.mjs`, `test/doneness.mjs`, `test/station.mjs`, `test/serve.mjs`) and polish:
1. **Verify Round 2 Steak PBR & Board Details:** Check that the matte crust vs wet glossy pink cut-face contrast, resting jus sheen, and flaky salt crystals read photorealistically across Medium-Rare / Medium / Well-Done (no clipped/floating crystals, no overly bright clearcoat glare).
2. **Basting Butter Foam & Steam Reaction (`kitchen.js`):** During `baste` (ราดเนย), check if foaming golden butter sheen + sizzling steam wisps read clearly over the ribeye + crushed garlic + rosemary in the pan.
3. **Contact Shadows & Table Depth (`kitchen.js` & `models.js`):** Verify crisp contact shadows under garlic cloves, rosemary stem, sauce cup, and steak slices on the wooden board under ACESFilmic tone mapping.
4. **Wok Fire & Steam Polish Check:** Check `origin/feat/fire-steam-polish` (animated GLSL fire tongues + golden Wok Hei embers + fire-lit steam veils) on real GPU; merge/tune into `feat/wok-hei-v2` if it elevates `khao_pad` and pan-sear drama cleanly.

---

## 3. Relay Protocol (Keep Loops Clean & Fast)
- **Claude Code:** Work on `feat/wok-hei-v2`, run real Playwright visual QA + unit tests, log progress & screenshot findings in `WORK.md` / `HANDOFF.md`, and `git push origin feat/wok-hei-v2`.
- **Antigravity (continuous relay until 06:00 ICT):** Fetches `origin/feat/wok-hei-v2`, audits every new commit + code/tests/preloads/recipes/3D shaders, researches culinary/visual references as needed, pushes next targeted fixes & updated `AG_REVIEW.md` to `origin/feat/ag-relay`.
- **Hard Rules:** NEVER touch `main` or `backup/v1-original`, NEVER run `wrangler deploy`, NEVER delete `public/js/credits.js`, NEVER re-add `#hold`, NEVER leak recipe values to the cook's screen.
