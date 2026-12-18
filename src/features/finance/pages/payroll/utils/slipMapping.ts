import type { DeductionItem, EarningsItem, PayCycleOption } from '../types';
import { isIncomeTaxTdsName, isProfessionalTaxName, isProvidentFundName } from './deductions';

export const normalizePayCycle = (
  rawCycle: unknown,
  fallback: PayCycleOption = 'Monthly'
): PayCycleOption => {
  const val = String(rawCycle || '')
    .toLowerCase()
    .trim();
  if (!val) return fallback;
  if (val.includes('bi')) return 'Bi-Weekly';
  if (val.includes('semi')) return 'Semi-Monthly';
  if (val.includes('week')) return 'Weekly';
  if (val.includes('month')) return 'Monthly';
  if (val.includes('custom')) return 'Custom';
  return fallback;
};

export const getCycleMultiplier = (cycle?: string) =>
  cycle === 'Weekly' ? 52 : cycle === 'Bi-Weekly' ? 26 : cycle === 'Semi-Monthly' ? 24 : 12;

export const pickLatestValidSlip = (slipsList: any[]): any | null => {
  if (!Array.isArray(slipsList) || slipsList.length === 0) return null;

  const nonVoid = slipsList.filter((s) => {
    const status = String(s?.payment_status || s?.paymentStatus || s?.status || '').toLowerCase();
    return !(s?.is_void === true || s?.is_void === 1 || s?.isVoid === true || status === 'void');
  });
  const poolA = nonVoid.length > 0 ? nonVoid : slipsList;

  const regularOnly = poolA.filter(
    (s) => String(s?.payroll_type || s?.payrollType || 'regular').toLowerCase() !== 'adjustment'
  );
  const candidates = regularOnly.length > 0 ? regularOnly : poolA;

  const sorted = [...candidates].sort((a, b) => {
    const yA = Number(a?.pay_period_year || a?.payPeriodYear || 0);
    const yB = Number(b?.pay_period_year || b?.payPeriodYear || 0);
    if (yB !== yA) return yB - yA;
    const mA = Number(a?.pay_period_month || a?.payPeriodMonth || 0);
    const mB = Number(b?.pay_period_month || b?.payPeriodMonth || 0);
    if (mB !== mA) return mB - mA;
    return Number(b?.id || 0) - Number(a?.id || 0);
  });

  return sorted[0] || null;
};

export const extractSlipEarnings = (slip: any): EarningsItem[] => {
  const rawList: EarningsItem[] = Array.isArray(slip?.earnings)
    ? slip.earnings.map((e: any) => ({
        name: String(e?.name || '').trim(),
        amount: Number(e?.amount || 0),
      }))
    : [
        { name: 'Basic Pay', amount: Number(slip?.basic_salary ?? slip?.basicSalary ?? 0) },
        {
          name: 'House Rent Allowance (HRA)',
          amount: Number(slip?.house_rent_allowance ?? slip?.houseRentAllowance ?? slip?.hra ?? 0),
        },
        {
          name: 'Special Allowance',
          amount: Number(slip?.special_allowance ?? slip?.specialAllowance ?? 0),
        },
        {
          name: 'Conveyance Allowance',
          amount: Number(slip?.conveyance_allowance ?? slip?.conveyanceAllowance ?? 0),
        },
        { name: 'Bonus', amount: Number(slip?.bonus ?? 0) },
        {
          name: 'Other Earnings',
          amount: Number(slip?.other_earnings ?? slip?.otherEarnings ?? 0),
        },
      ];

  const filtered = rawList.filter((item) => {
    if (!item.name) return false;
    const lower = item.name.toLowerCase();
    const isCore =
      lower.includes('basic') ||
      lower.includes('base') ||
      lower.includes('hra') ||
      lower.includes('house rent') ||
      lower.includes('special') ||
      lower.includes('bonus');
    return item.amount > 0 || isCore;
  });

  return filtered.length > 0
    ? filtered
    : [
        { name: 'Basic Pay', amount: 0 },
        { name: 'House Rent Allowance (HRA)', amount: 0 },
        { name: 'Special Allowance', amount: 0 },
        { name: 'Bonus', amount: 0 },
      ];
};

export const extractSlipDeductions = (slip: any): DeductionItem[] => {
  const rawList: DeductionItem[] = Array.isArray(slip?.deductions)
    ? slip.deductions.map((d: any) => ({
        name: String(d?.name || '').trim(),
        amount: Number(d?.amount || 0),
      }))
    : [
        {
          name: 'Provident Fund (PF)',
          amount: Number(slip?.provident_fund ?? slip?.providentFund ?? slip?.pf ?? 0),
        },
        {
          name: 'Professional Tax',
          amount: Number(slip?.professional_tax ?? slip?.professionalTax ?? slip?.pt ?? 0),
        },
        {
          name: 'Income Tax (TDS)',
          amount: Number(slip?.income_tax_tds ?? slip?.incomeTaxTds ?? slip?.tds ?? 0),
        },
        {
          name: 'Other Deductions',
          amount: Number(slip?.other_deductions ?? slip?.otherDeductions ?? 0),
        },
      ];

  const filtered = rawList.filter((item) => {
    if (!item.name) return false;
    const isCore =
      isProvidentFundName(item.name) ||
      isProfessionalTaxName(item.name) ||
      isIncomeTaxTdsName(item.name);
    return item.amount > 0 || isCore;
  });

  return filtered.length > 0
    ? filtered
    : [
        { name: 'Provident Fund (PF)', amount: 0 },
        { name: 'Professional Tax', amount: 200 },
        { name: 'Income Tax (TDS)', amount: 0 },
        { name: 'Other Deductions', amount: 0 },
      ];
};
