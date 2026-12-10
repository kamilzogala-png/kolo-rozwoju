// Liczenie XP. XP nie jest zapisywany: zawsze liczymy go od nowa z wpisów.
// Jednostka wewnętrzna: setne części XP (liczby całkowite), żeby nie gubić ułamków.
import { weekKey, monthKey } from './dates.js';

export function periodKey(rhythm, dayKey) {
  if (rhythm === 'day') return dayKey;
  if (rhythm === 'week') return weekKey(dayKey);
  return monthKey(dayKey);
}

// ordinal: które powtórzenie w okresie (od 1). Zwraca procent: 100 / 50 / 20 / 0.
export function multiplierPct(ordinal, tiers, hardCap) {
  if (hardCap != null && ordinal > hardCap) return 0;
  const [full, half] = tiers;
  if (ordinal <= full) return 100;
  if (ordinal <= full + half) return 50;
  return 20;
}

// Podział metodą największej reszty: suma części == centi.
export function splitShares(centi, shares) {
  const totalW = shares.reduce((s, x) => s + x.w, 0);
  if (!totalW || !centi) return Object.fromEntries(shares.map((s) => [s.area, 0]));
  const raw = shares.map((s) => (centi * s.w) / totalW);
  const base = raw.map(Math.floor);
  let rest = centi - base.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - base[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; rest > 0; k++, rest--) base[order[k % order.length][1]]++;
  const out = {};
  shares.forEach((s, i) => { out[s.area] = (out[s.area] || 0) + base[i]; });
  return out;
}

export function sortEntries(entries) {
  return entries.slice().sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 :
    a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 :
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

// Wynik dla każdego wpisu: ordinal w okresie, procent, centi, podział na obszary.
export function computeEntries(entries) {
  const counters = new Map();
  return sortEntries(entries).map((e) => {
    const s = e.snap;
    const key = e.typeId + '|' + periodKey(s.rhythm, e.date);
    const ordinal = (counters.get(key) || 0) + 1;
    counters.set(key, ordinal);
    const pct = multiplierPct(ordinal, s.tiers, s.hardCap);
    const centi = s.xp * pct; // xp * 100 * pct / 100
    return { entry: e, ordinal, pct, centi, areas: splitShares(centi, s.shares) };
  });
}

// Sumy: łącznie, per obszar, per miesiąc (łącznie, per obszar, liczba wpisów per typ).
export function totals(computed) {
  const out = { total: 0, byArea: {}, byMonth: {} };
  for (const c of computed) {
    const mk = monthKey(c.entry.date);
    const m = out.byMonth[mk] || (out.byMonth[mk] = { total: 0, byArea: {}, counts: {} });
    out.total += c.centi;
    m.total += c.centi;
    m.counts[c.entry.typeId] = (m.counts[c.entry.typeId] || 0) + 1;
    for (const [a, v] of Object.entries(c.areas)) {
      out.byArea[a] = (out.byArea[a] || 0) + v;
      m.byArea[a] = (m.byArea[a] || 0) + v;
    }
  }
  return out;
}

export function totalUpTo(computed, lastDayKey) {
  return computed.reduce((s, c) => (c.entry.date <= lastDayKey ? s + c.centi : s), 0);
}

// Ile wpisów danego typu jest w okresie zawierającym dayKey + ile XP da następny.
export function periodStatus(entries, type, dayKey) {
  const pk = periodKey(type.rhythm, dayKey);
  const n = entries.filter((e) => e.typeId === type.id && periodKey(e.snap.rhythm, e.date) === pk).length;
  const nextPct = multiplierPct(n + 1, type.tiers, type.hardCap);
  return { count: n, nextPct, nextCenti: type.xp * nextPct };
}

export const centiToXp = (c) => Math.floor(c / 100);
export function formatXp(centi) {
  const v = centi / 100;
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');
}

export function snapOf(type) {
  return {
    xp: type.xp,
    shares: type.shares.map((s) => ({ area: s.area, w: s.w })),
    rhythm: type.rhythm,
    tiers: [type.tiers[0], type.tiers[1]],
    hardCap: type.hardCap ?? null,
  };
}
