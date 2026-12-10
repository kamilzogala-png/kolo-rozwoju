// Test: 12 zachowanych kart → Księga roku (PDF) + tryb szybki przeglądu. Wymaga serwera jak flow.mjs.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { emptyState } from '../../public/js/domain/schema.js';
import { AREA_IDS } from '../../public/js/domain/defaults.js';
import { addMonths } from '../../public/js/domain/dates.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8080';
const OUT = process.argv[2] || '/tmp/kolo-shots';
mkdirSync(OUT, { recursive: true });

const s = emptyState('2025-11-01');
s.settings.onboarded = true;
s.reviews.push({ month: '2025-11', kind: 'baseline', status: 'done', ratings: Object.fromEntries(AREA_IDS.map((a) => [a, { score: 4, note: '' }])), answers: [], focus: '', lineToFuture: '', cardKept: false, touched: [] });
for (let i = 0; i < 12; i++) {
  const m = addMonths('2025-11', i);
  s.reviews.push({ month: m, kind: 'monthly', status: 'done', step: 11, quick: false, touched: [], budgetOk: true,
    ratings: Object.fromEntries(AREA_IDS.map((a, j) => [a, { score: Math.min(10, 3 + ((i + j) % 6) + Math.floor(i / 4)), note: j === 1 ? 'Notatka ' + (i + 1) : '' }])),
    answers: [{ q: 'Co się udało?', a: 'Miesiąc ' + (i + 1) + ': więcej ruchu, mniej ekranu. Zażółć gęślą jaźń.' }],
    focus: 'Ciało: 3 treningi', lineToFuture: i === 0 ? 'Pamiętaj, po co zacząłeś.' : '', cardKept: true, savedAt: m + '-28T20:00:00' });
}
writeFileSync(OUT + '/seed.json', JSON.stringify(s));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
await ctx.addInitScript(() => sessionStorage.setItem('kolo-browser', '1'));
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.clock.setFixedTime(new Date(2026, 11, 2, 19, 0));
await page.goto(BASE + '/#/ustawienia');
await page.locator('input[type=file]').setInputFiles(OUT + '/seed.json');
await page.getByRole('button', { name: 'Zastąp dane' }).click();
await page.getByRole('heading', { name: 'Twoje koło' }).waitFor();
await page.goto(BASE + '/#/karta/2026-10');
await page.getByText('Księga roku gotowa').waitFor();
await page.getByRole('button', { name: 'Przygotuj Księgę roku (PDF)' }).click();
await page.getByRole('button', { name: /Udostępnij: ksiega-roku/ }).waitFor({ timeout: 20000 });
await page.screenshot({ path: OUT + '/21-ksiega.png' });
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Udostępnij: ksiega-roku/ }).click()]);
await dl.saveAs(OUT + '/ksiega.pdf');
console.log('• Księga ok');

// zdanie sprzed roku + tryb szybki (przegląd listopada 2026)
await page.goto(BASE + '/#/przeglad');
await page.getByRole('heading', { name: 'Listopad 2026' }).waitFor();
await page.getByRole('button', { name: 'Zacznij przegląd' }).click();
await page.getByText('Pamiętaj, po co zacząłeś.').waitFor();
console.log('• zdanie sprzed roku ok');
await page.getByRole('button', { name: 'Tryb szybki' }).click();
await page.getByRole('button', { name: 'Więcej: Ciało' }).click();
await page.screenshot({ path: OUT + '/22-szybki.png', fullPage: true });
await page.getByRole('button', { name: 'Zapisz przegląd' }).click();
await page.getByRole('heading', { name: 'Zapisano przegląd' }).waitFor();
await page.goto(BASE + '/#/karta/2026-11');
await page.screenshot({ path: OUT + '/23-karta-rekord.png' });
await page.goto(BASE + '/#/historia');
await page.screenshot({ path: OUT + '/24-historia-pelna.png', fullPage: true });
console.log('• tryb szybki ok');
await browser.close();
console.log(errors.length ? 'BŁĘDY:\n' + errors.join('\n') : 'Brak błędów konsoli.');
process.exit(errors.length ? 1 : 0);
