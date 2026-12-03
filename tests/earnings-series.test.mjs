import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

const { completionEarnings } = load('lib/earnings-series.ts', {});

test('completion earnings use six calendar months and Kolkata midnight', () => {
  const { rows } = completionEarnings([
    { charge: 40, completedAt: '2025-12-31T18:29:59Z' },
    { charge: 60, completedAt: '2025-12-31T18:30:00Z' },
    { charge: 100, completedAt: '2025-10-31T18:30:00Z' },
    { charge: 999, completedAt: '2025-10-31T18:29:59Z' },
    { charge: 999, completedAt: '2026-05-02T03:00:00Z' },
  ], new Date('2026-04-30T18:30:00Z'));

  assert.equal(rows.length, 6);
  assert.equal(rows[0].label, 'Dec 2025');
  assert.equal(rows[5].label, 'May 2026');
  assert.deepEqual(rows.map(({ amount }) => amount), [40, 60, 0, 0, 0, 0]);
});

test('completion earnings omit and count undated or invalid jobs', () => {
  const { rows, undated } = completionEarnings([
    { charge: 200, completedAt: null },
    { charge: 20 },
    { charge: 150, completedAt: 'invalid' },
    { charge: 95, completedAt: '2026-02-02T13:00:00Z' },
  ], new Date('2026-03-02T18:00:00Z'));

  assert.equal(undated, 3);
  assert.equal(rows.reduce((amount, row) => amount + row.amount, 0), 95);
});
