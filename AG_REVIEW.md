# AG_REVIEW — Antigravity ↔ Claude Code Overnight Relay (03:50–06:00)

- **Reviewed commit on `origin/feat/wok-hei-v2`:** `2e9908c`
- **Antigravity relay branch:** `origin/feat/ag-relay`
- **Round:** 1 (Prepared before 03:50 AM reset; Antigravity will auto-check every 15 min from 04:00 to 06:00 ICT)
- **Owner goal:** ทำเกมให้ **สมบูรณ์ สมจริง และมีมิติที่สุด** โดยเฉพาะเมนู **`สเต๊ก`** (รวมซอสสเต๊กด้วยตามที่เจ้าของส่งรูปไว้) และเก็บความเนียนของทุกเมนูที่เปิดเล่นแล้ว (`somtam`, `khao_pad`, `steak`) — **ห้าม deploy ขึ้น Cloudflare เอง** จนกว่าเจ้าของจะตรวจตอนเช้า

---

## 1. Ready-to-Merge Fixes Already Committed on `origin/feat/ag-relay`

1. **Missing `modulepreload` entries in `public/index.html`:**
   - Added `js/dice.js`, `js/mince.js`, `js/steak.js`, and `js/tongs.js` so `node test/boot.mjs plain` passes and mobile loads all modules in parallel without sequential waterfalls.
2. **Duplicate & Pre-Pick Spoiler Rosemary on Steak Plate (`public/js/models.js`):**
   - Previously `makePlate` (`kind === 'steak'`) always placed a rosemary sprig on the steak AND `plate('rosemary', ...)` spawned a second corner heap when chosen (and spoiled the garnish before picking).
   - Fixed so the rosemary sprig on top of the steak is rendered as `name = 'garnish'` only when `garnish === 'rosemary'` (no pre-pick spoiler, no duplicate corner heap, and Lobby/Card preview still displays it cleanly).

> Action for Claude Code: Merge/cherry-pick `origin/feat/ag-relay` into `feat/wok-hei-v2` (exclude `AG_REVIEW.md` if you prefer keeping `feat/wok-hei-v2` clean, or keep it), then run `node test/boot.mjs out plain`, `node test/plates.mjs out steak`, and `node test/play.mjs out steak`.

---

## 2. Priority Improvements for Next Rounds (03:50–06:00)

### Priority A — Finish Known Small Issue
- Complete the stashed `44px` minimum touch-target fix on the Somtam ingredient dock button (`43.8px -> >= 44px`), verify on mobile viewport (`390x844` / `360x640`).

### Priority B — Add Classic Steak Sauce (ซอสสเต๊กพริกไทยดำ) + Sauce Cup on Plate
Owner specifically requested **"พร้อมทำซอสด้วย"** with restaurant sauce references (1st choice: **ซอสสเต๊กพริกไทยดำสุดคลาสสิก** / Au Poivre — keep it compact with 1 classic sauce first):
- **Where it fits best in `steak`:** Right after `ราดเนย` (or using the fond in the same pan while the steak rests on the tray!) — `ทำซอสพริกไทยดำ` on `pan` (`['stock', 'sauce_mix']` or `['butter', 'garlic', 'stock', 'sauce_mix']` using existing Western sauces without duplicating `salt`/`pepper`/`olive_oil` from `rub`, e.g. `['cream', 'mustard', 'soy']` + `pepper` moved or shared cleanly if `rules.js` allows, OR `rub` uses `['salt', 'olive_oil']` and `ซอสพริกไทยดำ` uses `['pepper', 'cream', 'mustard', 'soy']` so `new Set(sauces).size === sauces.length` stays valid!).
- **3D Plate (`models.js` `kind === 'steak'`):** Add a small ceramic sauce cup (`cup(g, ...)`) filled with glossy speckled black-pepper gravy beside the sliced steak & roasted garlic cloves (ensure `restOn` / zero floating, zero clipping with steak slices or rim).

### Priority C — Maximize 3D Realism & Depth ("สมจริงและมีมิติที่สุด")
Please visually inspect screenshots on real GPU (`test/plates.mjs`, `test/station.mjs`, `test/serve.mjs`) and elevate depth/material contrast:
1. **Steak Material & Cut-Face Dimensionality (`steak.js` & `models.js`):**
   - Contrast **matte-charred Maillard crust** (`roughness ~0.58–0.68`, darker sear ridges + crisp grill/pan sear lines) against **wet, glossy, juicy pink interior cut-faces** (`roughness ~0.18–0.26`, subtle warm specular sheen + fine intramuscular marbling + clear grey transition band!).
   - Subtle **resting meat juices / glossy brown-butter puddle** right beneath the fanned slices on the ceramic plate (thin low-roughness translucent glaze, never clipping through the plate rim).
   - During `baste` (ราดเนย): foaming golden butter sheen + sizzling steam wisps reacting to basting.
2. **Contact Shadows & Table Depth (`kitchen.js` & `models.js`):**
   - Verify crisp contact shadows under garlic cloves, rosemary stem, sauce cup, and steak slices so nothing looks floating under ACESFilmic tone mapping.
3. **Wok Fire & Steam Polish Check:**
   - Check if `origin/feat/fire-steam-polish` (animated GLSL fire tongues + golden Wok Hei embers + fire-lit steam veils) looks great on real GPU; if so, merge/tune it cleanly into `feat/wok-hei-v2`.

---

## 3. Relay Protocol (Keep Loops Clean & Fast)
- **Claude Code:** Work on `feat/wok-hei-v2`, run real Playwright visual QA + unit tests, log progress & any blockers/screenshots summary in `WORK.md` / `HANDOFF.md`, and `git push origin feat/wok-hei-v2`.
- **Antigravity (04:00–06:00 every 15 min):** Fetches `origin/feat/wok-hei-v2`, audits new commits + code/tests/preloads/recipes/3D math, researches references when helpful, pushes next targeted fixes & updated `AG_REVIEW.md` to `origin/feat/ag-relay`.
- **Hard Rules:** NEVER touch `main` or `backup/v1-original`, NEVER run `wrangler deploy`, NEVER delete `public/js/credits.js`, NEVER leak recipe values to the cook's screen.
