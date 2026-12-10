import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor, progress, needFor, K_TOTAL, K_AREA } from '../public/js/domain/levels.js';

test('poziom ogólny na granicach (100·L·(L−1))', () => {
  const cases = [[0, 1], [199, 1], [200, 2], [599, 2], [600, 3], [1199, 3], [1200, 4], [8999, 9], [9000, 10], [11000, 11]];
  for (const [xp, L] of cases) assert.equal(levelFor(xp, K_TOTAL), L, 'XP ' + xp);
});

test('poziom obszaru (50·L·(L−1))', () => {
  const cases = [[0, 1], [99, 1], [100, 2], [299, 2], [300, 3], [600, 4], [1500, 6]];
  for (const [xp, L] of cases) assert.equal(levelFor(xp, K_AREA), L, 'XP ' + xp);
});

test('ujemne i brak XP dają poziom 1', () => {
  assert.equal(levelFor(-5, K_TOTAL), 1);
  assert.equal(levelFor(undefined, K_TOTAL), 1);
});

test('duże wartości są zgodne z progiem', () => {
  for (let L = 1; L < 300; L++) {
    assert.equal(levelFor(needFor(L, K_TOTAL), K_TOTAL), L);
    if (L > 1) assert.equal(levelFor(needFor(L, K_TOTAL) - 1, K_TOTAL), L - 1);
  }
});

test('postęp do następnego poziomu', () => {
  const p = progress(300, K_TOTAL);
  assert.deepEqual([p.level, p.from, p.to, p.toNext], [2, 200, 600, 300]);
  assert.equal(p.pct, 0.25);
});
