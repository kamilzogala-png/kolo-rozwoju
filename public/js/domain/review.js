// Przeglądy: który miesiąc, szkic, średnie, wybór ostatniego i poprzedniego.
import { AREA_IDS, WEEKLY_QUESTIONS } from './defaults.js';
import { monthKey, prevMonth, addMonths, isoWeek } from './dates.js';

export const OPEN_CURRENT_FROM_DAY = 25;

const kindRank = (r) => (r.kind === 'baseline' ? 0 : 1);
export function doneReviews(state) {
  return state.reviews.filter((r) => r.status === 'done')
    .sort((a, b) => (a.month < b.month ? -1 : a.month > b.month ? 1 : kindRank(a) - kindRank(b)));
}
export const monthlyDone = (state) => doneReviews(state).filter((r) => r.kind === 'monthly');

export function lastTwo(state) {
  const d = doneReviews(state);
  return { last: d[d.length - 1] || null, prev: d[d.length - 2] || null };
}

export function average(review) {
  const vals = AREA_IDS.map((a) => review.ratings[a]?.score).filter((v) => typeof v === 'number');
  if (!vals.length) return null;
  return vals.reduce((s, v) => s + v, 0) / vals.length;
}
export const formatAvg = (v) => (v == null ? '–' : v.toFixed(1).replace('.', ','));

export function findReview(state, month, kind = 'monthly') {
  return state.reviews.find((r) => r.month === month && r.kind === kind) || null;
}

// Który miesiąc oceniamy teraz.
// Zwraca { month, draft } albo { month: null, nextFrom } gdy nic do zrobienia.
export function reviewTarget(state, todayKey) {
  const base = state.reviews.find((r) => r.kind === 'baseline' && r.status === 'done');
  const startMonth = base ? base.month : monthKey(todayKey);
  const cur = monthKey(todayKey);
  const prev = prevMonth(cur);
  const isDone = (m) => findReview(state, m)?.status === 'done';
  // najstarszy niedokończony szkic ma pierwszeństwo
  const draft = state.reviews.filter((r) => r.kind === 'monthly' && r.status === 'draft').sort((a, b) => (a.month < b.month ? -1 : 1))[0];
  if (draft) return { month: draft.month, draft: true };
  if (prev >= startMonth && !isDone(prev)) return { month: prev, draft: false };
  const day = Number(todayKey.slice(8, 10));
  if (!isDone(cur) && day >= OPEN_CURRENT_FROM_DAY) return { month: cur, draft: false };
  const nextFrom = isDone(cur) ? addMonths(cur, 1) + '-' + String(OPEN_CURRENT_FROM_DAY) : cur + '-' + String(OPEN_CURRENT_FROM_DAY);
  return { month: null, nextFrom };
}

export function emptyRatings() {
  return Object.fromEntries(AREA_IDS.map((a) => [a, { score: null, note: '' }]));
}

export function newDraft(state, month, kind = 'monthly') {
  const { last } = lastTwo(state);
  const ratings = emptyRatings();
  if (last) for (const a of AREA_IDS) ratings[a].score = last.ratings[a]?.score ?? null;
  const answers = state.questions.filter((q) => q.kind === 'monthly' && q.active)
    .sort((a, b) => a.order - b.order).map((q) => ({ q: q.text, a: '' }));
  return {
    month, kind, status: 'draft', step: 0, quick: false,
    ratings, touched: [], budgetOk: null, answers,
    focus: '', lineToFuture: '', cardKept: false, savedAt: null,
  };
}

export function lineFromYearAgo(state, month) {
  const r = findReview(state, addMonths(month, -12));
  return r && r.status === 'done' && r.lineToFuture ? r.lineToFuture : null;
}

export function weeklyQuestion(weekKey, seed = 0) {
  const { week } = isoWeek(weekKey);
  return WEEKLY_QUESTIONS[(week + seed) % WEEKLY_QUESTIONS.length];
}

export function weeklyAnswersInMonth(state, month) {
  return state.weeklyAnswers.filter((w) => w.a && w.a.trim() && monthKey(w.answeredOn || w.week) === month)
    .sort((a, b) => (a.week < b.week ? -1 : 1));
}

export function isComplete(review) {
  return AREA_IDS.every((a) => typeof review.ratings[a]?.score === 'number');
}
