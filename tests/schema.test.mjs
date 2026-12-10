import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, validateImport, migrate, SCHEMA_VERSION } from '../public/js/domain/schema.js';

test('stan startowy ma 8 aktywności i pytania startowe', () => {
  const s = emptyState('2026-12-10');
  assert.equal(s.activityTypes.length, 8);
  assert.equal(s.questions.filter((q) => q.kind === 'monthly').length, 3);
  assert.equal(s.schemaVersion, SCHEMA_VERSION);
});

test('eksport → import zwraca to samo', () => {
  const s = emptyState('2026-12-10');
  const r = validateImport(JSON.stringify(s));
  assert.equal(r.ok, true);
  assert.deepEqual(r.doc, s);
});

test('migracja z wersji 0 uzupełnia braki', () => {
  const d = migrate({ entries: [], reviews: [] });
  assert.equal(d.schemaVersion, 1);
  assert.ok(Array.isArray(d.goals));
});

test('import odrzuca uszkodzone pliki', () => {
  assert.equal(validateImport('{nie json').ok, false);
  assert.equal(validateImport({ schemaVersion: 99 }).ok, false);
  const s = emptyState('2026-12-10');
  s.reviews.push({ month: '2026-11', ratings: { cialo: { score: 11 } } });
  assert.equal(validateImport(s).ok, false);
});
