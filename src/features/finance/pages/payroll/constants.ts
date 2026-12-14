export const PAYROLL_MONTHS: string[] = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
  'OCTOBER',
  'NOVEMBER',
  'DECEMBER',
];

export const getPayrollYears = (currentYear = new Date().getFullYear()) =>
  Array.from({ length: 11 }, (_, index) => currentYear - 5 + index);

type EnabledPayPeriods = {
  monthly: boolean;
  semiMonthly: boolean;
  biweekly: boolean;
  weekly: boolean;
  custom: boolean;
};

export const getPayCycleOptions = (enabled: EnabledPayPeriods) => [
  ...(enabled.monthly ? [{ value: 'Monthly', label: 'Monthly' }] : []),
  ...(enabled.semiMonthly ? [{ value: 'Semi-Monthly', label: 'Semi-Monthly (Twice/Mo)' }] : []),
  ...(enabled.biweekly ? [{ value: 'Bi-Weekly', label: 'Bi-Weekly (14-Day Cycle)' }] : []),
  ...(enabled.weekly ? [{ value: 'Weekly', label: 'Weekly (7-Day Cycle)' }] : []),
  ...(enabled.custom ? [{ value: 'Custom', label: 'Custom Date Range' }] : []),
];
