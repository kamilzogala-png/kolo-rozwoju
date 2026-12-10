import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState } from '../public/js/domain/schema.js';
import { reviewTarget, newDraft, average, lastTwo, lineFromYearAgo, weeklyQuestion } from '../public/js/domain/review.js';
import { yearSummary, yearOverYear, isRecord, collection } from '../public/js/domain/summary.js';
import { AREA_IDS } from '../public/js/domain/defaults.js';

function rev(month, scores, kind = 'monthly', extra = {}) {
  const v = Array.isArray(scores) ? scores : AREA_IDS.map(() => scores);
  return { month, kind, status: 'done', ratings: Object.fromEntries(AREA_IDS.map((a, i) => [a, { score: v[i], note: '' }])), answers: [], ...extra };
}
function st(reviews) { const s = emptyState('2026-06-01'); s.reviews = reviews; return s; }

test('bez oceny wyjściowej nie ma zaległego przeglądu przed startem', () => {
  const s = st([rev('2026-12', 5, 'baseline')]);
  assert.deepEqual(reviewTarget(s, '2026-12-10'), { month: null, nextFrom: '2026-12-25' });
  assert.equal(reviewTarget(s, '2026-12-25').month, '2026-12');
  assert.equal(reviewTarget(s, '2027-01-03').month, '2026-12');
});

test('poprzedni miesiąc do zrobienia, potem bieżący od 25.', () => {
  const s = st([rev('2026-06', 5, 'baseline'), rev('2026-10', 5)]);
  assert.equal(reviewTarget(s, '2026-12-03').month, '2026-11');
  s.reviews.push(rev('2026-11', 6));
  assert.equal(reviewTarget(s, '2026-12-03').month, null);
  assert.equal(reviewTarget(s, '2026-12-26').month, '2026-12');
});

test('szkic ma pierwszeństwo', () => {
  const s = st([rev('2026-06', 5, 'baseline'), { ...rev('2026-11', 5), status: 'draft' }]);
  assert.deepEqual(reviewTarget(s, '2027-01-02'), { month: '2026-11', draft: true });
});

test('szkic startuje od ostatnich ocen i pytań miesięcznych', () => {
  const s = st([rev('2026-10', [1, 2, 3, 4, 5, 6, 7, 8, 9])]);
  const d = newDraft(s, '2026-11');
  assert.equal(d.ratings.milosc.score, 9);
  assert.deepEqual(d.answers.map((a) => a.q), ['Co się udało?', 'Co przeszkodziło?', 'Czego się nauczyłem?']);
});

test('ostatni i poprzedni: ocena wyjściowa przed przeglądem tego samego miesiąca', () => {
  const s = st([rev('2026-12', 7), rev('2026-12', 4, 'baseline')]);
  const { last, prev } = lastTwo(s);
  assert.equal(last.kind, 'monthly');
  assert.equal(prev.kind, 'baseline');
  assert.equal(average(last), 7);
});

test('zdanie sprzed roku wraca', () => {
  const s = st([rev('2025-11', 5, 'monthly', { lineToFuture: 'Trzymaj się!' })]);
  assert.equal(lineFromYearAgo(s, '2026-11'), 'Trzymaj się!');
  assert.equal(lineFromYearAgo(s, '2026-10'), null);
});

test('pytanie tygodnia jest stałe w tygodniu', () => {
  assert.equal(weeklyQuestion('2026-12-07'), weeklyQuestion('2026-12-07'));
  assert.notEqual(weeklyQuestion('2026-12-07'), weeklyQuestion('2026-12-14'));
});

test('podsumowanie roku: wzrost, najmocniejszy, najsłabszy, remisy', () => {
  const s = st([rev('2026-01', [5, 3, 5, 4, 3, 4, 5, 6, 7]), rev('2026-06', [6, 5, 7, 4, 4, 6, 7, 7, 8])]);
  const y = yearSummary(s, 2026);
  assert.equal(y.bestGain.value, 2);
  assert.deepEqual(y.bestGain.areas, ['cialo', 'umysl', 'finanse', 'rozwoj']);
  assert.deepEqual(y.strongest.areas, ['milosc']);
  assert.deepEqual(y.weakest.areas, ['misja']);
  assert.equal(yearSummary(s, 2025), null);
});

test('rok do roku wymaga obu lat', () => {
  const s = st([rev('2026-05', 5)]);
  assert.equal(yearOverYear(s, 2026), null);
  s.reviews.push(rev('2027-05', 7));
  assert.equal(yearOverYear(s, 2027)[0].diff, 2);
});

test('odznaka rekordu dopiero po 3 wcześniejszych przeglądach', () => {
  const s = st([rev('2026-01', 5), rev('2026-02', 6)]);
  s.reviews.push(rev('2026-03', 9));
  assert.equal(isRecord(s, '2026-03'), false);
  s.reviews.push(rev('2026-04', 9.5 > 9 ? 10 : 0));
  assert.equal(isRecord(s, '2026-04'), true);
  s.reviews.push(rev('2026-05', 8));
  assert.equal(isRecord(s, '2026-05'), false);
});

test('kolekcja: 12 kart daje Księgę', () => {
  const s = st([]);
  for (let m = 1; m <= 13; m++) s.reviews.push(rev('2026-' + String(m).padStart(2, '0').replace('13', '12'), 5, 'monthly', { cardKept: true }));
  s.reviews[12].month = '2027-01';
  const c = collection(s);
  assert.equal(c.completedBooks, 1);
  assert.equal(c.current.length, 1);
  s.reviews.pop();
  assert.equal(collection(s).current.length, 12);
});
