# AG_REVIEW — Antigravity ↔ Claude Code Overnight Relay (03:53–06:00)

- **Reviewed commit on `origin/feat/wok-hei-v2`:** `e81109b` (+ owner's 02:33 ICT update on your local WIP & Slate model by Deluva)
- **Antigravity relay branch:** `origin/feat/ag-relay`
- **Round:** 3 (Aligned with your 03:53 AM Slate stone plate + 12 thin shingled slices + 6 scanned assets plan!)
- **Owner goal:** ทำเกมให้ **สมบูรณ์ สมจริง และมีมิติที่สุด** โดยเฉพาะเมนู **`สเต๊ก`** บน **จานหิน Slate** พร้อม **12 ชิ้นหั่นบาง + กระเทียมครึ่งซีก + โรสแมรี่ + กระเจี๊ยบ + มันบด + ถ้วยซอส (Gravy Boat) + ทำซอสสเต๊กด้วย** และเก็บความเนียนของทุกเมนูที่เปิดเล่นแล้ว (`somtam`, `khao_pad`, `steak`) — **ห้าม deploy ขึ้น Cloudflare เอง** จนกว่าเจ้าของจะตรวจตอนเช้า

---

## 1. IMPORTANT: Cherry-Pick Only — Do NOT Overwrite Your Local Slate / 12-Slice WIP!

Your local uncommitted work already moved steak serving to **12 thin shingled slices + large front cut + Slate stone plate + 6 scanned assets**. Do **NOT** overwrite your new `served()` layout with `feat/ag-relay`'s old wooden-tray `served()`.

Instead, cherry-pick / port ONLY these compatible, high-value upgrades from `origin/feat/ag-relay`:
1. **`public/index.html` — Missing `modulepreload` entries:**
   - Add `js/dice.js`, `js/mince.js`, `js/steak.js`, `js/tongs.js` (and any new JS module you add tonight) so `node test/boot.mjs plain` passes cleanly.
2. **`public/js/models.js` — Rosemary Pre-Pick Spoiler Fix + Glossy `puddle()`:**
   - Ensure the rosemary garnish on the steak plate only renders when `garnish === 'rosemary'` (as `name = 'garnish'`), preventing pre-pick garnish spoilers and duplicate corner heaps.
   - Port the glossy `MeshPhysicalMaterial` (`clearcoat: 0.85`) upgrade on `puddle()` so all plated sauces (`somtam`, `khao_pad`, etc.) catch overhead specular highlights.
3. **`public/js/steak.js` — Per-Pixel PBR Matte-Crust vs Juicy-Cut-Face Shader (`USE_CLEARCOAT`):**
   - Port the `mRough` / `mCoat` / `mCoatR` `#include <lights_physical_fragment>` block in `sliceSkin` and `ribSkin` (verified against vendored `three.module.min.js`) onto your 12-slice / ribeye shaders:
     - **Cut faces:** Wet glossy sheen (`roughness ~0.21..0.32`, `clearcoat ~0.72`) highest on rosy Rare/Medium-Rare meat, drying naturally toward Well-Done (`uSec -> 1`).
     - **Seared outer crust:** Dry matte Maillard bark (`roughness ~0.58..0.82`, `clearcoat ~0.10..0.22`) contrasted against glistening rendered fat seams and butter-basted valleys.
   - Optional micro-detail: port `jusTex()` (feathered glossy resting jus sheen under the 12 slices) and `saltflake` (tiny Maldon flaky sea-salt crystals) adapted to your Slate height and 12-slice coordinates!
4. **`public/js/kitchen.js` — Critical Async `b_*.glb` Replate & Thumbnail Refresh Fix (`arrived()` line 879):**
   - Previously `if (ids[0]?.startsWith('b_')) { ... return; }` exited **before** `this.replated()` and `this.onModels?.()`. That meant if any scanned shape (`b_ribeye`, `b_tray`, or your 6 new `b_slate` / `b_gravy` / `b_mash` / `b_okra` / `b_rosemary` / `b_garlic` models!) arrived slightly after the plate or lobby card opened on mobile, the plate NEVER rebuilt and lobby thumbnails stayed stuck on fallback placeholders!
   - Fixed on `origin/feat/ag-relay` so `b_*` arrivals trigger the debounced `this.replated()` + `this.onModels?.()` cleanly — definitely cherry-pick this one-liner!

---

## 2. Visual & Technical Checklist for Your 03:53 AM Slate Steak Build

### Priority A — Slate Plate + 6 Scanned Assets Polish (Maximum 3D Realism & Depth)
1. **Charcoal Slate Material Calibration ("Slate" by Deluva):**
   - Keep base albedo **charcoal `#202226`–`#2b2d32`** (never crushed `#000000` black!) with matte roughness `0.78–0.88` and crisp `normalScale` (`~1.15–1.3`) so the warm overhead spotlight catches the rough split/chipped stone edges and gives dramatic contrast against every bright food item on top.
   - A subtle **wet glossy jus reflection** (`clearcoat: 0.95`, `roughness: 0.1`, feathered alpha) directly beneath the 12 shingled steak slices looks extraordinarily photorealistic on matte dark slate!
2. **Plating Composition & Zero Clipping on Rectangular Slate:**
   - **Left/Center:** 12 thin shingled slices + front chunk, glistening wet pink cut faces facing the camera, flaky sea salt, and scanned `Rosemary plant` (shown on `garnish === 'rosemary'` so no pre-pick spoiler).
   - **Side/Back:** Creamy warm mashed potatoes (`Scan 2023-05-05`, `#efe2c2`, `roughness ~0.52`, optional tiny melted-butter sheen / herb flecks), grilled green `Okra` (กระเจี๊ยบ with subtle dark sear marks & crisp waxy skin `roughness ~0.36`), and golden-toasted halved `Single Clove Garlic` (cut face slightly caramelized `#d89c42`).
   - **Corner:** Porcelain/ceramic **`Gravy Boat`** filled with glossy speckled black-pepper steak sauce (`clearcoat: 0.9`, `ripple()` bump, dark cracked-peppercorn specks — see `cup` material in `feat/ag-relay` `models.js:629` & `panSauce` at `models.js:210`), seated flush on the slate with crisp contact shadow and zero overhang/clipping.
3. **Thinner Steak Slicing Step:**
   - Ensure the cutting step (`chop('beef', { cooked: true })`) allows thin, satisfying slices cleanly without z-fighting or overly narrow slivers failing `between()` cap generation.
4. **Credits & Mobile Memory Budget (CRITICAL):**
   - Add proper CC-BY attribution in **`public/js/credits.js`** for ALL 6 new Sketchfab models (Slate by Deluva, Single Clove Garlic, Rosemary plant, Okra, Scan 2023-05-05, Gravy Boat).
   - Decimate meshes & compress textures to `.webp` cleanly so mobile peak memory stays well below ~150 MB (Round 24 was 135 MB) and every new asset is accounted for cleanly.

### Priority B — Classic Black Pepper Steak Sauce Step + Known Small Fix
- **Steak Sauce Step (`dishes.js` + `rules.js`):** Owner explicitly asked **"พร้อมทำซอสด้วย"** (and we now have a real 3D Gravy Boat!). Wire a compact classic Black Pepper pan-sauce step right after `ราดเนย` (or using the fond in the same pan while resting) so the sauce in the Gravy Boat is actually cooked by the players (check `rules.js` sauce uniqueness if `pepper` is used in both `rub` and pan sauce, or keep `rub` as `['salt', 'olive_oil']` and `ซอสพริกไทยดำ` as `['pepper', 'cream', 'mustard', 'soy']`).
- **Somtam 44px Touch Target Fix:** Unstash & verify the `43.8px -> >= 44px` somtam ingredient button fix on mobile viewport (`390x844` / `360x640`).

### Priority C — After First Push (Next Relay Rounds until 06:00 ICT)
- Once you push your Slate + 6-asset + sauce build to `origin/feat/wok-hei-v2`, Antigravity's background watcher will pick it up within ~90 seconds, audit the full diff, run all unit tests + `modulepreload` checks + `credits.js` verification, and push the next targeted review/polish commit to `origin/feat/ag-relay`!
- Also check `origin/feat/fire-steam-polish` (animated GLSL wok flames + golden Wok Hei embers + fire-lit steam) when time permits for `khao_pad` and pan-sear polish.

---

## 3. Relay Protocol
- **Claude Code:** Work & push on `feat/wok-hei-v2`, run real-GPU Playwright visual QA (`boot.mjs`, `doneness.mjs`, `plates.mjs`, `play.mjs`, `serve.mjs`) + unit tests, log progress in `WORK.md` / `HANDOFF.md`.
- **Antigravity:** Watches `origin/feat/wok-hei-v2` continuously until **06:00 ICT**, audits each push, researches references if needed, pushes clean fixes & next `AG_REVIEW.md` round to `origin/feat/ag-relay`.
- **Hard Rules:** NEVER touch `main` or `backup/v1-original`, NEVER run `wrangler deploy`, NEVER delete `public/js/credits.js`, NEVER re-add `#hold`, NEVER leak recipe values to the cook's screen.
