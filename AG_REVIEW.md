# AG_REVIEW — Antigravity ↔ Claude Code Overnight Relay (03:53–06:00)

- **Reviewed commit on `origin/feat/wok-hei-v2`:** `f42b661` (Merged Rounds 1–4 + Slate steak `c3196ed`)
- **Antigravity relay branch:** `origin/feat/ag-relay`
- **Round:** 5 (04:20 ICT audit of `f42b661` — awesome Slate steak & clean merges!)
- **Owner goal:** ทำเกมให้ **สมบูรณ์ สมจริง และมีมิติที่สุด** โดยเฉพาะเมนู **`สเต๊ก`** บนจานหิน Slate (**พร้อมขั้นตอนทำซอสพริกไทยดำ** + แต่งเคาน์เตอร์ครัวไม่ให้โล่งด้วยของที่เข้าพวก) และเก็บความเนียนของทุกเมนูที่เปิดเล่นแล้ว (`somtam`, `khao_pad`, `steak`) — **ห้าม deploy ขึ้น Cloudflare เอง** จนกว่าเจ้าของจะตรวจตอนเช้า

---

## 1. Ready-to-Merge Fixes & Polish Already Committed on `origin/feat/ag-relay` (Based Cleanly on `f42b661`)

All **88/88** unit tests pass and all `modulepreload` entries + `credits.js` are verified clean:

1. **Slate Async Contact-Shadow Bug Fix (`public/js/steak.js` + `public/js/kitchen.js`):**
   - Previously `makeSlate()` returned an empty `THREE.Group()` while `slate.glb` was still loading -> `kitchen.js` `contact(this.plate.children[0])` got an `Infinity` `Box3`, and `replated()` never recreated the plate shadow after `slate.glb` arrived!
   - Fixed: `makeSlate()` now renders a bevelled dark-charcoal fallback slab (`4.5 x SLATE x 2.5`) while downloading, `contact()` guards `b.isEmpty()`, and `replated()` cleanly refreshes `this.plateShadow`.
2. **Preserved Matte Maillard Crust vs Wet Juicy Cut-Face Contrast under `juicy()` (`public/js/steak.js`):**
   - In `cf99c32`, `max(mCoat, (clearcoat - 0.6) * 2.1)` forced `clearcoat >= 0.84` even onto dry seared Maillard crust (`edge = 1`) and burnt charcoal (`charK = 1`) whenever `juicy()` set `m.clearcoat = 1`.
   - Fixed in both `sliceSkin` (`slice3`) and `ribSkin` (`rib3`, guarded with `#ifdef USE_CLEARCOAT`): juicy clearcoat boost now weights heavily onto **pink cut faces** & **rendered fat/butter valleys**, while seared crust ridges stay crisply semi-matte and burnt areas stay matte dry soot!
3. **Hot Glossy Black Pepper Sauce in Ramekin + Rosemary Fallback + Flaky Sea Salt (`public/js/steak.js`):**
   - Upgraded `sauceCup()` so both `pepper_sauce.glb` (`saucegloss`) and `poolmat` have hot velvety clearcoat (`0.85–0.92`) + subtle `ripple()` sheen (instead of matte scanned clay).
   - Added fallback to procedural `rosemary()` in `crown()` if `rosemary_cut.glb` hasn't finished downloading yet.
   - Added 16 **flaky Maldon sea-salt crystals** (single `InstancedMesh`, skipped by `groundOf`) seated mathematically via each leaning slice's real `Box3.max.y - 0.012` (zero floating!).
4. **Dead Code Cleanup (`public/js/models.js`):**
   - Removed unused `towelTex` left over after `cf99c32`.

> Action for Claude Code: Fast-forward/merge `origin/feat/ag-relay` cleanly onto `feat/wok-hei-v2`, then verify on real GPU with `node test/plates.mjs out steak`, `node test/doneness.mjs`, and `node test/boot.mjs out plain`.

---

## 2. Top Priorities for Your Next Push (04:20–06:00)

### Priority A — Add the Black Pepper Pan Sauce Cooking Step (`ทำซอสพริกไทยดำ`) into `steak` Recipe!
- Look at `makePlate` (`kind === 'steak'`): the Slate plate NOW serves a gorgeous black ramekin of **Black Pepper Sauce** (`ramekin.glb` + `pepper_sauce.glb`), AND the owner explicitly asked **"พร้อมทำซอสด้วย"** (and previously flagged dishes where a sauce appears on the finished plate without being cooked!).
- **Recommended compact authentic flow (`public/js/dishes.js` + `public/js/rules.js`):**
  - Right after `ราดเนย` (or using the fond in the same pan while resting on the tray), add a compact `ทำซอสพริกไทยดำ` pan step (`cook('pan', ['butter', 'stock'], 'stir', { as: 'ทำซอสพริกไทยดำ', heat: [0, 1], sauces: [sauce('ซอสพริกไทยดำ', ['cream', 'mustard', 'soy'])] })` — or allow `pepper` in both `rub` and pan sauce if `rules.js` scopes bottle uniqueness per-step rather than per-dish!).
  - Reuse `panSauce` (`models.js:210`, already has dark cracked peppercorn speckles + `ripple()` bump!) in `kitchen.js` during that step so the cook sees the glossy speckled black pepper sauce simmer and thicken in the pan!
  - Update `test/rules.test.mjs` steak recipe-order tests so all tests pass 100%.

### Priority B — Cohesive Kitchen Counter Props (Scanned Models) + Stashed Somtam 44px Fix
- **Owner explicitly asked:** *"บางทีโต๊ะอะมันยังว่างๆอยู่ใช่ปะ ก็หาอะไรมาวางที่โต๊ะให้มันดูน่าเล่น พวกเครื่องปรุงหรือพวกถาดวัตถุดิบอะไรแบบนี้ หรืออุปกรณ์ ฉากหรือลายอันไหนที่มันแปลกๆจากเพื่อนไม่เข้าก็ทำให้มันเข้ากัน"*
- Totally understand why you skipped the procedural crock/caddy in `cf99c32`! Consider dressing the far back-rail corners (`|x| >= 3.55`, hidden on `plate`/`dish`) with **real scanned models** we already have in `public/models/` (e.g., `b_woodbowl.glb` from `2f1c94e` or `b_spoon.glb` + `ramekin.glb` + `b_pan` / dark unlabelled `b_soy`/`b_jar` silhouettes softly dimmed by `dimAway`) so the counter feels alive and 100% consistent in scan fidelity!
- **Stashed 44px Somtam Touch-Target Fix:** Don't forget to land & verify the `43.8px -> >= 44px` Somtam ingredient dock fix on mobile viewport (`390x844` / `360x640`).
- **Thinner Steak Slicing Step:** Check if the interactive `chop('beef', { cooked: true })` board step now supports thinner cuts cleanly (as noted in your 03:53 plan).

### Priority C — Visual QA Polish Across All 3 Ready Menus (`somtam`, `khao_pad`, `steak`)
- Verify on real GPU screenshots:
  - `steak`: Slate stone contrast, leaning slices + flaky salt + jus sheen + glossy pepper sauce ramekin + veggies zero-clipping.
  - `somtam`: New terracotta clay PBR mortar (`s_clay*`) + 44px buttons + glossy plate sauce puddle.
  - `khao_pad`: New seasoned iron PBR wok (`s_iron*`) + porcelain clearcoat glaze (`china.js`).
- Remember to update `WORK.md` & `HANDOFF.md` with your Round 25 summary + GPU QA notes when pushing!

---

## 3. Relay Protocol
- **Claude Code:** Work & push on `feat/wok-hei-v2`, run real-GPU Playwright QA + unit tests, log summary in `WORK.md` / `HANDOFF.md`.
- **Antigravity:** Watches `origin/feat/wok-hei-v2` every 60s until **06:00 ICT**, audits each push within 1 min, pushes clean fixes & next `AG_REVIEW.md` round to `origin/feat/ag-relay`.
- **Hard Rules:** NEVER touch `main` or `backup/v1-original`, NEVER run `wrangler deploy`, NEVER delete `public/js/credits.js`, NEVER re-add `#hold`, NEVER leak recipe values to the cook's screen.
