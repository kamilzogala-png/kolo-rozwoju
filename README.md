# Koło rozwoju

Prywatna aplikacja na iPhone'a (PWA): miesięczne przeglądy 9 obszarów życia, XP za aktywności, cele i historia.
Bez kont, serwera i analityki. Dane zostają w telefonie (IndexedDB).

## Instalacja na iPhonie

1. Otwórz adres aplikacji w **Safari**.
2. **Udostępnij → Do ekranu początkowego → Dodaj**.
3. Otwieraj **tylko z ikony**. Karta Safari ma osobne dane.
4. Zrób ocenę wyjściową i dodaj przypomnienie do Kalendarza (Ustawienia).

## Kopia zapasowa

- Ustawienia → **Eksportuj (JSON)** → Zachowaj w Plikach → iCloud Drive.
- Po każdym przeglądzie aplikacja przypomina o kopii, jeśli ostatnia była ponad 25 dni temu.
- **Usunięcie ikony z ekranu początkowego kasuje dane.** Przed usunięciem lub zmianą telefonu zrób eksport, a na nowym telefonie: Ustawienia → Importuj.

## Struktura

```
public/            statyczna aplikacja (to serwuje Vercel)
  js/domain/       czysta logika: daty, XP, poziomy, przeglądy, podsumowania, schemat
  js/ui/           ekrany (Preact + htm, bez kroku budowania)
  js/pdf/          karta miesiąca i Księga roku (jsPDF + osadzony Manrope)
  sw.js            service worker (WYGENEROWANY)
  ics/             przypomnienia do Kalendarza (WYGENEROWANE)
scripts/           build-sw.mjs, gen-ics.mjs
tests/             testy jednostkowe (node --test) i e2e (Playwright)
```

## Praca nad kodem

```bash
npm test                         # testy logiki (bez zależności)
node scripts/build-sw.mjs        # po KAŻDEJ zmianie w public/ (nowa wersja offline)
npm run serve                    # http://localhost:8080
node tests/e2e/flow.mjs /tmp/zrzuty   # pełny scenariusz w Chromium (wymaga Playwright)
node tests/e2e/book.mjs /tmp/zrzuty   # Księga roku + tryb szybki
node tests/e2e/offline.mjs            # service worker i praca bez sieci
# pod podkatalogiem jak na Pages: BASE=http://localhost:8081/kolo-rozwoju node tests/e2e/flow.mjs
```

Test `sw.test.mjs` nie przejdzie, jeśli zapomnisz przebudować `sw.js`.

## Reguły XP

| Aktywność | XP | Obszary | Rytm | 100% | 50% | potem |
|---|---|---|---|---|---|---|
| Trening | 10 | Ciało | tydzień | 1–4 | 5–6 | 20% |
| Książka | 60 | Umysł 2/3, Rozwój 1/3 | miesiąc | 1–2 | 3–4 | 20% |
| Czas z przyjaciółmi | 15 | Przyjaźń | tydzień | 1–2 | 3–4 | 20% |
| Czas z rodziną | 15 | Rodzina | tydzień | 1–3 | 4–5 | 20% |
| Randka | 20 | Miłość | tydzień | 1–2 | 3 | 20% |
| Medytacja / cisza | 5 | Duch | dzień | 1 | 2 | 20% |
| Krok ku celowi | 30 | Misja | tydzień | 1–3 | 4–5 | 20% |
| Miesiąc zgodny z budżetem | 50 | Finanse | miesiąc | 1 | — | 0 |

Własne aktywności: dzień [1, 1], tydzień [3, 2], miesiąc [12, 8].
Poziom ogólny L wymaga 100·L·(L−1) XP, poziom obszaru 50·L·(L−1). XP liczony zawsze od nowa z wpisów (setne części, podział metodą największej reszty).

## Wdrożenie

**GitHub Pages (główne):** workflow `.github/workflows/pages.yml` przy każdym pushu na `main` uruchamia testy i publikuje katalog `public/`.
Adres: https://kamilzogala-png.github.io/kolo-rozwoju/
Jednorazowo: Settings → Pages → Source: **GitHub Actions** (repozytorium publiczne albo konto GitHub Pro).

Aplikacja używa wyłącznie ścieżek względnych, więc działa też w katalogu głównym domeny.
**Vercel (opcjonalnie):** `vercel.json` ustawia katalog `public` bez budowania, z nagłówkami cache i bezpieczeństwa.

Po wdrożeniu nowej wersji w aplikacji pojawi się baner „Dostępna nowa wersja”.

## Licencje

Preact (MIT), htm (Apache-2.0), jsPDF (MIT), font Manrope (SIL OFL 1.1, `public/fonts/OFL.txt`).
