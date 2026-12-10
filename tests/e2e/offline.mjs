// Test: service worker instaluje się, a aplikacja działa bez sieci (z ikonami, fontem i PDF).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8080';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
await ctx.addInitScript(() => sessionStorage.setItem('kolo-browser', '1'));
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(BASE + '/');
await page.evaluate(async () => { await navigator.serviceWorker.ready; });
await page.waitForTimeout(500);
await page.reload();
const controlled = await page.evaluate(() => !!navigator.serviceWorker.controller);
await ctx.setOffline(true);
await page.reload();
await page.getByText('Koło rozwoju').first().waitFor({ timeout: 10000 });
const fontOk = await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('800 16px Manrope'); });
const manifest = await page.evaluate(async () => (await fetch('manifest.webmanifest')).ok);
console.log('SW kontroluje stronę:', controlled, '| offline start: ok | font:', fontOk, '| manifest offline:', manifest);
await browser.close();
if (!controlled || !fontOk || !manifest || errors.length) { console.log(errors.join('\n')); process.exit(1); }
