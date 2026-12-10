// Historia: trend obszaru (ocena + XP), podsumowanie roku, rok do roku, lista przeglądów.
import { html, getState, useState, xpData, plural } from './lib.js';
import { AREAS, areaName } from '../domain/defaults.js';
import { todayKey, yearOf, monthLabel, monthShort } from '../domain/dates.js';
import { doneReviews, average, formatAvg } from '../domain/review.js';
import { trend, yearSummary, yearOverYear } from '../domain/summary.js';
import { formatXp } from '../domain/xp.js';

const names = (ids) => ids.map(areaName).join(', ');
const f1 = (v) => (v == null ? '–' : v.toFixed(1).replace('.', ','));

export function Historia() {
  const s = getState();
  const [area, setArea] = useState('cialo');
  const y = yearOf(todayKey());
  const [year, setYear] = useState(y);
  const all = doneReviews(s);
  const years = [...new Set([y, ...all.map((r) => yearOf(r.month))])].sort((a, b) => b - a);
  const t = trend(s, area, 12);
  const byMonth = xpData().totals.byMonth;
  const xps = t.map((p) => (byMonth[p.month]?.byArea[area] || 0) / 100);
  const maxXp = Math.max(1, ...xps);
  const sum = yearSummary(s, year);
  const yoy = yearOverYear(s, year);
  const list = all.slice().reverse();

  if (!all.length) return html`<div><div class="eyebrow">Historia</div><h1>Historia</h1></div>
    <div class="card"><p>Tu pojawią się trendy i przeglądy. Zacznij od oceny wyjściowej na ekranie Koło.</p></div>`;

  return html`
    <div><div class="eyebrow">${all.length} ${plural(all.length, 'ocena', 'oceny', 'ocen')} w historii</div><h1>Historia</h1></div>
    <div class="row wrap" role="radiogroup" aria-label="Obszar">
      ${AREAS.map((a) => html`<button role="radio" aria-checked=${a.id === area} class=${'chip' + (a.id === area ? ' on' : '')} onClick=${() => setArea(a.id)}>${a.name}</button>`)}
    </div>

    <div class="card">
      <div class="row between"><span class="muted small">Trend: ${areaName(area)}</span><span class="muted small">ocena · XP</span></div>
      <div class="trend" role="img" aria-label=${'Oceny ' + areaName(area) + ': ' + t.map((p) => monthShort(p.month) + ' ' + (p.v ?? 'brak')).join(', ')}>
        ${t.map((p, i) => html`<div class="col">
          <b>${p.v ?? '–'}</b>
          <div style="display:flex;gap:2px;align-items:flex-end;width:100%;height:100%">
            <i class=${p.kind === 'baseline' ? 'base' : ''} style=${'height:' + (p.v || 0) * 10 + '%;flex:2'}></i>
            <i class="xp" style=${'height:' + Math.round((xps[i] / maxXp) * 100) + '%;flex:1'}></i>
          </div>
          <span class="muted">${p.kind === 'baseline' ? 'start' : monthShort(p.month)}</span>
        </div>`)}
      </div>
      <p class="muted small">Niebieski: ocena 1–10. Pomarańczowy: XP obszaru w miesiącu (wysiłek). Szary: ocena wyjściowa.</p>
    </div>

    ${years.length > 1 && html`<div class="row wrap">${years.map((yy) => html`<button class=${'chip' + (yy === year ? ' on' : '')} onClick=${() => setYear(yy)}>${yy}</button>`)}</div>`}
    <div class="card dark">
      <div class="b" style="font-size:1.05rem">Podsumowanie ${year}</div>
      ${sum ? html`
        <div>Największy wzrost: <b>${sum.bestGain.value > 0 ? names(sum.bestGain.areas) + ' (+' + sum.bestGain.value + ')' : 'brak wzrostu'}</b></div>
        <div>Najmocniejszy obszar: <b>${names(sum.strongest.areas)} (${f1(sum.strongest.value)})</b></div>
        <div>Do pracy: <b>${names(sum.weakest.areas)} (${f1(sum.weakest.value)})</b></div>
        <div class="small muted">Na podstawie ${sum.count} ocen z ${year} roku.</div>` :
        html`<div class="small muted">Podsumowanie pojawi się po co najmniej dwóch ocenach w ${year} roku.</div>`}
    </div>

    <div class="card">
      <b>Rok do roku: ${year - 1} → ${year}</b>
      ${yoy ? yoy.map((r) => html`<div class="row between small"><span>${areaName(r.area)}</span>
          <span>${f1(r.prev)} → <b>${f1(r.cur)}</b> <span class=${r.diff > 0 ? 'delta up' : r.diff < 0 ? 'delta down' : ''} style=${'color:' + (r.diff > 0 ? 'var(--good)' : r.diff < 0 ? 'var(--bad)' : 'inherit')}>${r.diff == null ? '' : (r.diff > 0 ? '+' : r.diff < 0 ? '−' : '±') + f1(Math.abs(r.diff))}</span></span></div>`)
        : html`<p class="muted small">Porównanie pojawi się, gdy będziesz mieć oceny z ${year - 1} i ${year} roku.</p>`}
    </div>

    <div class="b">Przeglądy</div>
    ${list.map((r) => {
      const notes = [...r.answers.filter((a) => a.a.trim()).map((a) => a.q + ' ' + a.a), ...AREAS.filter((a) => r.ratings[a.id]?.note?.trim()).map((a) => a.name + ': ' + r.ratings[a.id].note)];
      const mx = byMonth[r.month]?.total;
      return html`<div class="card">
        <div class="row between b"><span>${r.kind === 'baseline' ? 'Ocena wyjściowa · ' : ''}${monthLabel(r.month)}</span><span style="color:var(--accent)">${formatAvg(average(r))}</span></div>
        ${r.focus && html`<div class="small">Fokus: ${r.focus}</div>`}
        ${notes.length > 0 && html`<div class="muted small" style="white-space:pre-line">${notes.slice(0, 4).join('\n')}${notes.length > 4 ? '\n…' : ''}</div>`}
        ${r.kind === 'monthly' && html`<div class="row">
          <a class="btn grow" href=${'#/przeglad/' + r.month}>Edytuj</a>
          <a class="btn primary grow" href=${'#/karta/' + r.month}>Karta${mx ? ' · +' + formatXp(mx) + ' XP' : ''}</a></div>`}
      </div>`;
    })}`;
}
