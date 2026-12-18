import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateNewRegimeTax,
  calculateOldRegimeTax,
  calculateTaxForEmployee,
  compareRegimes,
  generateMonthlyProjectionSchedule,
} from '../src/domain/payroll/taxCalculation.ts';

test('New Regime applies Section 87A full rebate up to 12L taxable income', () => {
  const res = calculateNewRegimeTax(1200000);
  assert.equal(res.baseTax, 60000);
  assert.equal(res.rebate87A, 60000);
  assert.equal(res.totalTax, 0);
});

test('New Regime applies marginal relief just above 12L', () => {
  const res = calculateNewRegimeTax(1220000);
  assert.equal(res.taxAfterRebate, 20000);
  assert.equal(res.cess, 800);
  assert.equal(res.totalTax, 20800);
});

test('Old Regime applies 87A rebate up to 5L and none above', () => {
  const under = calculateOldRegimeTax(500000);
  assert.equal(under.totalTax, 0);

  const over = calculateOldRegimeTax(500001);
  assert.equal(over.rebate87A, 0);
  assert.ok(over.totalTax > 0);
});

test('calculateTaxForEmployee does not subtract employer PF when isCtc is false/omitted', () => {
  const grossResult = calculateTaxForEmployee({
    annualGrossSalary: 1400000,
    regime: 'New Regime',
  });
  assert.equal(grossResult.totalCumulativeGross, 1400000);
  assert.equal(grossResult.netTaxableIncome, 1325000);

  const ctcResult = calculateTaxForEmployee({
    annualGrossSalary: 1400000,
    regime: 'New Regime',
    isCtc: true,
    employerPf: 84000,
  });
  assert.equal(ctcResult.totalCumulativeGross, 1316000);
});

test('calculateTaxForEmployee includes Employer NPS 80CCD(2) in New Regime deductions', () => {
  const res = calculateTaxForEmployee({
    annualGrossSalary: 1500000,
    basicSalary: 750000,
    employerNps: 50000,
    regime: 'New Regime',
    isCtc: false,
  });
  assert.equal(res.employerNpsDeduction, 50000);
  assert.equal(res.totalExemptionsAndDeductions, 125000);
  assert.equal(res.netTaxableIncome, 1375000);
});

test('compareRegimes recommends regime with lower tax liability', () => {
  const cmp = compareRegimes({
    annualGrossSalary: 1275000,
    deduction80C: 150000,
    deduction80D: 25000,
    hraExemption: 200000,
  });
  assert.equal(cmp.newRegime.totalAnnualTax, 0);
  assert.equal(cmp.recommendedRegime, 'New Regime');
});

test('generateMonthlyProjectionSchedule clamps out-of-range joiningMonth', () => {
  const schedule = generateMonthlyProjectionSchedule(1200000, 120000, 15);
  assert.equal(schedule.length, 12);
  assert.equal(schedule[11].projectedTds, 120000);
  assert.equal(schedule[0].grossPay, 0);
});
