// Przegląd miesiąca: krok po kroku (lub tryb szybki), szkic przy przerwaniu.
import { html, getState, update, useState, useEffect, xpData, go, val, toast } from './lib.js';
import { AREAS, AREA_IDS, BUDGET_TYPE_ID, areaName } from '../domain/defaults.js';
import { todayKey, monthLabel, monthNameGen, lastDayOfMonth, formatDay, monthKey, quarterOf, yearOf, nextMonth, monthName, nowStamp } from '../domain/dates.js';
import { reviewTarget, findReview, newDraft, lastTwo, lineFromYearAgo, weeklyAnswersInMonth, average, formatAvg, isComplete, doneReviews } from '../domain/review.js';
import { formatXp, snapOf } from '../domain/xp.js';
import { activeGoals } from '../domain/goals.js';
import { uid } from '../domain/schema.js';
import { Stepper } from './onboarding.js';
import { exportBackup, backupDue } from './ustawienia.js';

const STEPS = 12; // 0 liczby, 1–9 obszary, 10 refleksje, 11 fokus

function setBudget(st, month, ok) {
  st.entries = st.entries.filter((e) => !(e.typeId === BUDGET_TYPE_ID && monthKey(e.date) === month));
  if (ok) {
    const t = st.activityTypes.find((x) => x.id === BUDGET_TYPE_ID);
    st.entries.push({ id: uid('e'), date: lastDayOfMonth(month), createdAt: nowStamp(), typeId: BUDGET_TYPE_ID, snap: snapOf(t) });
  }
}

function edit(month, fn) {
  update((st) => { const r = st.reviews.find((x) => x.month === month && x.kind === 'monthly'); if (r) fn(r, st); });
}

function MonthNumbers({ r }) {
  const s = getState();
  const m = xpData().totals.byMonth[r.month];
  const counts = m ? Object.entries(m.counts).filter(([id]) => id !== BUDGET_TYPE_ID) : [];
  const line = lineFromYearAgo(s, r.month);
  const weekly = weeklyAnswersInMonth(s, r.month);
  return html`
    ${line && html`<div class="card dark"><div class="eyebrow">Rok temu napisałeś do siebie</div><div class="b" style="font-size:1.05rem">„${line}”</div></div>`}
    <div class="card">
      <b>Twój ${monthName(r.month)} w liczbach</b>
      ${counts.length ? html`
        ${counts.map(([id, n]) => { const t = s.activityTypes.find((x) => x.id === id); return html`<div class="row between small"><span>${t ? t.name : id}</span><b>${n}×</b></div>`; })}
        <hr/><div class="row between"><span>XP w miesiącu</span><b>+${formatXp(m.total)}</b></div>` : html`<p class="muted small">Brak zapisanych aktywności w tym miesiącu.</p>`}
      <div class="row between small"><span>Odpowiedzi na pytania tygodnia</span><b>${weekly.length}</b></div>
    </div>
    <p class="muted small">To tylko fakty. Ocena zależy od Ciebie: jak się czujesz w każdym obszarze.</p>`;
}

function AreaStep({ r, i }) {
  const a = AREAS[i];
  const cur = r.ratings[a.id];
  const { last } = lastTwo(getState());
  const same = !r.touched.includes(a.id) && cur.score != null && last;
  return html`
    <div class="card">
      <b style="font-size:1rem">${a.q}</b>
      <div class="grid5" role="radiogroup" aria-label=${'Ocena: ' + a.name}>
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => html`<button role="radio" aria-checked=${cur.score === n} class=${'num' + (cur.score === n ? ' on' : '')}
          onClick=${() => edit(r.month, (rv) => { rv.ratings[a.id].score = n; if (!rv.touched.includes(a.id)) rv.touched.push(a.id); })}>${n}</button>`)}
      </div>
      ${same && html`<p class="muted small">Ustawione jak w zeszłym miesiącu (${cur.score}). Zmień, jeśli coś się zmieniło.</p>`}
      <textarea class="input" rows="4" aria-label=${'Notatka: ' + a.name} placeholder="Co zadziałało, co nie?" value=${cur.note}
        onInput=${(e) => { const v = val(e); edit(r.month, (rv) => { rv.ratings[a.id].note = v; }); }}></textarea>
    </div>`;
}

function BudgetToggle({ r }) {
  return html`<div class="card">
    <b>Czy ${monthName(r.month)} był zgodny z budżetem?</b>
    <div class="seg" role="radiogroup" aria-label="Budżet">
      <button role="radio" aria-checked=${r.budgetOk === true} class=${'chip soft' + (r.budgetOk === true ? ' on' : '')} onClick=${() => edit(r.month, (rv, st) => { rv.budgetOk = true; setBudget(st, rv.month, true); })}>Tak · +50 XP</button>
      <button role="radio" aria-checked=${r.budgetOk === false} class=${'chip soft' + (r.budgetOk === false ? ' on' : '')} onClick=${() => edit(r.month, (rv, st) => { rv.budgetOk = false; setBudget(st, rv.month, false); })}>Nie</button>
    </div></div>`;
}

function Reflections({ r }) {
  const s = getState();
  const weekly = weeklyAnswersInMonth(s, r.month);
  // dopisz nowe aktywne pytania miesięczne do szkicu
  useEffect(() => {
    const qs = s.questions.filter((q) => q.kind === 'monthly' && q.active).sort((a, b) => a.order - b.order).map((q) => q.text);
    const missing = qs.filter((q) => !r.answers.some((x) => x.q === q));
    if (missing.length && r.status === 'draft') edit(r.month, (rv) => { missing.forEach((q) => rv.answers.push({ q, a: '' })); });
  }, [r.month]);
  return html`
    <div class="card">
      <b>Refleksje</b>
      ${r.answers.map((x, i) => html`<label class="field">${x.q}
        <textarea class="input" rows="2" value=${x.a} onInput=${(e) => { const v = val(e); edit(r.month, (rv) => { rv.answers[i].a = v; }); }}></textarea></label>`)}
      <a class="btn outline" href="#/pytania">Pytania i list do siebie</a>
    </div>
    ${weekly.length > 0 && html`<details class="card"><summary>Twoje odpowiedzi tygodniowe (${weekly.length})</summary>
      ${weekly.map((w) => html`<div class="small"><div class="muted">${w.q}</div><div>${w.a}</div></div>`)}</details>`}
    <${BudgetToggle} r=${r}/>
    <label class="field strong">Jedno zdanie do siebie za rok
      <input class="input" type="text" placeholder="Trafi na Twoją kartę i wróci za 12 miesięcy" value=${r.lineToFuture}
        onInput=${(e) => { const v = val(e); edit(r.month, (rv) => { rv.lineToFuture = v; }); }}/></label>`;
}

function FocusStep({ r }) {
  const s = getState();
  const nm = nextMonth(r.month);
  const goals = activeGoals(s, yearOf(nm + '-01'));
  const q = quarterOf(nm + '-01');
  const opts = goals.map((g) => areaName(g.area) + ': ' + (g.quarters[q] || g.yearly || 'cel roczny')).filter((x) => !x.endsWith(': '));
  return html`
    <div class="card">
      <b>Jeden fokus na ${monthName(nm)}</b>
      ${opts.length > 0 && html`<div class="stack">${opts.map((o) => html`<button class=${'chip soft' + (r.focus === o ? ' on' : '')} style="text-align:left;border-radius:.75rem;padding:.6rem .85rem" onClick=${() => edit(r.month, (rv) => { rv.focus = o; })}>${o}</button>`)}</div>`}
      <input class="input" type="text" aria-label="Fokus" placeholder="np. Ciało: 3 treningi w tygodniu" value=${r.focus}
        onInput=${(e) => { const v = val(e); edit(r.month, (rv) => { rv.focus = v; }); }}/>
    </div>`;
}

function QuickMode({ r }) {
  return html`
    <div class="card tight">
      ${AREAS.map((a) => html`<${Stepper} label=${a.name} value=${r.ratings[a.id].score}
        onChange=${(v) => edit(r.month, (rv) => { rv.ratings[a.id].score = v; if (!rv.touched.includes(a.id)) rv.touched.push(a.id); })}/>`)}
    </div>
    <${BudgetToggle} r=${r}/>
    <${FocusStep} r=${r}/>`;
}

function Saved({ month, onDone }) {
  const s = getState();
  const r = findReview(s, month);
  return html`
    <div class="eyebrow">${monthLabel(month)}</div>
    <h1>Zapisano przegląd</h1>
    <div class="card dark"><div class="eyebrow">Średnia</div><div class="b" style="font-size:2rem">${formatAvg(average(r))}</div>
      ${r.focus && html`<div class="small">Fokus: ${r.focus}</div>`}</div>
    <a class="btn primary big" href=${'#/karta/' + month}>Zobacz kartę miesiąca</a>
    ${backupDue(s) && html`<div class="card warn"><b>Czas na kopię zapasową</b><p class="small">Zapisz plik w Plikach (iCloud Drive). To jedyna kopia Twoich danych poza telefonem.</p>
      <button class="btn primary" onClick=${exportBackup}>Zapisz kopię</button></div>`}
    <button class="btn" onClick=${onDone}>Wróć do Koła</button>`;
}

export function Przeglad({ param }) {
  const s = getState();
  const today = todayKey();
  const [saved, setSaved] = useState(null);
  if (saved) return html`<${Saved} month=${saved} onDone=${() => { setSaved(null); go('/kolo'); }}/>`;

  if (!doneReviews(s).length) return html`<h1>Przegląd</h1>
    <div class="card"><p>Najpierw zrób ocenę wyjściową. Pierwszy przegląd będzie możliwy pod koniec miesiąca.</p>
    <button class="btn primary" onClick=${() => go('/start')}>Ocena wyjściowa</button></div>`;

  const target = param ? { month: param } : reviewTarget(s, today);
  if (!target.month) {
    const { last } = lastTwo(s);
    return html`
      <div class="eyebrow">Przegląd</div><h1>Wszystko zrobione</h1>
      <div class="card"><p>Następny przegląd będzie dostępny od ${formatDay(target.nextFrom)}.</p>
        ${last && html`<p class="muted small">Ostatni: ${monthLabel(last.month)}, średnia ${formatAvg(average(last))}.</p>`}</div>
      <a class="btn outline" href="#/pytania">Pytania i list do siebie</a>
      <a class="btn" href="#/historia">Edytuj wcześniejsze przeglądy w Historii</a>`;
  }

  const month = target.month;
  const r = findReview(s, month);
  if (!r) return html`
    <div class="eyebrow">Przegląd</div><h1>${monthLabel(month)}</h1>
    <div class="card"><p>Oceń 9 obszarów, odpowiedz na pytania i wybierz jeden fokus. Około 10 minut, możesz przerwać w każdej chwili.</p></div>
    <button class="btn primary big" onClick=${() => update((st) => { st.reviews.push(newDraft(st, month)); })}>Zacznij przegląd</button>
    <button class="btn outline" onClick=${() => update((st) => { const d = newDraft(st, month); d.quick = true; st.reviews.push(d); })}>Tryb szybki (2 minuty)</button>`;

  const step = r.step;
  const setStep = (n) => { edit(month, (rv) => { rv.step = Math.max(0, Math.min(STEPS - 1, n)); }); document.querySelector('.main')?.scrollTo(0, 0); };
  const save = () => {
    if (!isComplete(r)) { const miss = AREA_IDS.findIndex((a) => r.ratings[a].score == null); toast('Brakuje oceny: ' + AREAS[miss].name); if (!r.quick) setStep(miss + 1); return; }
    edit(month, (rv) => { rv.status = 'done'; rv.savedAt = nowStamp(); rv.focus = rv.focus.trim(); });
    setSaved(month);
  };
  const title = r.quick ? 'Szybki przegląd' : step === 0 ? 'Twój miesiąc' : step <= 9 ? AREAS[step - 1].name : step === 10 ? 'Refleksje' : 'Fokus';
  const info = r.quick ? 'Wszystko na jednym ekranie' : step >= 1 && step <= 9 ? 'Obszar ' + step + ' z 9' : step === 0 ? 'Krok 1 z 12' : 'Krok ' + (step + 1) + ' z 12';

  return html`
    <div class="row between">
      <div><div class="eyebrow">Przegląd · ${monthLabel(month)}${r.status === 'done' ? ' · edycja' : ''}</div><h1>${title}</h1></div>
    </div>
    <div class="row between"><span class="muted small">${info}</span>
      <button class="btn ghost small" style="min-height:2.75rem;padding:0" onClick=${() => edit(month, (rv) => { rv.quick = !rv.quick; })}>${r.quick ? 'Krok po kroku' : 'Tryb szybki'}</button></div>
    ${!r.quick && html`<div class="progress" role="progressbar" aria-label="Postęp przeglądu" aria-valuemin="1" aria-valuemax=${STEPS} aria-valuenow=${step + 1}><i style=${'width:' + ((step + 1) / STEPS) * 100 + '%'}></i></div>`}

    ${r.quick ? html`<${QuickMode} r=${r}/>` :
      step === 0 ? html`<${MonthNumbers} r=${r}/>` :
      step <= 9 ? html`<${AreaStep} r=${r} i=${step - 1}/>` :
      step === 10 ? html`<${Reflections} r=${r}/>` : html`<${FocusStep} r=${r}/>`}

    ${r.quick || step === STEPS - 1
      ? html`<div class="steps-nav">${!r.quick ? html`<button class="btn" onClick=${() => setStep(step - 1)}>Wstecz</button>` : html`<span></span>`}
          <button class="btn primary big" onClick=${save}>${r.status === 'done' ? 'Zapisz zmiany' : 'Zapisz przegląd'}</button></div>`
      : html`<div class="steps-nav">${step > 0 ? html`<button class="btn" onClick=${() => setStep(step - 1)}>Wstecz</button>` : html`<span></span>`}
          <button class="btn primary big" onClick=${() => setStep(step + 1)}>Dalej</button></div>`}
    ${r.status === 'draft' && html`<p class="muted small center">Szkic zapisuje się sam. Możesz wrócić później.</p>`}`;
}
