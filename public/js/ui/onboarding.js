// Pierwsze uruchomienie: powitanie, ocena wyjściowa, przypomnienie.
import { html, getState, update, useState, go } from './lib.js';
import { AREAS } from '../domain/defaults.js';
import { todayKey, monthKey, nowStamp } from '../domain/dates.js';
import { emptyRatings } from '../domain/review.js';
import { ReminderCard } from './ustawienia.js';

export function Stepper({ label, value, onChange }) {
  const set = (d) => onChange(Math.max(1, Math.min(10, (value || 5) + d)));
  return html`<div class="stepper">
    <span class="b">${label}</span>
    <button class="icon-btn" aria-label=${'Mniej: ' + label} onClick=${() => set(-1)}>−</button>
    <b class="center" aria-live="polite" aria-label=${label + ': ' + (value ?? 'brak')}>${value ?? '–'}</b>
    <button class="icon-btn" aria-label=${'Więcej: ' + label} onClick=${() => set(1)}>+</button>
  </div>`;
}

export function Onboarding() {
  const s = getState();
  const [step, setStep] = useState(s.reviews.some((r) => r.kind === 'baseline') ? 2 : 0);
  const [vals, setVals] = useState(() => Object.fromEntries(AREAS.map((a) => [a.id, 5])));

  const saveBaseline = () => {
    const today = todayKey();
    update((st) => {
      const ratings = emptyRatings();
      for (const a of AREAS) ratings[a.id].score = vals[a.id];
      st.reviews = st.reviews.filter((r) => r.kind !== 'baseline');
      st.reviews.push({ month: monthKey(today), kind: 'baseline', status: 'done', step: 0, quick: true, ratings, touched: [],
        budgetOk: null, answers: [], focus: '', lineToFuture: '', cardKept: false, savedAt: nowStamp() });
    });
    setStep(2);
  };
  const finish = () => { update((st) => { st.settings.onboarded = true; }); go('/kolo'); };

  if (step === 0) return html`
    <div class="eyebrow">Witaj</div>
    <h1>Koło rozwoju</h1>
    <div class="card">
      <p>Raz w miesiącu oceniasz 9 obszarów życia od 1 do 10. Na co dzień zapisujesz aktywności i zbierasz XP.</p>
      <p class="muted small">XP pokazuje, co zrobiłeś. Ocena pokazuje, jak się z tym czujesz. Jedno nie zmienia drugiego.</p>
      <p class="muted small">Wszystko zostaje w tym telefonie. Bez konta i bez wysyłania danych.</p>
    </div>
    <button class="btn primary big" onClick=${() => setStep(1)}>Zacznij: ocena wyjściowa</button>
    <a class="btn outline" href="#/ustawienia">Mam kopię zapasową: importuj</a>`;

  if (step === 1) return html`
    <div class="eyebrow">Krok 1 z 2</div>
    <h1>Ocena wyjściowa</h1>
    <p class="muted small">Jak dziś oceniasz każdy obszar? 1 = bardzo źle, 10 = świetnie. Nie musi być idealnie.</p>
    <div class="card tight">
      ${AREAS.map((a) => html`<${Stepper} label=${a.name} value=${vals[a.id]} onChange=${(v) => setVals({ ...vals, [a.id]: v })}/>`)}
    </div>
    <button class="btn primary big" onClick=${saveBaseline}>Zapisz ocenę</button>`;

  return html`
    <div class="eyebrow">Krok 2 z 2</div>
    <h1>Przypomnienie</h1>
    <p class="muted small">Co niedzielę wieczorem: pytanie tygodnia i chwila na aktywności. Przypomnienie trafi do Kalendarza iPhone'a.</p>
    <${ReminderCard}/>
    <div class="card warn">
      <b>Kopia zapasowa</b>
      <p class="small">Dane są tylko w tej aplikacji. Usunięcie ikony z ekranu początkowego je kasuje. Po każdym przeglądzie zapisz kopię w Plikach.</p>
    </div>
    <button class="btn primary big" onClick=${finish}>Gotowe</button>`;
}

export function InstallHint({ onContinue }) {
  return html`
    <h1>Dodaj do ekranu początkowego</h1>
    <div class="card">
      <p>Ta aplikacja działa najlepiej z ikony na ekranie początkowym.</p>
      <ol class="small" style="margin:0;padding-left:1.2rem;display:flex;flex-direction:column;gap:.4rem">
        <li>Stuknij <b>Udostępnij</b> na dolnym pasku Safari.</li>
        <li>Wybierz <b>Do ekranu początkowego</b> i stuknij <b>Dodaj</b>.</li>
        <li>Otwórz <b>Koło</b> z ikony. Od teraz używaj tylko ikony.</li>
      </ol>
    </div>
    <div class="card warn"><p class="small">Dane w karcie Safari i w aplikacji z ikony są oddzielne. Nie wpisuj danych tutaj, jeśli chcesz ich używać w aplikacji.</p></div>
    <button class="btn outline" onClick=${onContinue}>Kontynuuj w przeglądarce</button>`;
}
