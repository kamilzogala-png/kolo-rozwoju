// Karta miesiąca: podgląd, PDF (przygotuj → udostępnij), kolekcja 12 kart, Księga roku.
import { html, getState, update, useState, xpData, shareFile, toast, val, BackLink } from './lib.js';
import { AREAS, AREA_IDS, COLLECTION_COLORS, areaName } from '../domain/defaults.js';
import { monthLabel, monthShort, lastDayOfMonth } from '../domain/dates.js';
import { findReview, average, formatAvg } from '../domain/review.js';
import { isRecord, cardNumber, collection } from '../domain/summary.js';
import { totalUpTo, centiToXp, formatXp } from '../domain/xp.js';
import { levelFor, K_TOTAL } from '../domain/levels.js';

export function cardData(s, month) {
  const r = findReview(s, month);
  const { computed, totals } = xpData(s);
  const xp = centiToXp(totalUpTo(computed, lastDayOfMonth(month)));
  const rec = isRecord(s, month);
  const n = cardNumber(s, month);
  const reflections = [
    ...r.answers.filter((a) => a.a.trim()).map((a) => a.q + ' ' + a.a.trim()),
    ...AREAS.filter((a) => r.ratings[a.id]?.note?.trim()).map((a) => a.name + ': ' + r.ratings[a.id].note.trim()),
  ];
  return {
    month, short: monthShort(month), monthLabel: monthLabel(month), avg: formatAvg(average(r)),
    level: levelFor(xp, K_TOTAL), xp, monthXp: formatXp(totals.byMonth[month]?.total || 0),
    scores: Object.fromEntries(AREA_IDS.map((a) => [a, r.ratings[a]?.score])),
    reflections, line: r.lineToFuture.trim(), focus: r.focus,
    record: rec, badge: rec ? 'Rekord: Twoja najwyższa średnia' : 'Karta nr ' + n, number: n,
  };
}

export function Karta({ param: month }) {
  const s = getState();
  const r = findReview(s, month);
  const [pdf, setPdf] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!r || r.status !== 'done') return html`<${BackLink} to="/historia" label="Historia"/><div class="card">Brak zapisanego przeglądu za ten miesiąc.</div>`;

  const d = cardData(s, month);
  const col = collection(s);
  const cells = Array.from({ length: 12 }, (_, i) => col.current[i] || null);

  const prepare = async (kind) => {
    setBusy(true);
    try {
      const mod = await import('../pdf/pdf.js');
      if (kind === 'card') {
        setPdf({ blob: await mod.cardPdf(d), name: 'karta-' + month + '.pdf', title: 'Karta: ' + d.monthLabel });
      } else {
        const cards = col.current.length === 12 ? col.current : col.kept.slice(-12);
        const data = cards.map((x) => cardData(s, x.month));
        const first = cards[0], last = cards[cards.length - 1];
        const gains = AREA_IDS.map((a) => [a, (last.ratings[a].score || 0) - (first.ratings[a].score || 0)]);
        const maxG = Math.max(...gains.map((g) => g[1]));
        const avgs = AREA_IDS.map((a) => [a, cards.reduce((t, c) => t + (c.ratings[a].score || 0), 0) / cards.length]);
        const hi = Math.max(...avgs.map((x) => x[1])), lo = Math.min(...avgs.map((x) => x[1]));
        const lastD = data[data.length - 1];
        setPdf({
          blob: await mod.bookPdf({
            range: monthLabel(first.month) + ' – ' + monthLabel(last.month),
            avgStart: data[0].avg, avgEnd: lastD.avg, level: lastD.level, xp: lastD.xp,
            bestGain: maxG > 0 ? gains.filter((g) => g[1] === maxG).map((g) => areaName(g[0])).join(', ') + ' (+' + maxG + ')' : 'brak wzrostu',
            strongest: hi === lo ? 'wszystkie obszary równo' : avgs.filter((x) => x[1] === hi).map((x) => areaName(x[0])).join(', '),
            weakest: hi === lo ? 'wszystkie obszary równo' : avgs.filter((x) => x[1] === lo).map((x) => areaName(x[0])).join(', '),
            cards: data,
          }),
          name: 'ksiega-roku-' + last.month + '.pdf', title: 'Księga roku',
        });
      }
    } catch (e) {
      console.error(e);
      toast('Nie udało się przygotować PDF.');
    }
    setBusy(false);
  };
  const share = async () => {
    const res = await shareFile(pdf.blob, pdf.name, pdf.title);
    if (res === 'downloaded') toast('PDF zapisany. Na iPhonie otworzy się podgląd z przyciskiem Udostępnij.');
  };
  const bookReady = col.current.length === 12 || col.completedBooks > 0;

  return html`
    <${BackLink} to="/historia" label="Historia"/>
    <div><div class="eyebrow">Karta miesiąca</div><h1>Twój ${monthLabel(month).split(' ')[0].toLowerCase()}</h1></div>

    <div class="mcard" aria-label="Podgląd karty miesiąca">
      <div class="badge">★ ${d.badge}</div>
      <div class="tiles">
        <div class="tile" style="background:#BE185D"><b>${d.avg}</b><span>średnia</span></div>
        <div class="tile" style="background:#C2410C"><b>${d.level}</b><span>poziom</span></div>
        <div class="tile" style="background:#0F766E"><b>${d.xp}</b><span>XP</span></div>
      </div>
      ${AREAS.map((a) => html`<div class="mrow"><b>${a.name}</b><div class="mbar"><i style=${'width:' + (d.scores[a.id] || 0) * 10 + '%;background:' + a.color}></i></div><b class="right">${d.scores[a.id] ?? '–'}</b></div>`)}
      <div class="note"><b>Z Twoich refleksji</b><div>${d.reflections.length ? d.reflections.slice(0, 5).join('\n') : 'Bez notatek w tym miesiącu.'}</div></div>
      ${d.line && html`<div class="b" style="font-size:1.05rem">„${d.line}”</div>`}
    </div>

    <label class="field strong">Jedno zdanie do siebie za rok
      <input class="input" type="text" placeholder="Trafi na Twoją kartę" value=${r.lineToFuture}
        onInput=${(e) => { const v = val(e); setPdf(null); update((st) => { st.reviews.find((x) => x.month === month && x.kind === 'monthly').lineToFuture = v; }); }}/></label>

    <div class="card warn">
      <b>Kolekcja: ${col.current.length} z 12 kart</b>
      <div class="cards12">${cells.map((c, i) => html`<div class=${c ? 'on' : ''} style=${c ? 'background:' + COLLECTION_COLORS[i % 6] : (!r.cardKept && i === col.current.length ? 'background:transparent;border:2px dashed #A16207' : '')}>${c ? monthShort(c.month) : ''}</div>`)}</div>
      <p class="small">${bookReady ? 'Księga roku gotowa: jeden PDF z całą drogą.' : r.cardKept ? 'Karta w kolekcji. Po 12 kartach odblokujesz Księgę roku.' : 'Zachowaj kartę, a będziesz mieć z czym porównać za rok.'}</p>
    </div>

    <button class="btn big" style=${r.cardKept ? '' : 'background:#BE185D;color:#fff'} disabled=${r.cardKept}
      onClick=${() => { update((st) => { st.reviews.find((x) => x.month === month && x.kind === 'monthly').cardKept = true; }); toast('Karta w kolekcji.'); }}>
      ${r.cardKept ? 'Karta zachowana ✓' : 'Zachowaj w kolekcji'}</button>

    ${!pdf ? html`
      <button class="btn primary big" disabled=${busy} onClick=${() => prepare('card')}>${busy ? 'Przygotowuję…' : 'Przygotuj PDF'}</button>
      ${bookReady && html`<button class="btn outline big" disabled=${busy} onClick=${() => prepare('book')}>Przygotuj Księgę roku (PDF)</button>`}` : html`
      <button class="btn primary big" onClick=${share}>Udostępnij: ${pdf.name}</button>
      <p class="muted small">W arkuszu wybierz „Zachowaj w Plikach” albo „Mail”. Nic nie wysyła się samo.</p>
      <button class="btn" onClick=${() => setPdf(null)}>Przygotuj inny PDF</button>`}`;
}
