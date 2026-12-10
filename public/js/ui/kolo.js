// Ekran główny: koło, poziom, fokus, pytanie tygodnia, lista ocen.
import { html, getState, update, xpData, go, val, Icon } from './lib.js';
import { Radar } from './components/radar.js';
import { AREAS, AREA_IDS, WEEKLY_QUESTIONS } from '../domain/defaults.js';
import { lastTwo, average, formatAvg, reviewTarget, weeklyQuestion, doneReviews } from '../domain/review.js';
import { todayKey, weekKey, monthLabel, monthNameGen, formatDay } from '../domain/dates.js';
import { progress, K_TOTAL } from '../domain/levels.js';
import { centiToXp } from '../domain/xp.js';

export function ReviewBanner() {
  const s = getState();
  const t = reviewTarget(s, todayKey());
  if (!t.month || !doneReviews(s).length) return null;
  const text = t.draft ? 'Dokończ przegląd ' + monthNameGen(t.month) : 'Czas na przegląd: ' + monthLabel(t.month).toLowerCase();
  return html`<a class="banner" href="#/przeglad"><span>${text}</span><span aria-hidden="true">→</span></a>`;
}

export function LevelCard({ withButton = true }) {
  const xp = centiToXp(xpData().totals.total);
  const p = progress(xp, K_TOTAL);
  return html`
    <div class="card">
      <div class="row between"><span class="b">Poziom ${p.level}</span><span class="muted small">${p.toNext} XP do następnego</span></div>
      <div class="bar xp thick" role="progressbar" aria-label="Postęp poziomu" aria-valuemin="0" aria-valuemax="100" aria-valuenow=${Math.round(p.pct * 100)}><i style=${'width:' + Math.round(p.pct * 100) + '%'}></i></div>
      ${withButton && html`<a class="btn primary big" href="#/aktywnosci">+ Dodaj aktywność</a>`}
    </div>`;
}

function WeeklyQuestion() {
  const s = getState();
  const today = todayKey();
  const wk = weekKey(today);
  const rec = s.weeklyAnswers.find((w) => w.week === wk);
  const q = rec ? rec.q : weeklyQuestion(wk, s.settings.weeklySeed || 0);
  const save = (patch) => update((st) => {
    let r = st.weeklyAnswers.find((w) => w.week === wk);
    if (!r) { r = { week: wk, q, a: '', answeredOn: today }; st.weeklyAnswers.push(r); }
    Object.assign(r, patch);
  });
  const other = () => save({ q: WEEKLY_QUESTIONS[(WEEKLY_QUESTIONS.indexOf(q) + 1) % WEEKLY_QUESTIONS.length] });
  return html`
    <div class="card">
      <div class="row between"><span class="eyebrow">Pytanie tygodnia</span>
        <button class="btn ghost small" style="min-height:2.75rem;padding:0 .25rem" onClick=${other}>Inne pytanie</button></div>
      <label class="field strong">${q}
        <textarea class="input" rows="2" placeholder="Twoja odpowiedź" value=${rec ? rec.a : ''}
          onInput=${(e) => save({ a: val(e), answeredOn: today })}></textarea></label>
    </div>`;
}

export function ScoreList({ now, prev }) {
  return html`
    <div class="card score-list" role="list" aria-label="Oceny obszarów">
      ${AREAS.map((a) => {
        const v = now?.ratings[a.id]?.score ?? null;
        const pv = prev?.ratings[a.id]?.score ?? null;
        const d = v != null && pv != null ? v - pv : null;
        const dtxt = d == null ? '' : d > 0 ? '+' + d : d < 0 ? '−' + Math.abs(d) : '=';
        const dlabel = d == null ? '' : d > 0 ? ', wzrost o ' + d : d < 0 ? ', spadek o ' + Math.abs(d) : ', bez zmian';
        return html`<div class="score-row" role="listitem" aria-label=${a.name + ': ' + (v ?? 'brak') + dlabel}>
          <span class="b">${a.name}</span>
          <div class="bar" aria-hidden="true"><i style=${'width:' + (v || 0) * 10 + '%'}></i></div>
          <span class="b right" aria-hidden="true">${v ?? '–'}</span>
          <span class=${'right small delta ' + (d > 0 ? 'up' : d < 0 ? 'down' : '')} aria-hidden="true">${dtxt}</span>
        </div>`;
      })}
    </div>`;
}

export function currentFocus(s) {
  const d = doneReviews(s).filter((r) => r.focus);
  return d.length ? d[d.length - 1].focus : '';
}

export function Kolo() {
  const s = getState();
  const { last, prev } = lastTwo(s);
  const avg = last ? average(last) : null;
  const vals = (r) => (r ? AREA_IDS.map((a) => r.ratings[a]?.score || 0) : null);
  const focus = currentFocus(s);

  return html`
    <div class="head">
      <div>
        <div class="eyebrow">${last ? (last.kind === 'baseline' ? 'Ocena wyjściowa · ' : 'Przegląd · ') + monthLabel(last.month) : formatDay(todayKey())}</div>
        <h1>Twoje koło</h1>
      </div>
      <div class="row" style="align-items:flex-end">
        ${avg != null && html`<div class="right"><div class="big">${formatAvg(avg)}</div><div class="eyebrow">średnia / 10</div></div>`}
        <a class="icon-btn plain" href="#/ustawienia" aria-label="Ustawienia"><${Icon} name="gear"/></a>
      </div>
    </div>

    <${ReviewBanner}/>

    ${!last ? html`
      <div class="card">
        <h2>Zacznij od oceny wyjściowej</h2>
        <p class="muted">Oceń 9 obszarów od 1 do 10. To punkt odniesienia dla kolejnych przeglądów.</p>
        <button class="btn primary big" onClick=${() => go('/start')}>Zrób ocenę wyjściową</button>
      </div>` : html`
      <div class="card tight">
        <${Radar} now=${vals(last)} prev=${vals(prev)}
          label=${'Koło dziewięciu obszarów. ' + AREAS.map((a) => a.name + ' ' + (last.ratings[a.id]?.score ?? 'brak')).join(', ')}/>
        <div class="legend" aria-hidden="true"><span>━ ${last.kind === 'baseline' ? 'ocena wyjściowa' : 'ostatni przegląd'}</span>${prev && html`<span>┅ poprzedni</span>`}</div>
      </div>`}

    ${focus ? html`
      <div class="card dark"><div class="eyebrow">Fokus na ten miesiąc</div><div class="b" style="font-size:1.05rem">${focus}</div></div>` : last && html`
      <div class="card dark"><div class="eyebrow">Fokus na ten miesiąc</div><div class="small">Wybierzesz go na końcu przeglądu.</div></div>`}

    <${LevelCard}/>
    <${WeeklyQuestion}/>
    ${last && html`<${ScoreList} now=${last} prev=${prev}/>`}
  `;
}
