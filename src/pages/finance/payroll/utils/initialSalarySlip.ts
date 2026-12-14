import { getCompanyFullAddress, getCompanyShortName } from '@/hooks/useCompanyDefaults';
import type { CompanyProfileData } from '@/store/api/organizationApiSlice';
import { getStoredPayrollSettings } from '@/types/payrollSettings';
import type { PayCycleOption, SalarySlipData } from '../types';
import { calculatePayPeriod, getDaysInMonth, getLocalSystemDate } from './payPeriods';

export const getInitialForm = (companyProfile?: CompanyProfileData | null): SalarySlipData => {
  const storedSettings = getStoredPayrollSettings();
  const today = new Date();
  const year = today.getFullYear();
  const monthIndex = today.getMonth(); // 0 - 11
  const monthNameUpper = today.toLocaleString('en-US', { month: 'long' }).toUpperCase();
  const totalDays = getDaysInMonth(year, monthIndex);

  // Default Pay Cycle from Master Settings
  const defaultCycle: PayCycleOption =
    storedSettings.defaultPayPeriod === 'semi-monthly'
      ? 'Semi-Monthly'
      : storedSettings.defaultPayPeriod === 'biweekly'
        ? 'Bi-Weekly'
        : storedSettings.defaultPayPeriod === 'weekly'
          ? 'Weekly'
          : storedSettings.defaultPayPeriod === 'custom'
            ? 'Custom'
            : 'Monthly';

  const monthYear = `${monthNameUpper} ${year}`;
  const payPeriod = calculatePayPeriod(monthNameUpper, String(year), defaultCycle, 1);
  const paySlipNo = ''; // Will only be generated after employee selection and proper form filling

  const defaultPaidDays =
    defaultCycle === 'Weekly'
      ? 7
      : defaultCycle === 'Semi-Monthly' || defaultCycle === 'Bi-Weekly'
        ? 15
        : totalDays;

  return {
    monthYear,
    paySlipNo,
    payPeriod,
    payCycle: defaultCycle,
    payrollType: 'Regular',
    adjustmentType: 'wrong_rate',
    adjustmentAmount: '' as any,
    adjustmentReason: '',
    referencedPeriod: '',
    referencePeriod: '',
    referenceSalarySlipId: '',
    adjustmentNotes: '',
    cyclePart: 1,

    companyName: getCompanyShortName(companyProfile),
    companyAddress: getCompanyFullAddress(companyProfile),

    userId: '',
    employeeId: '',
    employeeName: '',
    position: '',
    accountNumber: '',
    baseSalary: '',
    totalCompensation: '',
    taxRegime: storedSettings.defaultTaxRegime,
    panNumber: '',

    paidDays: defaultPaidDays,
    lopDays: 0,

    paymentStatus: 'pending',

    generatedOn: getLocalSystemDate(),

    earnings: [
      { name: 'Basic Pay', amount: 0 },
      { name: 'House Rent Allowance (HRA)', amount: 0 },
      { name: 'Special Allowance', amount: 0 },
      { name: 'Bonus', amount: 0 },
    ],

    deductions: [
      { name: 'Provident Fund (PF)', amount: 0 },
      { name: 'Professional Tax', amount: 200 },
      { name: 'Income Tax (TDS)', amount: 0 },
      { name: 'Other Deductions', amount: 0 },
    ],

    authorizedSignatory: 'Seema Srivastava',
    signatoryRole: '(Director)',

    hrNote: 'For any discrepancies, please contact the HR department within 3 working days.',
  };
};
