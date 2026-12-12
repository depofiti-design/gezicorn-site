// Kullanım: node run.mjs <adım.mjs>  -> açık Chrome'a bağlanır, adımı çalıştırır, ekran görüntüsü + görünür metin özeti verir
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
const b = await chromium.connectOverCDP('http://localhost:9333', { timeout: 90000 });
const ctx = b.contexts()[0];
let page = ctx.pages().find((p) => p.url().includes('studio.youtube.com')) || ctx.pages()[0] || await ctx.newPage();
const step = process.argv[2];
if (step) { const m = await import(pathToFileURL(step).href); const r = await m.default(page, ctx); if (r) page = r; }
await page.waitForTimeout(1500);
await page.bringToFront().catch(() => {}); await page.screenshot({ path: 'shot.png', timeout: 8000 }).catch(() => console.log('(ekran görüntüsü alınamadı)'));
console.log('URL', page.url());
const txt = await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').slice(0, 2500));
console.log(txt);
await b.close().catch(() => {});
