// The studio's own small server: shows the game from public/ and writes what the owner arranged. Usage: node tools/studio/server.mjs [--open]   (PORT=8170)
// STUDIO_DATA=<folder>: try things out; layout.js, looks.js and the dish pictures are then read from and written to that folder, not the game.
// It only listens on this computer and only writes layout.js, looks.js, credits.js, MODELS.md, public/dish/<dish>.webp, new files in public/models and the kept versions in tools/studio/versions.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as R from './ranges.js';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), PUB = path.join(ROOT, 'public'), OPEN = process.argv.includes('--open'), VERSION = 3; // raise it when the page needs something new from this server
let PORT = Number(process.env.PORT ?? 8170), URL_ = `http://127.0.0.1:${PORT}/studio/`;
const TRY = process.env.STUDIO_DATA && path.resolve(process.env.STUDIO_DATA), DATA = TRY || PUB;
if (TRY) { for (const d of ['js', 'dish']) fs.mkdirSync(path.join(TRY, d), { recursive: true }); fs.writeFileSync(path.join(TRY, 'package.json'), '{"type":"module"}'); for (const f of ['js/layout.js', 'js/looks.js']) if (!fs.existsSync(path.join(TRY, f))) fs.copyFileSync(path.join(PUB, f), path.join(TRY, f)); }
const LAYOUT = path.join(DATA, 'js/layout.js'), LOOKS = path.join(DATA, 'js/looks.js'), KEPT = path.join(TRY || HERE, 'versions'), CREDITS = path.join(PUB, 'js/credits.js'), LIST = path.join(ROOT, 'MODELS.md');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webmanifest: 'application/manifest+json', glb: 'model/gltf-binary', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', mp3: 'audio/mpeg', ico: 'image/x-icon' };
const LICENCES = ['CC0', 'CC BY 4.0', 'CC BY 3.0'], NAME = /^[a-z0-9_]{1,40}$/, MODEL = /^[a-z0-9_]{1,40}(\/[\w. -]{1,60})?$/, MOST = 24 * 1024 * 1024; // Cloudflare takes files up to 25 MiB
class Refusal extends Error {}
const must = (ok, why) => { if (!ok) throw new Refusal(why); };

const { DISHES } = await import(pathToFileURL(path.join(PUB, 'js/dishes.js')));
let turn = 0;
const current = async () => { const m = await import(pathToFileURL(LAYOUT) + `?v=${Date.now()}_${turn++}`); return { layout: structuredClone(m.LAYOUT), imported: structuredClone(m.IMPORTED) }; };
const looksNow = async () => structuredClone((await import(pathToFileURL(LOOKS) + `?v=${Date.now()}_${turn++}`)).LOOKS);
const num = (v, lo = -20, hi = 20) => { must(Number.isFinite(v), 'ตัวเลขไม่ถูกต้อง'); return Math.round(Math.min(hi, Math.max(lo, v)) * 1000) / 1000; };
const PLACE = ['x', 'z', 'turn', 'tip', 'roll', 'size'], VIEW = ['turn', 'pitch', 'zoom', 'panX', 'panY'];
const only = (o, keys) => Object.fromEntries(keys.filter((k) => o?.[k] !== undefined).map((k) => [k, k === 'size' ? num(o[k], 0.02, 10) : k === 'zoom' ? num(o[k], 0.3, 4) : num(o[k])]));
export function clean(l) {
  const out = {}, view = only(l.view, VIEW); if (Object.keys(view).length) out.view = view; if (l.bare) out.bare = true;
  const pieces = {}; for (const [k, v] of Object.entries(l.pieces ?? {})) { must(NAME.test(k), `ชื่อชิ้น ${k} ไม่ถูกต้อง`); const p = only(v, PLACE); if (v.off) p.off = true; if (Object.keys(p).length) pieces[k] = p; } if (Object.keys(pieces).length) out.pieces = pieces;
  const more = (l.more ?? []).map((e) => { must(MODEL.test(e.model), 'ชื่อโมเดลไม่ถูกต้อง'); return { model: e.model, ...only(e, PLACE) }; }); must(more.length <= 60, 'ของบนจานเยอะเกินไป'); if (more.length) out.more = more;
  return out;
}
const HEX = /^#[0-9a-f]{6}$/i, filled = (o) => Object.keys(o).length > 0, PROPS = ['olive_oil', 'soy', 'pepper', 'salt', 'bowl', 'crock', 'chopsticks', 'chili1', 'chili2'];
const ranged = (o, r) => Object.fromEntries(Object.entries(r).filter(([k]) => o?.[k] !== undefined).map(([k, [, lo, hi, , was]]) => [k, num(o[k], lo, hi), was]).filter(([, v, was]) => v !== was)), hex = (v) => { must(HEX.test(v), 'สีไม่ถูกต้อง'); return v.toLowerCase(); };
const tone = (t) => ({ ...(t?.pick ? { pick: hex(t.pick), ...ranged(t, R.PICK), mean: num(t.mean ?? 0.3, 0.01, 1) } : {}), ...ranged(t, R.TONE) });
const named = (o, ok, f) => { const l = Object.entries(o ?? {}); must(l.length <= 300, 'รายการเยอะเกินไป'); return Object.fromEntries(l.map(([k, v]) => { must(ok(k), `ชื่อ ${k} ไม่ถูกต้อง`); return [k, f(v)]; }).filter(([, v]) => filled(v))); };
const without = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => (Array.isArray(v) ? v.length : filled(v))));
/** The colours, light, background and table of one dish; only what differs from the game as built. */
export function cleanLook(l) {
  const tints = (o, c) => Object.fromEntries(Object.keys(c).filter((k) => o?.[k] && hex(o[k]) !== (k === 'tint' ? c[k][1] : null)).map((k) => [k, hex(o[k])])), place = (v) => { const p = only(v, PLACE); if (v.off) p.off = true; return p; };
  const things = (l.things ?? []).map((e) => { must(MODEL.test(e.model), 'ชื่อโมเดลไม่ถูกต้อง'); must(['plate', 'cook'].includes(e.at), 'ไม่รู้ว่าวางฉากไหน'); return { model: e.model, at: e.at, ...place(e) }; }); must(things.length <= 40, 'ของบนโต๊ะเยอะเกินไป');
  return without({ light: { ...tints(l.light, R.COLOURS.light), ...ranged(l.light, R.LIGHT) }, back: { ...tints(l.back, R.COLOURS.back), ...ranged(l.back, R.BACK) }, table: tone(l.table), tones: named(l.tones, (k) => NAME.test(k), tone), props: named(l.props, (k) => PROPS.includes(k), place), things });
}
/** The colours of ingredients and tools, the same in every dish. */
export const cleanAll = (a) => without({ items: named(a?.items, (k) => MODEL.test(k), tone), tools: named(a?.tools, (k) => NAME.test(k), tone) });
export function lookText(old, looks) {
  const nl = old.includes('\r\n') ? '\r\n' : '\n', [head] = old.split(/^export const LOOKS/m), L = [];
  for (const [id, l] of Object.entries(looks)) { if (!filled(l)) continue; L.push(`  ${key(id)}: {`); for (const [k, v] of Object.entries(l)) { if (k === 'things') L.push('    things: [', ...v.map((e) => `      ${flat(e)},`), '    ],'); else if (['items', 'tools', 'tones', 'props'].includes(k)) L.push(`    ${k}: {`, ...Object.entries(v).map(([n, t]) => `      ${key(n)}: ${flat(t)},`), '    },'); else L.push(`    ${k}: ${flat(v)},`); } L.push('  },'); }
  return [head.replace(/\r?\n$/, ''), 'export const LOOKS = {', ...L, '};', ''].join(nl);
}
const key = (k) => (/^[a-z_]\w*$/i.test(k) ? k : JSON.stringify(k)), flat = (o) => (Array.isArray(o) ? `[${o.map(flat).join(', ')}]` : o && typeof o === 'object' ? `{ ${Object.entries(o).map(([k, v]) => `${key(k)}: ${flat(v)}`).join(', ')} }` : JSON.stringify(o));
export function text(old, layout, imported) {
  const nl = old.includes('\r\n') ? '\r\n' : '\n', [head] = old.split(/^export const LAYOUT/m), mid = old.match(/^\/\/ Models brought in.*$/m)?.[0] ?? '', L = [];
  for (const [id, l] of Object.entries(layout)) {
    if (!Object.keys(l).length) continue; L.push(`  ${key(id)}: {`); if (l.bare) L.push('    bare: true,'); if (l.view) L.push(`    view: ${flat(l.view)},`);
    if (l.pieces) L.push('    pieces: {', ...Object.entries(l.pieces).map(([k, v]) => `      ${key(k)}: ${flat(v)},`), '    },'); if (l.more) L.push('    more: [', ...l.more.map((e) => `      ${flat(e)},`), '    ],'); L.push('  },');
  }
  return [head.replace(/\r?\n$/, ''), 'export const LAYOUT = {', ...L, '};', mid, 'export const IMPORTED = {', ...Object.entries(imported).map(([k, v]) => `  ${key(k)}: ${flat(v)},`), '};', ''].join(nl);
}
const write = (f, t) => { fs.writeFileSync(f + '.tmp', t); fs.renameSync(f + '.tmp', f); };
const store = (layout, imported) => { const was = fs.readFileSync(LAYOUT, 'utf8'), t = text(was, layout, imported); if (t !== was) write(LAYOUT, t); };
const files = () => fs.readdirSync(path.join(PUB, 'models')).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4));

/** The versions of a dish the owner kept, newest first; a file that cannot be read is left out. */
const shelf = (dish) => { must(DISHES.some((d) => d.id === dish), 'ไม่รู้จักเมนูนี้'); return path.join(KEPT, dish); };
const kept = (dish) => { const d = shelf(dish); return !fs.existsSync(d) ? [] : fs.readdirSync(d).filter((f) => /^\d+\.json$/.test(f)).map((f) => { try { return { id: f.slice(0, -5), ...JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')) }; } catch { return null; } }).filter(Boolean).sort((a, b) => b.id - a.id); };

let line = Promise.resolve(); // one change at a time
const API = {
  async save({ dish, layout, look, all, pictures }) {
    must(DISHES.some((d) => d.id === dish), 'ไม่รู้จักเมนูนี้'); const now = await current(), looks = await looksNow(), l = clean(layout ?? {}), own = cleanLook(look ?? {}), each = cleanAll(all);
    const pics = Object.entries(pictures ?? {}).map(([id, p]) => { const b = /^data:image\/webp;base64,([A-Za-z0-9+/=]+)$/.exec(p)?.[1]; must(b && DISHES.some((d) => d.id === id), 'ภาพจานไม่ถูกต้อง'); return [id, Buffer.from(b, 'base64')]; }); // all of it is checked before anything is written
    if (Object.keys(l).length) now.layout[dish] = l; else delete now.layout[dish]; store(now.layout, now.imported);
    delete looks[dish]; delete looks.all; const next = { ...(filled(each) ? { all: each } : {}), ...looks, ...(filled(own) ? { [dish]: own } : {}) }, was = fs.readFileSync(LOOKS, 'utf8'), t = lookText(was, next); if (t !== was) write(LOOKS, t);
    for (const [id, b] of pics) fs.writeFileSync(path.join(DATA, 'dish', `${id}.webp`), b);
    return { layout: l, look: own, all: each };
  },
  /** Keeps the dish as it is now beside the game; the game itself is not touched. */
  async keep({ dish, name, layout, look, all, picture }) {
    const d = shelf(dish), v = { name: String(name ?? '').trim().slice(0, 60) || 'ไม่ได้ตั้งชื่อ', when: Date.now(), layout: clean(layout ?? {}), look: cleanLook(look ?? {}), all: cleanAll(all) }; must(/^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(picture ?? '') && picture.length < 2e6, 'ภาพไม่ถูกต้อง');
    must(kept(dish).length < 60, 'เก็บไว้เยอะแล้ว ลบแบบที่ไม่ใช้ก่อน'); fs.mkdirSync(d, { recursive: true }); let id = v.when; while (fs.existsSync(path.join(d, `${id}.json`))) id++; write(path.join(d, `${id}.json`), JSON.stringify({ ...v, picture })); return { id: String(id) };
  },
  async forget({ dish, id }) { must(/^\d+$/.test(id), 'ไม่รู้จักแบบนี้'); fs.rmSync(path.join(shelf(dish), `${id}.json`), { force: true }); return {}; },
  /** An ingredient uses a file that is already here; without `file` it goes back to the game's own. */
  async use({ id, file, at }) {
    must(NAME.test(id), 'ชื่อไม่ถูกต้อง'); const now = await current(); if (!file) delete now.imported[id]; else { must(files().includes(file) && !file.startsWith('b_'), 'ไม่มีไฟล์นี้'); now.imported[id] = { file, at: [(at ?? [0, 0, 1]).slice(0, 6).map((v) => num(v))] }; }
    store(now.layout, now.imported); return {};
  },
  async import({ id, file, title, author, link, licence, glb }) {
    must(!TRY, 'โหมดทดลองนำเข้าไฟล์ไม่ได้');
    must(NAME.test(id) && NAME.test(file) && !file.startsWith('b_'), 'ชื่อใช้ได้เฉพาะ a-z 0-9 _'); must(!files().includes(file), 'มีไฟล์ชื่อนี้แล้ว ตั้งชื่ออื่น');
    for (const [v, n] of [[title, 'ชื่อโมเดล'], [author, 'ผู้สร้าง']]) must(typeof v === 'string' && v.trim() && v.length < 160 && !/[\r\n]/.test(v), `ต้องใส่${n}`);
    must(LICENCES.includes(licence), 'ใช้ได้เฉพาะโมเดลที่อนุญาตให้แจกต่อ (CC0 หรือ CC BY)'); let u = null; try { u = new URL(link); } catch { /* told below */ } must(u?.protocol === 'https:', 'ต้องใส่ลิงก์หน้าโมเดล (https://…)');
    const bin = Buffer.from(glb ?? '', 'base64'); must(bin.length > 20 && bin.toString('latin1', 0, 4) === 'glTF' && bin.readUInt32LE(8) === bin.length, 'ไฟล์ไม่ใช่ .glb'); must(bin.length < MOST, 'ไฟล์ใหญ่เกิน 24 MB');
    const now = await current(), row = `  ${JSON.stringify([title.trim(), author.trim(), u.href, licence]).replace(/","/g, '", "')},`;
    const c = fs.readFileSync(CREDITS, 'utf8'), nl = c.includes('\r\n') ? '\r\n' : '\n', end = c.lastIndexOf('];'); must(end > 0, 'อ่าน credits.js ไม่ได้');
    const m = fs.readFileSync(LIST, 'utf8'), nm = m.includes('\r\n') ? '\r\n' : '\n', top = `| ไฟล์ | ขนาด |${nm}|---|---|${nm}`; must(m.includes(top), 'อ่าน MODELS.md ไม่ได้');
    fs.writeFileSync(path.join(PUB, 'models', `${file}.glb`), bin); if (!c.includes(u.href)) write(CREDITS, c.slice(0, end) + row + nl + c.slice(end));
    write(LIST, m.replace(top, () => `${top}| [${file}.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/${file}.glb) | ${Math.round(bin.length / 1024)} KB |${nm}`));
    now.imported[id] = { file, at: [[0, 0, 1]] }; store(now.layout, now.imported); return { size: bin.length };
  },
};
let seen = Date.now();
const body = (req) => new Promise((ok, no) => { const parts = []; let n = 0; req.on('data', (d) => { n += d.length; if (n > MOST * 1.4) { no(new Refusal('ไฟล์ใหญ่เกินไป')); req.destroy(); } else parts.push(d); }); req.on('end', () => ok(Buffer.concat(parts))); req.on('error', no); });
const server = http.createServer(async (req, res) => {
  const send = (code, type, data) => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(data); }, json = (code, o) => send(code, TYPES.json, JSON.stringify(o));
  try {
    if (![`127.0.0.1:${PORT}`, `localhost:${PORT}`].includes(req.headers.host)) return send(403, 'text/plain', 'no'); // another site must not reach it through a name of its own
    const url = new URL(req.url, URL_), p = decodeURIComponent(url.pathname);
    if (req.method === 'POST') {
      if (req.headers.origin !== `http://${req.headers.host}` || !req.headers['content-type']?.startsWith('application/json')) return send(403, 'text/plain', 'no');
      const act = p.startsWith('/studio/api/') && Object.hasOwn(API, p.slice(12)) ? API[p.slice(12)] : null; if (!act) return json(404, { error: 'ไม่มีคำสั่งนี้' });
      const data = JSON.parse(await body(req)), job = line.then(() => act(data)); line = job.catch(() => {}); return json(200, await job);
    }
    if (p === '/studio/ping') { seen = Date.now(); return json(200, { studio: 'cook-duo', version: VERSION, try: !!TRY }); }
    if (p === '/studio/api/files') return json(200, { files: files(), imported: (await current()).imported });
    if (p === '/studio/api/versions') return json(200, kept(url.searchParams.get('dish')));
    if (p === '/studio/perfect.js') return send(200, TYPES.js, fs.readFileSync(path.join(ROOT, 'test/perfect.mjs'), 'utf8').replaceAll('../public/js/', '/js/')); // the cook who does everything right, to get to every station
    if (p === '/studio') { res.writeHead(302, { location: '/studio/' }); return res.end(); }
    const base = p.startsWith('/studio/') ? HERE : TRY && fs.existsSync(path.join(TRY, p)) && /^\/(js\/(layout|looks)\.js|dish\/\w+\.webp)$/.test(p) ? TRY : PUB, rel = p.startsWith('/studio/') ? p.slice(8) : p.slice(1), f = path.resolve(base, rel || 'index.html');
    if (!f.startsWith(base + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return send(404, 'text/plain', 'not found');
    send(200, TYPES[path.extname(f).slice(1)] ?? 'application/octet-stream', fs.readFileSync(f));
  } catch (e) { json(e instanceof Refusal ? 400 : 500, { error: e.message }); if (!(e instanceof Refusal)) console.error(e); }
});
function show() {
  if (!OPEN) return; const tries = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean).flatMap((d) => [`${d}/Microsoft/Edge/Application/msedge.exe`, `${d}/Google/Chrome/Application/chrome.exe`]), exe = tries.find((f) => fs.existsSync(f));
  const [c, a] = exe ? [exe, [`--app=${URL_}`, '--window-size=1440,900']] : process.platform === 'darwin' ? ['open', [URL_]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', URL_]] : ['xdg-open', [URL_]];
  spawn(c, a, { detached: true, stdio: 'ignore' }).on('error', () => console.log('เปิดหน้านี้เอง:', URL_)).unref();
}
server.on('error', async (e) => {
  const other = e.code === 'EADDRINUSE' && await fetch(URL_ + 'ping').then((r) => r.json()).then((j) => j.studio === 'cook-duo' && j).catch(() => false);
  if (other && (other.version ?? 1) < VERSION && PORT < 8180) { console.log(`พอร์ต ${PORT} เป็นโปรแกรมรุ่นเก่าที่ยังเปิดค้าง เปิดรุ่นใหม่ที่พอร์ตถัดไป`); PORT += 1; URL_ = `http://127.0.0.1:${PORT}/studio/`; server.listen(PORT, '127.0.0.1'); return; }
  if (other) { show(); console.log('เปิดอยู่แล้ว:', URL_); setTimeout(() => process.exit(0), 500); } else { console.error(e.code === 'EADDRINUSE' ? `พอร์ต ${PORT} มีโปรแกรมอื่นใช้อยู่ ลอง PORT=8171` : e.message); process.exitCode = 1; }
});
server.on('listening', () => { console.log('ครัวสองใจ สตูดิโอ:', URL_); show(); });
server.listen(PORT, '127.0.0.1');
if (OPEN) setInterval(() => { if (Date.now() - seen > 6 * 60000) process.exit(0); }, 30000).unref(); // the window was closed
