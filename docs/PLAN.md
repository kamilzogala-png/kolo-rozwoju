# Koło rozwoju — plan stworzenia i wdrożenia (PWA)

Wersja planu: 10 grudnia 2026. Podstawa: Twój prompt, szkic z Claude Design („Koło rozwoju – draft aplikacji”) i ustalenia z rozmowy.

---

## 1. Założenia

| Decyzja | Wybór | Powód |
|---|---|---|
| Platforma | PWA, czyli strona dodana do ekranu początkowego iPhone'a | Bez Maca, opłat i App Store. Szkic jest już w HTML/JS. |
| Użytkownik | Tylko Ty | Bez kont, logowania i analityki. |
| Dane | IndexedDB w telefonie | Nic nie wychodzi z telefonu poza plikami, które sam zapiszesz lub wyślesz. |
| Kod | Prywatne repozytorium GitHub | Kontener sesji jest tymczasowy, więc kod musi gdzieś zostać na stałe. |
| Hosting | Vercel, plan Hobby (darmowy), sama strona statyczna | Push na gałąź `main` wdraża nową wersję automatycznie. |
| Technologia | HTML + CSS + moduły JS, Preact i htm dołączone jako pliki | Bez kroku budowania i bez zależności z sieci w trakcie działania. |
| Język | Polski, daty `pl-PL`, własne tablice nazw miesięcy (mianownik i dopełniacz) | `Intl` w Safari nie zawsze daje formę „listopad”. |

**Czego PWA nie da i czym to zastępujemy:**

| Wymaganie z promptu | Zamiennik |
|---|---|
| Lokalne powiadomienia w niedzielę wieczorem | Cykliczne wydarzenie w Kalendarzu iOS (plik `.ics` z alarmem). |
| „Zachowaj (Pliki)” i „Wyślij mailem” | Systemowy arkusz udostępniania przez Web Share API z plikiem PDF. Są w nim Pliki, Mail i inne aplikacje. |
| SwiftData i kopia przez iCloud | Eksport JSON do Plików. Zapis w folderze iCloud Drive daje kopię w chmurze. |
| Dynamic Type | `font: -apple-system-body` na elemencie `html` i wszystkie rozmiary w `rem`. Safari na iOS skaluje wtedy tekst zgodnie z ustawieniem systemowym. |

---

## 2. Struktura projektu

```
kolo-rozwoju/
├─ public/                       ← to serwuje Vercel
│  ├─ index.html                 ← szkielet, meta iOS, rejestracja service workera
│  ├─ manifest.webmanifest
│  ├─ sw.js                      ← service worker (offline, aktualizacje)
│  ├─ icons/                     ← apple-touch-icon 180, 192, 512, maskable 512
│  ├─ fonts/                     ← Manrope .woff2 (UI) + Manrope .ttf (do PDF, polskie znaki)
│  ├─ ics/                       ← niedziela-18.ics … niedziela-21.ics
│  ├─ css/app.css                ← zmienne kolorów, jasny i ciemny, safe-area
│  ├─ vendor/                    ← preact.mjs, hooks.mjs, htm.mjs, jspdf.umd.min.js
│  └─ js/
│     ├─ main.js                 ← start, router (#/kolo, #/przeglad …), dolne menu
│     ├─ store.js                ← IndexedDB, autozapis, migracje, import/eksport
│     ├─ domain/                 ← CZYSTA logika, bez DOM (testowana w Node)
│     │  ├─ defaults.js          ← obszary, aktywności, pytania
│     │  ├─ dates.js             ← klucze dnia/tygodnia/miesiąca, tygodnie ISO
│     │  ├─ xp.js                ← mnożniki, podział na obszary, sumy
│     │  ├─ levels.js            ← poziom z XP, postęp do następnego
│     │  ├─ review.js            ← miesiąc przeglądu, szkic, walidacja
│     │  └─ summary.js           ← trend, podsumowanie roku, rok do roku, rekord
│     ├─ ui/                     ← ekrany: kolo, aktywnosci, przeglad, pytania,
│     │                            cele, historia, karta, ustawienia, onboarding
│     │  └─ components/          ← radar.js, bars.js, trend.js, stepper.js, toast.js
│     └─ pdf/                    ← card.js (karta miesiąca), book.js (Księga roku)
├─ tests/                        ← node --test (bez zależności)
├─ vercel.json                   ← nagłówki cache i bezpieczeństwa
├─ package.json                  ← tylko skrypt "test"
└─ README.md                     ← instalacja na iPhonie, kopia zapasowa
```

Nazwy plików są bez polskich znaków, żeby nie było problemów z URL-ami.

---

## 3. Model danych

Jeden dokument JSON trzymany w IndexedDB (magazyn `kolo`, klucz `state`) i ten sam format w eksporcie. Wszystkie daty to **lokalne napisy**, nie znaczniki czasu. Dzięki temu wpis z 23:30 nie przeskoczy na następny dzień przez strefę czasową.

```js
{
  schemaVersion: 1,
  createdAt: "2026-12-10",

  activityTypes: [{
    id: "trening",                    // wbudowane mają stałe id, własne: "c_<losowe>"
    name: "Trening",
    xp: 10,                           // 5 / 15 / 30 / 60 dla własnych
    shares: [{ area: "cialo", weight: 1 }],   // wagi sumują się do 1
    rhythm: "week",                   // "day" | "week" | "month"
    tiers: [4, 2],                    // 4× po 100%, potem 2× po 50%, dalej 20%
    hardCap: null,                    // np. 1 dla budżetu: powyżej = 0 XP
    builtIn: true, archived: false, order: 1
  }],

  entries: [{
    id: "e_…", date: "2026-12-09", createdAt: "2026-12-09T19:12:03",
    typeId: "trening",
    snap: { xp: 10, shares: [...], rhythm: "week", tiers: [4,2], hardCap: null }
    // snap = zamrożona kopia z chwili wpisu; późniejsza edycja typu nie zmienia historii
  }],

  reviews: [{
    month: "2026-11",                 // za który miesiąc (nie kiedy zapisano)
    kind: "monthly",                  // "baseline" dla oceny wyjściowej
    status: "draft",                  // "draft" | "done"
    step: 4,                          // gdzie przerwano
    ratings: { przyjazn: { score: 6, note: "" }, … },   // 9 kluczy
    budgetOk: true,                   // pytanie tak/nie, tworzy wpis „Budżet”
    answers: [{ q: "Co się udało?", a: "…" }],
    focus: "Ciało: 3 treningi w tygodniu",
    lineToFuture: "…",                // wraca w przeglądzie za 12 miesięcy
    cardKept: false,
    savedAt: "2026-12-03T20:40:00"
  }],

  questions: [{ id, text, kind: "monthly" | "yearly", order, active: true }],
  weeklyAnswers: [{ week: "2026-12-07", q: "…", a: "…" }],   // week = poniedziałek

  goals: [{
    id, year: 2027, area: "cialo", active: true,       // maks. 3 aktywne w roku
    yearly: "150 treningów",
    quarters: ["36 treningów", "", "", ""],
    weekly: { text: "pon, śr, sob", done: { "2027-01-04": true } },
    counter: { typeId: "trening", target: 150 }        // opcjonalny licznik z wpisów
  }],

  letters: [{ id, text, sealedAt: "2026-12-10", opensAt: "2027-12-10" }],

  settings: { reminderHour: 19, lastBackupAt: null, weeklyQuestionSeed: 0 }
}
```

**Obszary** to stała lista, a nie dane: `przyjazn, cialo, umysl, duch, misja, finanse, rozwoj, rodzina, milosc` z polskimi etykietami i kolorami do PDF ze szkicu.

**Migracje:** `store.js` ma tablicę funkcji `migrations[n]`. Przy starcie i przy imporcie dokument przechodzi z wersji `schemaVersion` do bieżącej. Import najpierw sprawdza poprawność, potem pokazuje podgląd („42 wpisy, 3 przeglądy”) i dopiero po potwierdzeniu zastępuje dane.

**Zapis:** każda zmiana stanu jest zapisywana po 300 ms ciszy oraz natychmiast przy `visibilitychange` (przejście aplikacji w tło). Przy starcie aplikacja wywołuje `navigator.storage.persist()`.

---

## 4. Reguły XP (do akceptacji)

Zamiast jednego limitu 12/20 na miesiąc każda aktywność ma swój rytm. Pierwsze `tiers[0]` powtórzeń w okresie daje 100%, kolejne `tiers[1]` po 50%, dalsze po 20%. `hardCap` ucina wszystko ponad limit do 0.

| Aktywność | XP | Obszary | Rytm | 100% | 50% | potem |
|---|---|---|---|---|---|---|
| Trening | 10 | Ciało | tydzień | 1–4 | 5–6 | 20% |
| Książka | 60 | Umysł 2/3, Rozwój 1/3 | miesiąc | 1–2 | 3–4 | 20% |
| Czas z przyjaciółmi | 15 | Przyjaźń | tydzień | 1–2 | 3–4 | 20% |
| Czas z rodziną | 15 | Rodzina | tydzień | 1–3 | 4–5 | 20% |
| Randka | 20 | Miłość | tydzień | 1–2 | 3 | 20% |
| Medytacja / cisza | 5 | Duch | dzień | 1 | 2 | 20% |
| Krok ku celowi | 30 | Misja | tydzień | 1–3 | 4–5 | 20% |
| Miesiąc zgodny z budżetem | 50 | Finanse | miesiąc | 1 | — | 0 (limit 1) |

- **Budżet** nie jest na liście „+”. Wpis tworzy odpowiedź „tak” w przeglądzie, z datą ostatniego dnia ocenianego miesiąca. Zmiana na „nie” usuwa ten wpis.
- **Własna aktywność:** nazwa, XP (5/15/30/60), jeden lub kilka obszarów (XP po równo), rytm. Domyślne progi: dzień [1, 1], tydzień [3, 2], miesiąc [12, 8]. Ten ostatni to Twoja pierwotna reguła.
- **Okresy:** dzień = data. Tydzień = tydzień ISO od poniedziałku; tydzień na przełomie miesięcy liczy się raz, jako całość. Miesiąc = `RRRR-MM`.
- **Kolejność w okresie:** według `date`, potem `createdAt`. XP jest **zawsze liczony od nowa z wpisów**. Cofnięcie dowolnego wpisu poprawnie przelicza pozostałe.
- **Ułamki:** liczymy w setnych częściach XP (liczby całkowite). XP wpisu = `snap.xp × 100 × mnożnik%`. Podział na obszary metodą największej reszty, więc suma obszarów jest zawsze równa sumie ogólnej. Na ekranie XP zaokrąglony w dół.
- **Poziom:** ogólny `L` wymaga `100·L·(L−1)` XP, a obszar `50·L·(L−1)`. Start: poziom 1 i 0 XP. XP nigdy się nie zeruje.
- XP **nie zmienia ocen**. Ekran „Twój miesiąc w liczbach” pokazuje fakty, ale niczego nie podpowiada.

---

## 5. Ekrany (co dokładnie powstaje)

Dolne menu: **Koło · Przegląd · Cele · Historia** z ikonami SVG ze szkicu. Uwzględnia `env(safe-area-inset-bottom)`. Ustawienia są pod ikoną koła zębatego w nagłówku Koła.

### Onboarding (pierwsze uruchomienie z ekranu początkowego)
1. „Witaj” i jedno zdanie o tym, jak działa aplikacja.
2. **Ocena wyjściowa:** 9 obszarów, każdy ze stepperem 1–10 (układ z „Przeglądu Szybkiego”). Zapisuje się jako przegląd `kind: "baseline"`.
3. Pytanie o przypomnienie: „Dodaj do Kalendarza” albo „Później”.

Jeśli aplikacja jest otwarta w zwykłej karcie Safari, a nie z ikony, pokazuje się plansza „Dodaj do ekranu początkowego”. Dane z karty Safari i z ikony są w osobnych magazynach.

### Koło
- Nagłówek: miesiąc ostatniego przeglądu i średnia (format `6,4`).
- Radar SVG (własny komponent, 9 osi co 40°): ostatni przegląd jako wypełniony wielokąt, poprzedni jako linia przerywana, legenda. Przy bardzo dużym tekście etykiety osi chowają się, a za odczyt odpowiada lista pod spodem.
- Granatowa karta „Fokus na ten miesiąc”.
- Karta poziomu: „Poziom N”, „X XP do następnego”, pomarańczowy pasek, przycisk **„+ Dodaj aktywność”** otwierający ekran Aktywności.
- **Pytanie tygodnia:** pytanie z wbudowanej puli tygodniowej, wybierane jako `numer tygodnia ISO mod długość puli`, z przyciskiem „Inne pytanie”. Pole odpowiedzi zapisuje się samo.
- Lista 9 obszarów: nazwa, słupek, ocena, zmiana (`+1`, `−2`, `=`).
- Puste stany: brak przeglądu (przycisk „Zrób ocenę wyjściową”) oraz jeden przegląd (bez linii przerywanej i bez zmian).

### Aktywności (otwierane z Koła)
- Granatowa karta: poziom, łączne XP, „+N XP w tym miesiącu”, linia rok do roku („2026: poziom 9 → 2027: poziom 11”).
- Lista aktywności: nazwa, „+XP dziś” albo „10 XP za raz”, przyciski **−** i **+**, licznik w bieżącym okresie. Informacja o progu, np. „4/4 w tym tygodniu, kolejne po 50%”.
- **Data wpisu:** przełącznik „Dziś / Wczoraj / Wybierz…” nad listą, domyślnie Dziś.
- Ostatnie wpisy (10) z możliwością usunięcia. Po każdym dodaniu pojawia się powiadomienie „Dodano Trening +10 XP · Cofnij” na 5 s.
- Formularz własnej aktywności (jak w szkicu) plus wybór rytmu. Edycja i archiwizacja własnych aktywności.
- Poziomy obszarów: nazwa, poziom, XP, aktywność w tym miesiącu na tle średniej.
- Krótka ramka z zasadami.

### Przegląd
- **Który miesiąc:** domyślnie poprzedni, dopóki nie ma statusu „gotowy”. Przegląd bieżącego miesiąca można zacząć od 25. dnia. Wcześniejsze przeglądy edytuje się z Historii.
- Kroki z paskiem postępu, „Dalej” i „Wstecz”:
  0. **Twój miesiąc w liczbach:** liczba aktywności według typu, zdobyte XP, liczba odpowiedzi tygodniowych. Jeśli istnieje, także „Rok temu napisałeś: …”.
  1–9. **Jeden obszar na ekran:** pytanie pomocnicze ze szkicu, przyciski 1–10 (siatka 5×2), notatka. Ocena jest wstępnie ustawiona na zeszłomiesięczną z dopiskiem „jak w zeszłym miesiącu”.
  10. **Refleksje:** pytania miesięczne, odpowiedzi tygodniowe z tego miesiąca (tylko do odczytu), budżet tak/nie, zdanie do siebie za rok, przycisk „Pytania i list do siebie”.
  11. **Fokus:** wybór z aktywnych celów albo własny tekst, potem **Zapisz przegląd**.
- Przełącznik **„Tryb szybki”**: 9 stepperów, budżet i fokus na jednym ekranie. Zapisuje ten sam przegląd.
- Przerwany przegląd to szkic z zapamiętanym krokiem. Na Kole pojawia się wtedy baner „Dokończ przegląd listopada”.
- Po zapisie: podsumowanie, przycisk „Zobacz kartę miesiąca” i propozycja kopii zapasowej, jeśli ostatnia była ponad 25 dni temu.

### Pytania (otwierane z Przeglądu)
- Zakładki „Miesięczne” i „Roczne”: edycja, usuwanie, dodawanie własnych, 3 propozycje z puli (jak w szkicu), zmiana kolejności.
- Startowe miesięczne: „Co się udało?”, „Co przeszkodziło?”, „Czego się nauczyłem?”.
- **List do siebie** (zakładka Roczne): pisanie, potem „Zapieczętuj”. Po zapieczętowaniu treść jest ukryta i widać tylko „Otworzy się 10 grudnia 2027”. Przy pieczętowaniu aplikacja proponuje dodanie wydarzenia do Kalendarza na dzień otwarcia.

### Cele
- Rok (domyślnie bieżący, w grudniu do wyboru także następny), maksymalnie **3 aktywne obszary**. Pozostałe są zwinięte pod hasłem „utrzymać”.
- Karta celu w układzie drabinki: Rok, Kwartał (bieżący wyróżniony, pozostałe zwinięte), Ten tydzień z checkboxem.
- Opcjonalny **licznik**: aktywność i liczba docelowa, np. Trening 150. Postęp liczy się z wpisów w danym roku.
- Zaznaczenie kroku tygodnia proponuje dodanie wpisu „Krok ku celowi”.
- Pusty stan: „Wybierz do 3 obszarów, nad którymi pracujesz w tym roku” i podpowiedź trzech najniżej ocenionych obszarów.

### Historia
- Wybór obszaru (chipy) i trend ocen jako słupki z ostatnich 12 przeglądów. Pod spodem XP obszaru w tych samych miesiącach („wysiłek a ocena”).
- **Podsumowanie roku** (wymaga co najmniej 2 przeglądów w roku):
  - największy wzrost to różnica między ostatnim a pierwszym przeglądem roku,
  - najmocniejszy i najsłabszy obszar to średnia z ocen w roku,
  - remisy są pokazywane razem.
- **Rok do roku:** średnia każdego obszaru w obu latach. Pojawia się, gdy oba lata mają przegląd. Wcześniej pusty stan „Porównanie pojawi się w 2027”.
- Lista przeglądów: miesiąc, średnia, notatki. Stuknięcie otwiera przegląd do edycji.
- Przycisk „Karta miesiąca”.

### Karta miesiąca i kolekcja
- Podgląd karty w kolorach ze szkicu (fiolet `#3B22A8`, kafelki średniej, poziomu i XP, kolorowe słupki, refleksje, zdanie).
- **Odznaka rekordu:** gdy średnia jest wyższa niż we wszystkich wcześniejszych przeglądach i są co najmniej 3 wcześniejsze. W przeciwnym razie „Karta nr N”.
- Przyciski:
  - „Przygotuj PDF”, a po wygenerowaniu „Udostępnij” (arkusz z Plikami i Mailem). Dwa kroki są potrzebne, bo iOS wymaga, żeby udostępnienie zaczęło się bezpośrednio od stuknięcia.
  - „Zachowaj w kolekcji”.
- **Kolekcja:** 12 pól. Po 12 zachowanych kartach odblokowuje się **Księga roku**: okładka, podsumowanie i 12 kart w jednym PDF.

### Ustawienia
- Przypomnienie: wybór godziny (18–21), a potem „Dodaj do Kalendarza”.
- Kopia: „Eksportuj (JSON)” przez arkusz udostępniania, „Importuj” przez wybór pliku z podglądem, data ostatniej kopii.
- Informacja o wersji aplikacji i „Sprawdź aktualizację”.
- „Usuń wszystkie dane” z podwójnym potwierdzeniem.

---

## 6. Szczegóły techniczne

**Wygląd**
- Kolory ze szkicu jako zmienne CSS:
  - jasny: tło `#F2F3F7`, tekst `#14213D`, akcent `#3446C8`, XP `#E08A00`, karty `#FFFFFF`;
  - ciemny: tło `#0E1424`, karty `#1A2236`, tekst `#E8EBF5`, akcent `#8C9BFF`.
  Ostateczne wartości ciemne dobiorę przy etapie 1 i sprawdzę kontrast (min. 4,5:1).
- Font Manrope jest dołączony do aplikacji (bez Google Fonts, żeby nie było zapytań do zewnętrznych serwerów). Rozmiary w `rem`, liczone od `-apple-system-body`.
- Cele dotykowe mają minimum 44×44 pt. Przyciski i pola mają `aria-label`, radar ma opis tekstowy.

**iOS / PWA**
- `<meta name="apple-mobile-web-app-capable" content="yes">`, `apple-mobile-web-app-status-bar-style` = `default` albo `black-translucent`, `viewport-fit=cover`, `theme-color` osobno dla jasnego i ciemnego.
- Manifest: `name: "Koło rozwoju"`, `short_name: "Koło"`, `display: "standalone"`, `lang: "pl"`, `start_url: "/#/kolo"`.

**Service worker**
- Przy instalacji pobiera z góry całą aplikację do pamięci podręcznej `kolo-v<N>`.
- Pliki aplikacji ładuje najpierw z tej pamięci, a `index.html` najpierw z sieci, z powrotem do pamięci bez internetu.
- Nowa wersja pokazuje baner „Dostępna nowa wersja · Odśwież”.
- Numer `N` zmieniam przy każdym wdrożeniu.

**PDF**
- jsPDF rysuje wektorowo (prostokąty, tekst), bez zrzutów ekranu, więc plik jest ostry i lekki.
- Font Manrope TTF jest osadzony w PDF, bo bez tego jsPDF nie wyświetli „ą ę ł ś ż ź ć ń ó”.
- Format karty A5 pionowo. Księga roku to A5 z wieloma stronami.

**Kalendarz**
- Statyczne pliki `ics/niedziela-HH.ics` z `RRULE:FREQ=WEEKLY;BYDAY=SU`, strefą `Europe/Warsaw` i alarmem `VALARM`.
- Otwarcie pliku z linku pokazuje na iOS okno „Dodaj do Kalendarza”.
- Przypomnienie o liście do siebie to jednorazowy `.ics` wygenerowany w telefonie i przekazany przez arkusz udostępniania.

**Vercel (`vercel.json`)**
- Katalog wyjściowy `public`, preset „Other”, bez polecenia budowania.
- Nagłówki: `sw.js` i `index.html` z `Cache-Control: no-cache`, reszta z `max-age=3600`.
- `Content-Security-Policy: default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'` oraz `X-Content-Type-Options: nosniff`.
- Web Analytics i Speed Insights **wyłączone**.

---

## 7. Testy

**Testy jednostkowe** (`node --test`, bez instalowania czegokolwiek) dla `domain/`:

- `levels`: XP 0 → poziom 1; 199 → 1; 200 → 2; 599 → 2; 600 → 3; 9000 → 10. Obszar: 99 → 1; 100 → 2; 300 → 3. Postęp do następnego poziomu.
- `xp`:
  - 4 treningi w tygodniu = 40, piąty = +5, siódmy = +2;
  - tydzień na przełomie miesięcy liczy się raz;
  - medytacja 2× tego samego dnia = 5 + 2,5;
  - książka: 40 XP do Umysłu i 20 do Rozwoju;
  - własna aktywność za 5 XP na 3 obszary sumuje się dokładnie do 5;
  - budżet drugi raz w miesiącu = 0;
  - cofnięcie wpisu ze środka okresu przelicza późniejsze;
  - zmiana typu aktywności nie zmienia starych wpisów (kopia `snap`).
- `dates`: tygodnie ISO na przełomie roku (np. 2026-12-28 → tydzień 53 roku 2026), przeglądanie wpisów przez północ, miesiąc przeglądu 1. dnia i 25. dnia.
- `summary`: największy wzrost z remisami, puste lata, rok do roku tylko z jednym rokiem, odznaka rekordu przy mniej niż 3 przeglądach.
- `store`: migracja z wersji 0 do 1 i odrzucenie uszkodzonego importu.

**Testy w przeglądarce** (Playwright i Chromium w tej sesji, ekran iPhone'a 390×844):
- przejście przez onboarding, dodanie aktywności i cofnięcie, cały przegląd z przerwaniem i wznowieniem, eksport i import;
- zrzuty ekranu w trybie jasnym, ciemnym i z powiększonym tekstem (200%), które Ci pokażę.

**Na Twoim iPhonie, po każdym etapie:** krótka lista kontrolna (rozdział 9). Chromium nie jest Safari, więc ostateczny test robisz Ty.

---

## 8. Etapy

Każdy etap kończy się: testy przechodzą → commit i push do repozytorium → Vercel wdraża → wysyłam Ci listę rzeczy do sprawdzenia na telefonie.

| Etap | Zakres | Gotowe, gdy |
|---|---|---|
| **0. Szkielet i wdrożenie** | Repozytorium, `public/` ze szkieletem, manifest, ikony, service worker, Vercel, dolne menu z pustymi ekranami | Aplikacja otwiera się z ikony na iPhonie i działa w trybie samolotowym. |
| **1. Dane i Koło** | `store.js`, migracje, onboarding z oceną wyjściową, Koło (radar, lista, fokus, pytanie tygodnia), Ustawienia z eksportem i importem, tryb ciemny, Dynamic Type | Ocena wyjściowa jest widoczna na radarze i przetrwa zamknięcie aplikacji. Eksport i import działają. |
| **2. Przegląd** | Kroki 0–11, tryb szybki, szkic i wznawianie, Pytania, list do siebie, baner „Dokończ przegląd” | Przegląd listopada, przerwany w połowie i dokończony, zmienia radar (z linią przerywaną). |
| **3. XP** | `xp.js`, `levels.js` z testami, ekran Aktywności, data wpisu, cofanie, własne aktywności, budżet w przeglądzie, poziomy obszarów, ekran „Twój miesiąc w liczbach” | Wszystkie testy XP przechodzą. Liczby w aplikacji zgadzają się z tabelą z rozdziału 4. |
| **4. Cele i Historia** | Cele (3 aktywne, drabinka, licznik, krok tygodnia), Historia (trend, wysiłek a ocena, lista, podsumowanie roku, rok do roku, puste stany) | Licznik celu rośnie po dodaniu treningu. Podsumowanie pokazuje poprawne obszary. |
| **5. PDF i przypomnienia** | Karta miesiąca, odznaka rekordu, udostępnianie, kolekcja, Księga roku, pliki `.ics`, przypomnienie o liście | PDF z polskimi znakami zapisuje się w Plikach i otwiera w Mailu. Wydarzenie niedzielne jest w Kalendarzu. |

Po etapie 5: README z instrukcją instalacji i kopii zapasowej oraz tag `v1.0`.

---

## 9. Instalacja i używanie na iPhonie

1. Otwórz adres z Vercel (np. `kolo-rozwoju-….vercel.app`) w **Safari**.
2. Udostępnij → **Do ekranu początkowego** → Dodaj.
3. Od tej pory otwieraj **tylko z ikony**. Karta Safari ma osobne dane.
4. Zrób ocenę wyjściową i dodaj przypomnienie do Kalendarza.
5. Po każdym przeglądzie: **Eksportuj** → Zachowaj w Plikach → folder w iCloud Drive (np. `Koło rozwoju/`).

**Ważne:**
- Usunięcie ikony z ekranu początkowego **kasuje dane**. Przed usunięciem zrób eksport.
- Przy zmianie telefonu: eksport na starym, import na nowym.
- Aktualizacje przychodzą same. Po banerze „Dostępna nowa wersja” wystarczy stuknąć „Odśwież”.

**Lista kontrolna na telefonie po każdym etapie:**
- otwiera się z ikony, bez paska Safari, dolne menu nie wchodzi pod pasek gestów;
- działa w trybie samolotowym;
- tryb ciemny (Ustawienia → Ekran) wygląda poprawnie;
- większy tekst (Ustawienia → Dostępność → Ekran i wielkość tekstu) nie ucina treści;
- funkcje danego etapu z kolumny „Gotowe, gdy”.

---

## 10. Ryzyka i co z nimi robimy

| Ryzyko | Prawdopodobieństwo | Co robimy |
|---|---|---|
| iOS usunie dane aplikacji | Niskie przy regularnym używaniu z ikony | `storage.persist()`, przypomnienie o kopii co ~25 dni, eksport do iCloud Drive. |
| Udostępnianie PDF nie zadziała po dłuższym generowaniu | Średnie | Dwa kroki: „Przygotuj PDF”, potem „Udostępnij”. Zapas: otwarcie PDF w nowej karcie. |
| Plik `.ics` nie otworzy się w trybie aplikacji | Średnie | Zapas: link otwierany w Safari albo plik przez arkusz udostępniania. Sprawdzamy na Twoim telefonie w etapie 5. |
| Brak polskich znaków w PDF | Pewne bez osadzenia fontu | Osadzony Manrope TTF i test w etapie 5. |
| Błędy IndexedDB w Safari | Niskie | Jeden zapis całego dokumentu naraz, obsługa błędów z komunikatem „Nie udało się zapisać, zrób eksport”. |
| Utrata kodu przy końcu sesji | Pewne bez repozytorium | Commit i push po każdym etapie. |

---

## 11. Co potrzebuję od Ciebie przed etapem 0

1. **Akceptacja tabeli XP** z rozdziału 4 albo Twoje poprawki.
2. **Repozytorium:** utwórz na GitHubie puste prywatne repozytorium `kolo-rozwoju` i napisz jego nazwę (`login/kolo-rozwoju`). Podłączę je do tej sesji i wypchnę kod.
3. **Vercel:** zgoda na projekt `kolo-rozwoju` na Twoim koncie Vercel, połączony z tym repozytorium, z publicznym adresem `.vercel.app`. Publiczny jest tylko kod, a dane zostają w telefonie.
