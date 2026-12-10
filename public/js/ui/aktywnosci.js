// Aktywności i XP: dodawanie z datą, cofanie, własne aktywności, poziomy obszarów.
import { html, getState, update, useState, xpData, toast, val, BackLink, plural } from './lib.js';
import { AREAS, CUSTOM_TIERS, RHYTHM_LABEL, RHYTHM_PERIOD, XP_CHOICES, areaName } from '../domain/defaults.js';
import { todayKey, addDays, monthKey, formatDay, yearOf, addMonths, nowStamp } from '../domain/dates.js';
import { periodStatus, snapOf, centiToXp, formatXp, totalUpTo } from '../domain/xp.js';
import { progress, levelFor, K_TOTAL, K_AREA } from '../domain/levels.js';
import { uid } from '../domain/schema.js';

export function addEntry(typeId, date) {
  const s = getState();
  const t = s.activityTypes.find((x) => x.id === typeId);
  const e = { id: uid('e'), date, createdAt: nowStamp(), typeId, snap: snapOf(t) };
  update((st) => { st.entries.push(e); });
  return e;
}
export function removeEntry(id) { update((st) => { st.entries = st.entries.filter((e) => e.id !== id); }); }

function shortDay(k) {
  const t = todayKey();
  if (k === t) return 'dziś';
  if (k === addDays(t, -1)) return 'wczoraj';
  return formatDay(k);
}

function TypeForm({ initial, onSave, onCancel, onArchive }) {
  const [name, setName] = useState(initial?.name || '');
  const [xp, setXp] = useState(initial?.xp || 15);
  const [areas, setAreas] = useState(initial ? initial.shares.map((x) => x.area) : ['rozwoj']);
  const [rhythm, setRhythm] = useState(initial?.rhythm || 'week');
  const toggle = (a) => setAreas(areas.includes(a) ? (areas.length > 1 ? areas.filter((x) => x !== a) : areas) : [...areas, a]);
  const save = () => {
    const n = name.trim();
    if (!n) { toast('Podaj nazwę aktywności.'); return; }
    onSave({ name: n, xp, shares: areas.map((a) => ({ area: a, w: 1 })), rhythm, tiers: CUSTOM_TIERS[rhythm].slice(), hardCap: null });
  };
  const t = CUSTOM_TIERS[rhythm];
  return html`
    <div class="card">
      <b>${initial ? 'Edytuj aktywność' : 'Własna aktywność'}</b>
      <input class="input" type="text" aria-label="Nazwa aktywności" placeholder="Nazwa, np. lekcja angielskiego" value=${name} onInput=${(e) => setName(val(e))}/>
      <div class="muted small">Ile XP za raz?</div>
      <div class="grid4">${XP_CHOICES.map((n) => html`<button class=${'chip soft' + (xp === n ? ' on' : '')} aria-pressed=${xp === n} onClick=${() => setXp(n)}>${n}</button>`)}</div>
      <div class="muted small">Do których obszarów? XP dzieli się po równo.</div>
      <div class="row wrap">${AREAS.map((a) => html`<button class=${'chip soft' + (areas.includes(a.id) ? ' on' : '')} aria-pressed=${areas.includes(a.id)} onClick=${() => toggle(a.id)}>${a.name}</button>`)}</div>
      <div class="muted small">Jak często?</div>
      <div class="seg">${['day', 'week', 'month'].map((r) => html`<button class=${'chip soft' + (rhythm === r ? ' on' : '')} aria-pressed=${rhythm === r} onClick=${() => setRhythm(r)}>${RHYTHM_LABEL[r]}</button>`)}</div>
      <p class="muted small">${RHYTHM_PERIOD[rhythm][0].toUpperCase() + RHYTHM_PERIOD[rhythm].slice(1)}: ${t[0]}× po 100%, kolejne ${t[1]}× po 50%, dalej po 20%.</p>
      ${initial && html`<p class="muted small">Zmiany dotyczą tylko nowych wpisów.</p>`}
      <button class="btn primary" onClick=${save}>${initial ? 'Zapisz zmiany' : 'Dodaj aktywność'}</button>
      ${onCancel && html`<button class="btn" onClick=${onCancel}>Anuluj</button>`}
      ${onArchive && html`<button class="btn danger" onClick=${onArchive}>Ukryj aktywność</button>`}
    </div>`;
}

export function Aktywnosci() {
  const s = getState();
  const today = todayKey();
  const [dateMode, setDateMode] = useState('today');
  const [custom, setCustom] = useState(today);
  const [editing, setEditing] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const date = dateMode === 'today' ? today : dateMode === 'yesterday' ? addDays(today, -1) : custom;

  const { computed, totals } = xpData();
  const xp = centiToXp(totals.total);
  const p = progress(xp, K_TOTAL);
  const mk = monthKey(today);
  const monthXp = totals.byMonth[mk]?.total || 0;
  const y = yearOf(today);
  const lvlPrevYear = levelFor(centiToXp(totalUpTo(computed, (y - 1) + '-12-31')), K_TOTAL);
  const hasPrevYear = s.entries.some((e) => yearOf(e.date) < y);

  const types = s.activityTypes.filter((t) => !t.archived && !t.hidden).sort((a, b) => a.order - b.order);
  const byId = Object.fromEntries(computed.map((c) => [c.entry.id, c]));
  const recent = s.entries.slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 10);

  const plus = (t) => {
    const e = addEntry(t.id, date);
    const c = xpData().computed.find((x) => x.entry.id === e.id);
    toast('Dodano: ' + t.name + ' +' + formatXp(c ? c.centi : 0) + ' XP', { label: 'Cofnij', run: () => removeEntry(e.id) });
  };
  const minus = (t) => {
    const last = s.entries.filter((e) => e.typeId === t.id && e.date === date).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0];
    if (!last) { toast('Brak wpisu „' + t.name + '” z dnia ' + shortDay(date) + '.'); return; }
    removeEntry(last.id);
    toast('Cofnięto: ' + t.name, { label: 'Przywróć', run: () => update((st) => { st.entries.push(last); }) });
  };
  const addType = (data) => {
    update((st) => { st.activityTypes.push({ id: uid('c'), ...data, builtIn: false, archived: false, hidden: false, order: st.activityTypes.length + 1 }); });
    setFormKey(formKey + 1);
    toast('Dodano aktywność: ' + data.name);
  };

  // poziomy obszarów + ten miesiąc na tle średniej z 3 poprzednich
  const areaRows = AREAS.map((a) => {
    const ax = centiToXp(totals.byArea[a.id] || 0);
    const thisM = totals.byMonth[mk]?.byArea[a.id] || 0;
    const prev3 = [1, 2, 3].map((i) => totals.byMonth[addMonths(mk, -i)]?.byArea[a.id] || 0);
    const avg3 = prev3.reduce((x, z) => x + z, 0) / 3;
    return { a, ax, level: levelFor(ax, K_AREA), thisM, avg3 };
  });

  return html`
    <${BackLink} to="/kolo" label="Koło"/>
    <div><div class="eyebrow">Aktywności i XP</div><h1>Punkty</h1></div>

    <div class="card dark">
      <div class="b" style="font-size:1.3rem">Poziom ${p.level} · ${xp} XP</div>
      <div class="bar xp" aria-hidden="true"><i style=${'width:' + Math.round(p.pct * 100) + '%'}></i></div>
      <div class="small muted">+${formatXp(monthXp)} XP w tym miesiącu · ${p.toNext} XP do poziomu ${p.level + 1}</div>
      ${hasPrevYear && html`<div class="small">${y - 1}: poziom ${lvlPrevYear} → ${y}: poziom ${p.level}</div>`}
    </div>

    <div class="card tight">
      <div class="muted small">Data wpisu</div>
      <div class="seg">
        <button class=${'chip soft' + (dateMode === 'today' ? ' on' : '')} aria-pressed=${dateMode === 'today'} onClick=${() => setDateMode('today')}>Dziś</button>
        <button class=${'chip soft' + (dateMode === 'yesterday' ? ' on' : '')} aria-pressed=${dateMode === 'yesterday'} onClick=${() => setDateMode('yesterday')}>Wczoraj</button>
        <button class=${'chip soft' + (dateMode === 'custom' ? ' on' : '')} aria-pressed=${dateMode === 'custom'} onClick=${() => setDateMode('custom')}>Inna</button>
      </div>
      ${dateMode === 'custom' && html`<input class="input" type="date" aria-label="Data wpisu" max=${today} value=${custom} onChange=${(e) => val(e) && setCustom(val(e) > today ? today : val(e))}/>`}
      ${dateMode !== 'today' && html`<div class="small b">Wpisy trafią do dnia: ${formatDay(date)}</div>`}
    </div>

    ${types.map((t) => {
      const st = periodStatus(s.entries, t, date);
      const info = st.count
        ? st.count + '× ' + RHYTHM_PERIOD[t.rhythm] + ' · następny +' + formatXp(st.nextCenti) + ' XP' + (st.nextPct < 100 ? ' (' + st.nextPct + '%)' : '')
        : t.xp + ' XP za raz · ' + t.shares.map((x) => areaName(x.area)).join(', ');
      return html`<div class="card tight">
        <div class="act">
          <div><div class="b">${t.name}</div><div class="muted small">${info}</div></div>
          <button class="icon-btn" aria-label=${'Cofnij: ' + t.name} onClick=${() => minus(t)}>−</button>
          <span class="count" aria-label=${'Liczba: ' + st.count}>${st.count}</span>
          <button class="icon-btn primary" aria-label=${'Dodaj: ' + t.name} onClick=${() => plus(t)}>+</button>
        </div>
        ${!t.builtIn && html`<button class="btn ghost small" style="align-self:flex-start;min-height:2.75rem;padding:0" onClick=${() => setEditing(t.id)}>Edytuj</button>`}
        ${editing === t.id && html`<${TypeForm} initial=${t}
          onSave=${(d) => { update((st2) => { Object.assign(st2.activityTypes.find((x) => x.id === t.id), d); }); setEditing(null); toast('Zapisano zmiany.'); }}
          onCancel=${() => setEditing(null)}
          onArchive=${() => { update((st2) => { st2.activityTypes.find((x) => x.id === t.id).archived = true; }); setEditing(null); toast('Ukryto: ' + t.name + '. Stare wpisy zostają.'); }}/>`}
      </div>`;
    })}

    <details class="card">
      <summary>Ostatnie wpisy</summary>
      ${recent.length === 0 ? html`<p class="muted small">Jeszcze nic. Stuknij + przy aktywności.</p>` :
        recent.map((e) => {
          const t = s.activityTypes.find((x) => x.id === e.typeId);
          const c = byId[e.id];
          return html`<div class="row between">
            <div><div class="b small">${t ? t.name : 'Usunięta aktywność'}</div><div class="muted small">${shortDay(e.date)} · +${formatXp(c ? c.centi : 0)} XP</div></div>
            <button class="icon-btn plain" aria-label=${'Usuń wpis: ' + (t ? t.name : '') + ', ' + shortDay(e.date)} onClick=${() => { removeEntry(e.id); toast('Usunięto wpis.', { label: 'Przywróć', run: () => update((st) => { st.entries.push(e); }) }); }}>×</button>
          </div>`;
        })}
    </details>

    <${TypeForm} key=${formKey} onSave=${addType}/>

    <div class="card">
      <b>Poziomy obszarów</b>
      ${areaRows.map((r) => html`<div class="row between small">
        <span>${r.a.name}</span>
        <span><b>poz. ${r.level}</b> · ${r.ax} XP · <span class="muted">ten mies. ${formatXp(r.thisM)}${r.avg3 > 0 ? ' / śr. ' + formatXp(Math.round(r.avg3)) : ''}</span></span>
      </div>`)}
    </div>

    <div class="card muted small">
      <b style="color:var(--text)">Zasady</b>
      <p>Każda aktywność ma swój rytm. Pierwsze powtórzenia w okresie dają 100% XP, kolejne 50%, dalsze 20%. Budżet liczy się raz w miesiącu i zaznaczasz go w przeglądzie.</p>
      <p>Poziom L wymaga łącznie 100·L·(L−1) XP, poziom obszaru 50·L·(L−1). XP nigdy się nie zeruje i nie zmienia ocen na kole.</p>
    </div>`;
}
