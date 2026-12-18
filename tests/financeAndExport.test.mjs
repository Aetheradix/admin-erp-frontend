import test from 'node:test';
import assert from 'node:assert/strict';

import {
  formatInvoiceDatePrefix,
  generateNextInvoiceNumberFromList,
  parseInvoiceNumberSequence,
  validateInvoiceNumberFormat,
} from '../src/features/finance/pages/invoices/invoiceNumber.ts';
import {
  getSlipRecordIdentity,
  parseSlipNumber,
  resolveSlipNumberFromRecord,
} from '../src/domain/payroll/slipNumber.ts';
import { filterLogsByRetention } from '../src/utils/auditExport.ts';
import { getRouteRequiredPermission, canAccessPage } from '../src/domain/permissions/pageAccess.ts';

test('invoiceNumber parses, validates, and increments sequences cleanly', () => {
  assert.equal(formatInvoiceDatePrefix('2026-12-18'), 'INV2612');
  const parsed = parseInvoiceNumberSequence('INV2612A099');
  assert.equal(parsed?.seqIndex, 99);
  assert.equal(validateInvoiceNumberFormat('INV2612A001'), null);
  assert.ok(validateInvoiceNumberFormat('BAD-123') !== null);

  const next = generateNextInvoiceNumberFromList(
    [{ invoiceNumber: 'INV2612A099' }],
    '2026-12-18'
  );
  assert.equal(next.nextInvoiceNumber, 'INV2612B001');
  assert.equal(next.limitReached, false);
});

test('slipNumber does not default invalid pay_period_month to OCTOBER', () => {
  const id = getSlipRecordIdentity({ employee_code: 'EMP-7', pay_period_month: 99, pay_period_year: 2026 });
  assert.equal(id.employeeCode, 'EMP7');
  assert.equal(id.monthYear, '');

  const parsed = parseSlipNumber('[SLIP_NO: EMP7-1226003]');
  assert.equal(parsed?.employeeCode, 'EMP7');
  assert.equal(parsed?.sequence, 3);

  const resolved = resolveSlipNumberFromRecord({
    employee_code: 'EMP7',
    monthYear: 'DECEMBER 2026',
    remarks: '[SLIP_SEQ: 4]',
  });
  assert.equal(resolved, 'EMP7-1226004');
});

test('filterLogsByRetention keeps recent logs and excludes logs older than 90 days', () => {
  const now = Date.now();
  const recent = { id: 1, createdAt: new Date(now - 5 * 86400_000).toISOString() };
  const old = { id: 2, createdAt: new Date(now - 120 * 86400_000).toISOString() };
  const retained = filterLogsByRetention([recent, old]);
  assert.deepEqual(retained, [recent]);
});

test('pageAccess resolves longest matching RBAC prefix and enforces stored permissions', () => {
  assert.equal(getRouteRequiredPermission('/org/approvals/12'), 'user:view');
  assert.equal(getRouteRequiredPermission('/org/branches'), 'organization:view');
  assert.equal(getRouteRequiredPermission('/projects/42'), 'task:view');
  assert.equal(
    canAccessPage('/finance/invoices', { role: 'Employee' }, { '/finance/invoices': ['Admin'] }),
    false
  );
});
