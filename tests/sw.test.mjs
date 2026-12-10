import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { swSource } from '../scripts/build-sw.mjs';

test('sw.js jest aktualny (uruchom: node scripts/build-sw.mjs)', () => {
  const cur = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  assert.equal(cur, swSource);
});
