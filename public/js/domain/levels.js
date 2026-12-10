// Poziom L wymaga łącznie k·L·(L−1) XP. Ogólny: k = 100, obszar: k = 50.
export const K_TOTAL = 100;
export const K_AREA = 50;

export const needFor = (L, k) => k * L * (L - 1);

export function levelFor(xp, k) {
  if (!(xp > 0)) return 1;
  let L = Math.floor((1 + Math.sqrt(1 + (4 * xp) / k)) / 2);
  while (needFor(L + 1, k) <= xp) L++;
  while (L > 1 && needFor(L, k) > xp) L--;
  return L;
}

export function progress(xp, k) {
  const level = levelFor(xp, k);
  const from = needFor(level, k);
  const to = needFor(level + 1, k);
  return { level, from, to, toNext: to - xp, pct: Math.max(0, Math.min(1, (xp - from) / (to - from))) };
}
