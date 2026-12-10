import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../public/js/domain/dates.js';

test('tydzień ISO na przełomie roku', () => {
  assert.deepEqual(D.isoWeek('2026-12-28'), { year: 2026, week: 53 });
  assert.deepEqual(D.isoWeek('2027-01-03'), { year: 2026, week: 53 });
  assert.deepEqual(D.isoWeek('2027-01-04'), { year: 2027, week: 1 });
  assert.deepEqual(D.isoWeek('2026-01-01'), { year: 2026, week: 1 });
});

test('początek tygodnia to poniedziałek', () => {
  assert.equal(D.weekKey('2026-12-13'), '2026-12-07'); // niedziela
  assert.equal(D.weekKey('2026-12-07'), '2026-12-07');
  assert.equal(D.weekKey('2027-01-01'), '2026-12-28');
});

test('miesiące i dni', () => {
  assert.equal(D.prevMonth('2027-01'), '2026-12');
  assert.equal(D.addMonths('2026-12', -12), '2025-12');
  assert.equal(D.lastDayOfMonth('2028-02'), '2028-02-29');
  assert.equal(D.addDays('2026-03-28', 2), '2026-03-30'); // zmiana czasu
  assert.equal(D.addYearsKey('2028-02-29', 1), '2029-02-28');
  assert.equal(D.monthLabel('2026-11'), 'Listopad 2026');
  assert.equal(D.formatDay('2027-12-10'), '10 grudnia 2027');
  assert.equal(D.quarterOf('2027-04-01'), 1);
});

test('wpis o 23:30 zostaje w swoim dniu', () => {
  assert.equal(D.toKey(new Date(2026, 11, 31, 23, 30)), '2026-12-31');
});
