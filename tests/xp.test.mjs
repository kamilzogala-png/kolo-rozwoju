import test from 'node:test';
import assert from 'node:assert/strict';
import { computeEntries, totals, splitShares, multiplierPct, periodStatus, snapOf, formatXp } from '../public/js/domain/xp.js';
import { entry, type } from './helpers.mjs';

const sum = (es) => totals(computeEntries(es));

test('trening: 4 w tygodniu po 100%, 5–6 po 50%, 7+ po 20%', () => {
  // tydzień pon 2026-12-07 .. ndz 2026-12-13
  const days = ['07', '08', '09', '10', '11', '12', '13', '13'];
  const c = computeEntries(days.map((d) => entry('trening', '2026-12-' + d)));
  assert.deepEqual(c.map((x) => x.pct), [100, 100, 100, 100, 50, 50, 20, 20]);
  assert.equal(totals(c).total, 4000 + 1000 + 400); // 40 + 10 + 4 XP
});

test('nowy tydzień zaczyna liczenie od nowa', () => {
  const es = ['07', '08', '09', '10', '11', '14'].map((d) => entry('trening', '2026-12-' + d));
  assert.deepEqual(computeEntries(es).map((x) => x.pct), [100, 100, 100, 100, 50, 100]);
});

test('tydzień na przełomie miesięcy liczy się raz', () => {
  // pon 2026-11-30 .. ndz 2026-12-06
  const es = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'].map((d) => entry('trening', d));
  const c = computeEntries(es);
  assert.deepEqual(c.map((x) => x.pct), [100, 100, 100, 100, 50]);
  const t = totals(c);
  assert.equal(t.byMonth['2026-11'].total, 1000);
  assert.equal(t.byMonth['2026-12'].total, 3500);
});

test('medytacja 2× tego samego dnia = 5 + 2,5', () => {
  const t = sum([entry('medytacja', '2026-12-10'), entry('medytacja', '2026-12-10'), entry('medytacja', '2026-12-11')]);
  assert.equal(t.total, 500 + 250 + 500);
  assert.equal(formatXp(750), '7,5');
});

test('książka: 40 XP do Umysłu i 20 do Rozwoju', () => {
  const t = sum([entry('ksiazka', '2026-12-10')]);
  assert.equal(t.byArea.umysl, 4000);
  assert.equal(t.byArea.rozwoj, 2000);
});

test('własna aktywność 5 XP na 3 obszary sumuje się dokładnie do 5', () => {
  const custom = { id: 'c1', xp: 5, shares: [{ area: 'umysl', w: 1 }, { area: 'duch', w: 1 }, { area: 'misja', w: 1 }], rhythm: 'month', tiers: [12, 8], hardCap: null };
  const c = computeEntries([entry('c1', '2026-12-10', custom)]);
  const parts = Object.values(c[0].areas);
  assert.equal(parts.reduce((a, b) => a + b, 0), 500);
  assert.deepEqual(parts.sort(), [166, 167, 167].sort());
});

test('podział zawsze sumuje się do całości', () => {
  for (let centi = 0; centi < 3000; centi += 7) {
    const s = splitShares(centi, [{ area: 'a', w: 2 }, { area: 'b', w: 1 }, { area: 'c', w: 3 }]);
    assert.equal(s.a + s.b + s.c, centi);
  }
});

test('suma obszarów == suma ogólna', () => {
  const es = [];
  for (let d = 1; d <= 28; d++) for (const id of ['trening', 'medytacja', 'ksiazka', 'randka']) es.push(entry(id, '2026-02-' + String(d).padStart(2, '0')));
  const t = sum(es);
  assert.equal(Object.values(t.byArea).reduce((a, b) => a + b, 0), t.total);
});

test('budżet drugi raz w miesiącu = 0 XP', () => {
  const t = sum([entry('budzet', '2026-11-30'), entry('budzet', '2026-11-30'), entry('budzet', '2026-12-31')]);
  assert.equal(t.byMonth['2026-11'].total, 5000);
  assert.equal(t.byMonth['2026-12'].total, 5000);
});

test('miesięczne progi 12 / 8 / reszta (domyślne dla własnej miesięcznej)', () => {
  assert.equal(multiplierPct(12, [12, 8], null), 100);
  assert.equal(multiplierPct(13, [12, 8], null), 50);
  assert.equal(multiplierPct(20, [12, 8], null), 50);
  assert.equal(multiplierPct(21, [12, 8], null), 20);
});

test('cofnięcie wpisu ze środka okresu przelicza późniejsze', () => {
  const es = ['07', '08', '09', '10', '11'].map((d) => entry('trening', '2026-12-' + d));
  assert.equal(sum(es).total, 4500);
  const without = es.filter((_, i) => i !== 1);
  const c = computeEntries(without);
  assert.deepEqual(c.map((x) => x.pct), [100, 100, 100, 100]);
  assert.equal(totals(c).total, 4000);
});

test('wpis dodany później z wcześniejszą datą wchodzi na swoje miejsce', () => {
  const a = entry('medytacja', '2026-12-10');
  const b = entry('medytacja', '2026-12-09');
  const c = computeEntries([a, b]);
  assert.equal(c[0].entry.date, '2026-12-09');
  assert.deepEqual(c.map((x) => x.pct), [100, 100]);
});

test('zmiana typu nie zmienia starych wpisów (snap)', () => {
  const t = { ...type('trening') };
  const old = entry('trening', '2026-12-07', t);
  t.xp = 100;
  const fresh = entry('trening', '2026-12-14', t);
  const c = computeEntries([old, fresh]);
  assert.equal(c[0].centi, 1000);
  assert.equal(c[1].centi, 10000);
});

test('status okresu podpowiada wartość następnego wpisu', () => {
  const t = type('trening');
  const es = ['07', '08', '09', '10'].map((d) => entry('trening', '2026-12-' + d));
  const s = periodStatus(es, t, '2026-12-12');
  assert.equal(s.count, 4);
  assert.equal(s.nextPct, 50);
  assert.equal(periodStatus(es, t, '2026-12-14').count, 0);
});

test('typowy miesiąc ~650 XP', () => {
  // 4 tygodnie lutego 2027 (pon 1 – ndz 28)
  const es = [];
  const day = (d) => '2027-02-' + String(d).padStart(2, '0');
  for (let w = 0; w < 4; w++) {
    for (const d of [1, 3, 5]) es.push(entry('trening', day(w * 7 + d)));
    es.push(entry('przyjaciele', day(w * 7 + 6)));
    es.push(entry('rodzina', day(w * 7 + 6)), entry('rodzina', day(w * 7 + 7)));
    es.push(entry('krok', day(w * 7 + 2)));
  }
  es.push(entry('ksiazka', day(20)), entry('randka', day(6)), entry('randka', day(20)));
  for (let d = 1; d <= 20; d++) es.push(entry('medytacja', day(d)));
  es.push(entry('budzet', day(28)));
  const t = sum(es);
  // 120 + 60 + 120 + 120 + 60 + 40 + 100 + 50 = 670
  assert.equal(t.total / 100, 670);
});

test('snapOf kopiuje, nie współdzieli tablic', () => {
  const t = type('ksiazka');
  const s = snapOf(t);
  s.shares[0].w = 99;
  assert.equal(t.shares[0].w, 2);
});
