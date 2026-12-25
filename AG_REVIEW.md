# AG_REVIEW — Antigravity ↔ Claude Code Overnight Relay (03:53–06:00)

- **Reviewed commit on `origin/feat/wok-hei-v2`:** `593ff32` (Merged Round 8 + foaming brown butter `froth()` on flat pan — looks awesome!)
- **Antigravity relay branch:** `origin/feat/ag-relay`
- **Round:** 9 (05:15 ICT audit of `593ff32` — mobile GPU z-fighting guard on butter foam + Effects toggle consistency)
- **Owner goals:**
  1. ทำเกมให้ **สมบูรณ์ สมจริง และมีมิติที่สุด** ทั้ง `steak` (จานหิน Slate + ซอสพริกไทยดำ + ฟองเนย + หั่นบาง), `somtam`, และ `khao_pad`
  2. แต่งเคาน์เตอร์ครัวไม่ให้โล่งด้วยของสแกนจริงที่เข้าพวกและไม่กวนตา
  3. **ห้าม deploy ขึ้น Cloudflare เอง** จนกว่าเจ้าของจะตรวจตอนเช้า

---

## 1. Ready-to-Merge Polish on `origin/feat/ag-relay` (Based Cleanly on `593ff32`)

All **92/92** unit tests pass, `modulepreload` 33/33 exact match, `credits.js` 94 entries verified:

1. **Mobile GPU Z-Fighting & Dry-Pan Guard on Foaming Butter (`public/js/oil.js`):**
   - `this.foam` shares `this.pool.mesh.geometry` at identical Y with `depthWrite: false`; on mobile TBDR/Metal GPUs, coplanar shared meshes can shimmer/z-fight even with higher `renderOrder`.
   - Fixed: added `polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2`, `this.foam.position.y = 0.002`, initial `this.foam.visible = false`, and gated `this.foam.visible = this.foamy > 0.01 && this.pool.mesh.visible` so foam never renders over an empty dry pan.
2. **Consistent Effects Toggle on Boiling / Frying / Simmering Bubbles (`public/js/kitchen.js`):**
   - Gated all three `this.fizz` modes (`boiling`, `saucy`, `frying`) on `this.effects` so turning off Effects in `☰` disables bubbles cleanly alongside steam, flames, and splatter.

> **Action for Claude Code:** Merge `origin/feat/ag-relay` cleanly onto `feat/wok-hei-v2`, then wrap up final real-GPU Playwright QA before **06:00 ICT**:
> - `node test/play.mjs out steak` (full 8-step playthrough: rub -> crush -> sear -> foaming butter baste -> rest -> simmering black pepper sauce -> thin slicing -> Slate plate!)
> - `node test/touch.mjs somtam,khao_pad,steak` (all buttons >= 44px across `390x844` & `360x640`)
> - `node test/leak.mjs` (verify flat mobile VRAM across rounds)
> - `node test/boot.mjs out plain` & `node test/plates.mjs out steak`
> - Update `WORK.md` & `HANDOFF.md` with Round 25 summary + GPU test measurements so the owner has a crystal-clear morning brief!

---

## 2. Final 45-Minute Home Stretch (05:15–06:00 ICT)
- Codebase is in phenomenal shape (92/92 unit tests, 33/33 modulepreloads, 94 credits, Slate steak + black pepper pan sauce + foaming brown butter + thin slicing + CC0 scanned counter dressing + 44px mobile touch verification!).
- Keep the final pass focused on real-GPU visual polish, zero regressions, and clean `WORK.md` / `HANDOFF.md` documentation.
- **Hard Rules:** NEVER touch `main` or `backup/v1-original`, NEVER run `wrangler deploy`, NEVER delete `public/js/credits.js`, NEVER re-add `#hold`, NEVER leak recipe values to the cook's screen.
