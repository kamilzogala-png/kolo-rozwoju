// Cele: maks. 3 aktywne obszary w roku, licznik z wpisów.
import { yearOf } from './dates.js';

export const MAX_ACTIVE_GOALS = 3;

export function goalsForYear(state, year) {
  return state.goals.filter((g) => g.year === year);
}
export function activeGoals(state, year) {
  return goalsForYear(state, year).filter((g) => g.active);
}
export function canActivate(state, year) {
  return activeGoals(state, year).length < MAX_ACTIVE_GOALS;
}
export function counterProgress(state, goal) {
  if (!goal.counter || !goal.counter.typeId || !goal.counter.target) return null;
  const n = state.entries.filter((e) => e.typeId === goal.counter.typeId && yearOf(e.date) === goal.year).length;
  return { count: n, target: goal.counter.target, pct: Math.min(1, n / goal.counter.target) };
}
export function newGoal(id, year, area) {
  return { id, year, area, active: true, yearly: '', quarters: ['', '', '', ''], weekly: { text: '', done: {} }, counter: null };
}
