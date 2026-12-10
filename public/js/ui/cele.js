// Cele: maks. 3 aktywne obszary w roku. Drabinka: rok → kwartał → tydzień. Opcjonalny licznik z wpisów.
import { html, getState, update, useState, val, toast } from './lib.js';
import { AREAS, areaName } from '../domain/defaults.js';
import { todayKey, yearOf, quarterOf, weekKey, formatDay } from '../domain/dates.js';
import { goalsForYear, activeGoals, canActivate, counterProgress, newGoal, MAX_ACTIVE_GOALS } from '../domain/goals.js';
import { lastTwo } from '../domain/review.js';
import { uid } from '../domain/schema.js';
import { addEntry, removeEntry } from './aktywnosci.js';

const Q = ['Q1', 'Q2', 'Q3', 'Q4'];

function setG(id, fn) { update((st) => { const g = st.goals.find((x) => x.id === id); if (g) fn(g); }); }

function GoalCard({ g, year }) {
  const s = getState();
  const today = todayKey();
  const thisYear = yearOf(today) === year;
  const q = thisYear ? quarterOf(today) : 0;
  const wk = weekKey(today);
  const done = !!g.weekly.done[wk];
  const { last } = lastTwo(s);
  const score = last?.ratings[g.area]?.score;
  const prog = counterProgress(s, g);
  const types = s.activityTypes.filter((t) => !t.archived && !t.hidden);

  const toggleWeek = () => {
    const now = !done;
    setG(g.id, (x) => { x.weekly.done[wk] = now; if (!now) delete x.weekly.done[wk]; });
    if (now) toast('Krok tygodnia zrobiony', { label: 'Dodaj „Krok ku celowi”', run: () => { const e = addEntry('krok', today); toast('Dodano: Krok ku celowi', { label: 'Cofnij', run: () => removeEntry(e.id) }); } }, 7000);
  };

  return html`
    <div class="card" style="border-left:4px solid var(--accent)">
      <div class="row between"><b style="font-size:1.05rem">${areaName(g.area)}</b><span class="muted small">${score ? 'ocena ' + score + '/10' : ''}</span></div>
      <label class="field">Rok ${year}
        <input class="input" type="text" placeholder="Cel roczny, np. 150 treningów" value=${g.yearly}
          onInput=${(e) => { const v = val(e); setG(g.id, (x) => { x.yearly = v; }); }}/></label>

      ${prog ? html`<div class="stack">
          <div class="row between small"><span>${s.activityTypes.find((t) => t.id === g.counter.typeId)?.name}</span><b>${prog.count} z ${prog.target}</b></div>
          <div class="bar"><i style=${'width:' + Math.round(prog.pct * 100) + '%'}></i></div></div>` : null}
      <details>
        <summary class="small muted" style="min-height:2.75rem;display:flex;align-items:center">${g.counter ? 'Zmień licznik' : '+ Licznik z aktywności (opcjonalnie)'}</summary>
        <div class="row" style="margin-top:.4rem">
          <select class="input grow" aria-label="Aktywność licznika" value=${g.counter?.typeId || ''}
            onChange=${(e) => { const v = val(e); setG(g.id, (x) => { x.counter = v ? { typeId: v, target: x.counter?.target || 12 } : null; }); }}>
            <option value="">Bez licznika</option>
            ${types.map((t) => html`<option value=${t.id}>${t.name}</option>`)}
          </select>
          ${g.counter && html`<input class="input" style="width:5.5rem" type="number" inputmode="numeric" min="1" aria-label="Cel liczbowy" value=${g.counter.target}
            onInput=${(e) => { const v = Math.max(1, parseInt(val(e), 10) || 1); setG(g.id, (x) => { x.counter.target = v; }); }}/>`}
        </div>
      </details>

      <label class="field" style="margin-left:.75rem">Kwartał ${Q[q]}
        <input class="input" type="text" placeholder="Krok na kwartał" value=${g.quarters[q]}
          onInput=${(e) => { const v = val(e); setG(g.id, (x) => { x.quarters[q] = v; }); }}/></label>
      <details style="margin-left:.75rem">
        <summary class="small muted" style="min-height:2.75rem;display:flex;align-items:center">Pozostałe kwartały</summary>
        ${[0, 1, 2, 3].filter((i) => i !== q).map((i) => html`<label class="field">${Q[i]}
          <input class="input" type="text" value=${g.quarters[i]} onInput=${(e) => { const v = val(e); setG(g.id, (x) => { x.quarters[i] = v; }); }}/></label>`)}
      </details>

      ${thisYear && html`<div class="stack" style="margin-left:1.5rem">
        <label class="field">Ten tydzień (od ${formatDay(wk)})
          <input class="input" type="text" placeholder="Jeden konkretny krok" value=${g.weekly.text}
            onInput=${(e) => { const v = val(e); setG(g.id, (x) => { x.weekly.text = v; }); }}/></label>
        <button class=${'btn' + (done ? '' : ' primary')} aria-pressed=${done} onClick=${toggleWeek}>${done ? 'Zrobione w tym tygodniu ✓' : 'Oznacz jako zrobione'}</button>
      </div>`}
      <button class="btn ghost small" style="align-self:flex-start;min-height:2.75rem;padding:0" onClick=${() => setG(g.id, (x) => { x.active = false; })}>Przenieś do „utrzymać”</button>
    </div>`;
}

export function Cele() {
  const s = getState();
  const today = todayKey();
  const y0 = yearOf(today);
  const years = today.slice(5, 7) === '12' ? [y0, y0 + 1] : [y0];
  const [year, setYear] = useState(y0);
  const active = activeGoals(s, year);
  const paused = goalsForYear(s, year).filter((g) => !g.active);
  const used = new Set(active.map((g) => g.area));
  const { last } = lastTwo(s);
  const lowest = last ? AREAS.filter((a) => !used.has(a.id)).slice().sort((a, b) => (last.ratings[a.id]?.score ?? 99) - (last.ratings[b.id]?.score ?? 99)).slice(0, 3).map((a) => a.id) : [];

  const add = (area) => {
    if (!canActivate(s, year)) { toast('Maksymalnie ' + MAX_ACTIVE_GOALS + ' aktywne cele.'); return; }
    const existing = goalsForYear(s, year).find((g) => g.area === area);
    if (existing) setG(existing.id, (x) => { x.active = true; });
    else update((st) => { st.goals.push(newGoal(uid('g'), year, area)); });
  };

  return html`
    <div><div class="eyebrow">Plan</div><h1>Cele ${year}</h1></div>
    ${years.length > 1 && html`<div class="seg">${years.map((y) => html`<button class=${'chip' + (y === year ? ' on' : '')} aria-pressed=${y === year} onClick=${() => setYear(y)}>${y}</button>`)}</div>`}
    <p class="muted small">Maksymalnie ${MAX_ACTIVE_GOALS} obszary naraz. Reszta: utrzymać obecny poziom.</p>

    ${active.map((g) => html`<${GoalCard} key=${g.id} g=${g} year=${year}/>`)}

    ${active.length < MAX_ACTIVE_GOALS && html`
      <div class="card">
        <b>${active.length ? 'Dodaj obszar' : 'Wybierz do 3 obszarów, nad którymi pracujesz w ' + year}</b>
        ${lowest.length > 0 && html`<p class="muted small">Najniżej ocenione: ${lowest.map(areaName).join(', ')}.</p>`}
        <div class="row wrap">${AREAS.filter((a) => !used.has(a.id)).map((a) => html`<button class=${'chip soft' + (lowest.includes(a.id) ? ' on' : '')} onClick=${() => add(a.id)}>+ ${a.name}</button>`)}</div>
      </div>`}

    <div class="card muted small">
      <b style="color:var(--text)">Utrzymać</b>
      <p>${AREAS.filter((a) => !used.has(a.id)).map((a) => a.name).join(', ') || '—'}</p>
      ${paused.length > 0 && html`<p>Wstrzymane cele: ${paused.map((g) => areaName(g.area) + (g.yearly ? ' (' + g.yearly + ')' : '')).join(', ')}. Dodaj obszar ponownie, aby je przywrócić.</p>`}
    </div>`;
}
