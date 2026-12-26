// The studio in its try mode: nothing of the game is written. Usage: node test/studio.mjs [look|<step>…]   (starts its own server on 8171)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const DATA = process.env.STUDIO_DATA ?? fs.mkdtempSync(path.join(os.tmpdir(), 'studio-')), PORT = '8171';
const server = spawn(process.execPath, ['tools/studio/server.mjs'], { env: { ...process.env, PORT, STUDIO_DATA: DATA }, stdio: 'inherit' });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await browser.newPage({ viewport: { width: 1440, height: 900 } }), errors = [];
p.on('pageerror', (e) => errors.push(e.message)); p.setDefaultTimeout(8000); p.on('dialog', (d) => d.accept());
export const open = async (dish) => { await p.addInitScript((d) => { localStorage.studioDish = d; }, dish); await p.goto(`http://127.0.0.1:${PORT}/studio/`, { timeout: 60000 }); await p.waitForFunction(() => game.contentWindow.studio?.places && Object.keys(game.contentWindow.studio.places()).length, null, { timeout: 60000 }); await p.waitForTimeout(3500); const on = await p.locator('#dish').inputValue(); if (on !== dish) throw Error(`opened ${on}, not ${dish}`); };
export const S = (f, a) => p.evaluate(`(async (S, a) => (${f})(S, a))(game.contentWindow.studio, ${JSON.stringify(a) ?? 'null'})`);
export { p, errors, DATA };
export const end = async (bad = []) => { bad.push(...errors); console.log(bad.length ? 'FAIL ' + bad.slice(0, 5).join('\n') : 'ok'); await browser.close(); server.kill(); process.exit(bad.length ? 1 : 0); };
setTimeout(() => { console.log('too slow'); server.kill(); process.exit(2); }, 170000).unref();
