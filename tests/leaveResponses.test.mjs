import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLeaveBalances, normalizeLeavePreview } from '../src/features/attendance/utils/leaveResponses.ts';

test('balances accept wrapped and direct arrays and tolerate missing data', () => {
  const balances = [{ leave_category: 'PAID' }];
  assert.deepEqual(normalizeLeaveBalances({ data: balances }), balances);
  assert.deepEqual(normalizeLeaveBalances(balances), balances);
  for (const response of [undefined, null, {}, { data: null }, { data: {} }]) {
    assert.deepEqual(normalizeLeaveBalances(response), []);
  }
});

test('preview requires a valid days array', () => {
  const preview = { days: [{ date: '2026-12-14' }] };
  assert.deepEqual(normalizeLeavePreview({ data: preview }), preview);
  assert.deepEqual(normalizeLeavePreview(preview), preview);
  for (const response of [null, {}, { data: {} }, { days: null }, { days: [null] }, { days: [{}] }]) {
    assert.equal(normalizeLeavePreview(response), null);
  }
});
