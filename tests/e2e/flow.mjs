// Test przepływu w Chromium (ekran iPhone'a). Uruchom: python3 -m http.server 8080 --directory public & node tests/e2e/flow.mjs [katalog-zrzutów]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8080';
const OUT = process.argv[2] || '/tmp/kolo-shots';
import { mkdirSync } from 'node:fs';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const errors = [];
async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, colorScheme: opts.dark ? 'dark' : 'light', serviceWorkers: 'block' });
  await ctx.addInitScript(() => sessionStorage.setItem('kolo-browser', '1'));
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  return { ctx, page };
}
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
const click = (page, text) => page.getByRole('button', { name: text, exact: false }).first().click();
const step = (msg) => console.log('• ' + msg);

const { ctx, page } = await newPage();
await page.clock.setFixedTime(new Date(2026, 10, 15, 18, 0));
await page.goto(BASE + '/');
await page.getByText('Koło rozwoju').first().waitFor();
await shot(page, '01-powitanie');
await click(page, 'Zacznij: ocena wyjściowa');
for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Więcej: Ciało' }).click();
await page.getByRole('button', { name: 'Mniej: Duch' }).click();
await shot(page, '02-ocena-wyjsciowa');
await click(page, 'Zapisz ocenę');
await shot(page, '03-przypomnienie');
await click(page, 'Gotowe');
await page.getByRole('heading', { name: 'Twoje koło' }).waitFor();
await shot(page, '04-kolo-po-starcie');
step('onboarding ok');

// aktywności
await page.getByRole('link', { name: '+ Dodaj aktywność' }).click();
for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Dodaj: Trening' }).click();
await page.getByRole('button', { name: 'Dodaj: Przeczytana książka' }).click();
await page.getByRole('button', { name: 'Dodaj: Medytacja lub cisza' }).click();
await page.getByRole('button', { name: 'Dodaj: Medytacja lub cisza' }).click();
const xpText = await page.locator('.card.dark .b').first().innerText();
step('XP: ' + xpText);
await click(page, 'Wczoraj');
await page.getByRole('button', { name: 'Dodaj: Randka' }).click();
await page.getByPlaceholder('Nazwa, np. lekcja angielskiego').fill('Lekcja angielskiego');
await page.getByRole('button', { name: 'Ciało', exact: true }).click();
await page.getByRole('button', { name: 'Dodaj aktywność', exact: true }).click();
await page.getByRole('button', { name: 'Dodaj: Lekcja angielskiego' }).click();
await shot(page, '05-aktywnosci');
step('aktywności ok');

// pytanie tygodnia
await page.goto(BASE + '/#/kolo');
await page.locator('textarea').first().fill('Poranny trening.');
await page.waitForTimeout(400);

// przegląd listopada: przesuń czas na 3 grudnia
await page.clock.setFixedTime(new Date(2026, 11, 3, 19, 0));
await page.reload();
await page.getByText('Czas na przegląd').waitFor();
await shot(page, '06-kolo-baner');
await page.getByRole('link', { name: 'Czas na przegląd' }).click();
await click(page, 'Zacznij przegląd');
await shot(page, '07-przeglad-liczby');
await click(page, 'Dalej');
await page.getByRole('radio', { name: '7' }).click();
await page.getByLabel('Notatka: Przyjaźń').fill('Dwa spotkania, dobre rozmowy.');
await shot(page, '08-przeglad-obszar');
await click(page, 'Dalej');
await page.getByRole('radio', { name: '8' }).click();
// przerwij przegląd i wróć
await page.goto(BASE + '/#/kolo');
await page.getByText('Dokończ przegląd listopada').waitFor();
step('szkic ok');
await page.getByRole('link', { name: 'Dokończ przegląd listopada' }).click();
for (let i = 0; i < 8; i++) await click(page, 'Dalej');
await page.getByLabel('Co się udało?').fill('Regularne treningi.');
await page.getByRole('radio', { name: 'Tak · +50 XP' }).click();
await page.getByPlaceholder('Trafi na Twoją kartę i wróci za 12 miesięcy').fill('Nie odpuszczaj snu.');
await shot(page, '09-przeglad-refleksje');
await click(page, 'Dalej');
await page.getByLabel('Fokus').fill('Ciało: 3 treningi w tygodniu');
await click(page, 'Zapisz przegląd');
await page.getByRole('heading', { name: 'Zapisano przegląd' }).waitFor();
await shot(page, '10-zapisano');
step('przegląd zapisany');
await page.getByRole('link', { name: 'Zobacz kartę miesiąca' }).click();
await click(page, 'Zachowaj w kolekcji');
await click(page, 'Przygotuj PDF');
await page.getByRole('button', { name: /Udostępnij: karta-2026-11.pdf/ }).waitFor({ timeout: 15000 });
await shot(page, '11-karta');
const [dl] = await Promise.all([page.waitForEvent('download'), click(page, 'Udostępnij: karta')]);
await dl.saveAs(`${OUT}/karta-2026-11.pdf`);
step('PDF ok');

// koło po przeglądzie
await page.goto(BASE + '/#/kolo');
await shot(page, '12-kolo-po-przegladzie');
await page.screenshot({ path: `${OUT}/12b-kolo-cale.png`, fullPage: true });

// cele
await page.goto(BASE + '/#/cele');
await page.getByRole('button', { name: '+ Ciało' }).click();
await page.getByPlaceholder('Cel roczny, np. 150 treningów').fill('150 treningów');
await page.getByText('+ Licznik z aktywności').click();
await page.getByLabel('Aktywność licznika').selectOption('trening');
await page.getByPlaceholder('Jeden konkretny krok').fill('pon, śr, sob');
await click(page, 'Oznacz jako zrobione');
await shot(page, '13-cele');
step('cele ok');

// historia
await page.goto(BASE + '/#/historia');
await shot(page, '14-historia');

// pytania + list
await page.goto(BASE + '/#/pytania');
await page.getByRole('tab', { name: 'Roczne' }).click();
await page.getByLabel('Treść listu').fill('Mam nadzieję, że trenujesz.');
await click(page, 'Zapieczętuj na rok');
await shot(page, '15-pytania-list');

// ustawienia: eksport
await page.goto(BASE + '/#/ustawienia');
const [ex] = await Promise.all([page.waitForEvent('download'), click(page, 'Eksportuj (JSON)')]);
await ex.saveAs(`${OUT}/kopia.json`);
await shot(page, '16-ustawienia');
step('eksport ok');

// trwałość: nowy kontekst z importem
await ctx.close();
const b = await newPage({ dark: true });
await b.page.clock.setFixedTime(new Date(2026, 11, 3, 19, 0));
await b.page.goto(BASE + '/#/ustawienia');
await b.page.locator('input[type=file]').setInputFiles(`${OUT}/kopia.json`);
await b.page.getByText('Podgląd importu').waitFor();
await b.page.getByRole('button', { name: 'Zastąp dane' }).click();
await b.page.getByRole('heading', { name: 'Twoje koło' }).waitFor();
await b.page.waitForTimeout(300);
await shot(b.page, '17-ciemny-kolo');
await b.page.goto(BASE + '/#/aktywnosci');
await shot(b.page, '18-ciemny-aktywnosci');
await b.page.goto(BASE + '/#/karta/2026-11');
await shot(b.page, '19-ciemny-karta');
step('import + tryb ciemny ok');

// duży tekst
await b.page.addStyleTag({ content: 'html{font-size:30px !important}' });
await b.page.goto(BASE + '/#/kolo');
await b.page.addStyleTag({ content: 'html{font-size:30px !important}' });
await b.page.evaluate(() => window.dispatchEvent(new Event('resize')));
await b.page.waitForTimeout(200);
await shot(b.page, '20-duzy-tekst');
await b.ctx.close();

await browser.close();
console.log(errors.length ? 'BŁĘDY KONSOLI:\n' + errors.join('\n') : 'Brak błędów konsoli.');
process.exit(errors.length ? 1 : 0);
