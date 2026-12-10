// Historia: trend, podsumowanie roku, rok do roku, odznaka rekordu.
import { AREA_IDS } from './defaults.js';
import { yearOf } from './dates.js';
import { doneReviews, monthlyDone, average } from './review.js';

export function trend(state, area, n = 12) {
  return doneReviews(state).slice(-n).map((r) => ({ month: r.month, kind: r.kind, v: r.ratings[area]?.score ?? null }));
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
function pickAll(map, better) {
  let best = null;
  for (const v of Object.values(map)) if (v != null && (best == null || better(v, best))) best = v;
  if (best == null) return { value: null, areas: [] };
  return { value: best, areas: Object.keys(map).filter((k) => map[k] === best) };
}

export function yearSummary(state, year) {
  const rs = doneReviews(state).filter((r) => yearOf(r.month) === year);
  if (rs.length < 2) return null;
  const first = rs[0], last = rs[rs.length - 1];
  const growth = {}, avgs = {};
  for (const a of AREA_IDS) {
    const f = first.ratings[a]?.score, l = last.ratings[a]?.score;
    growth[a] = typeof f === 'number' && typeof l === 'number' ? l - f : null;
    avgs[a] = mean(rs.map((r) => r.ratings[a]?.score).filter((v) => typeof v === 'number'));
  }
  return {
    count: rs.length,
    bestGain: pickAll(growth, (a, b) => a > b),
    strongest: pickAll(avgs, (a, b) => a > b),
    weakest: pickAll(avgs, (a, b) => a < b),
    avgs,
  };
}

export function yearAverages(state, year) {
  const rs = doneReviews(state).filter((r) => yearOf(r.month) === year);
  if (!rs.length) return null;
  return Object.fromEntries(AREA_IDS.map((a) => [a, mean(rs.map((r) => r.ratings[a]?.score).filter((v) => typeof v === 'number'))]));
}

export function yearOverYear(state, year) {
  const cur = yearAverages(state, year), prev = yearAverages(state, year - 1);
  if (!cur || !prev) return null;
  return AREA_IDS.map((a) => ({ area: a, prev: prev[a], cur: cur[a], diff: cur[a] != null && prev[a] != null ? cur[a] - prev[a] : null }));
}

export const RECORD_MIN_PRIOR = 3;
export function isRecord(state, month) {
  const all = monthlyDone(state);
  const r = all.find((x) => x.month === month);
  if (!r) return false;
  const prior = doneReviews(state).filter((x) => x.month < month || (x.month === month && x.kind === 'baseline'));
  if (prior.length < RECORD_MIN_PRIOR) return false;
  const best = Math.max(...prior.map(average).filter((v) => v != null));
  return average(r) > best;
}

// Numer karty: pozycja przeglądu miesięcznego w kolejności.
export function cardNumber(state, month) {
  return monthlyDone(state).findIndex((r) => r.month === month) + 1;
}

// Kolekcja: zachowane karty, ostatnie pełne lub bieżące 12.
export function collection(state) {
  const kept = monthlyDone(state).filter((r) => r.cardKept);
  const fullSets = Math.floor(kept.length / 12);
  const start = kept.length && kept.length % 12 === 0 ? kept.length - 12 : fullSets * 12;
  return { current: kept.slice(start, start + 12), completedBooks: fullSets, kept };
}
