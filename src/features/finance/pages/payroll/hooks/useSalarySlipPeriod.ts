import { useMemo } from 'react';
import type { SalarySlipData, PayCycleOption } from '../types';
import { PAYROLL_MONTHS, getPayrollYears } from '../constants';
import { calculatePayPeriod, getDaysInMonth } from '../utils/payPeriods';

interface UseSalarySlipPeriodParams {
  formData: SalarySlipData;
  setFormData: React.Dispatch<React.SetStateAction<SalarySlipData>>;
  cyclePeriodPart: number;
  setCyclePeriodPart: (part: number) => void;
  biWeeklyPeriod: 1 | 2;
  setBiWeeklyPeriod: (part: 1 | 2) => void;
  customStart: string;
  setCustomStart: (date: string) => void;
  customEnd: string;
  setCustomEnd: (date: string) => void;
  selectedEmployee: boolean;
  loadNextUniqueSlipNo: (
    employeeCode?: string | number,
    userId?: string | number,
    monthYear?: string
  ) => Promise<string | null>;
}

export function useSalarySlipPeriod({
  formData,
  setFormData,
  cyclePeriodPart,
  setCyclePeriodPart,
  biWeeklyPeriod,
  setBiWeeklyPeriod,
  customStart,
  setCustomStart,
  customEnd,
  setCustomEnd,
  selectedEmployee,
  loadNextUniqueSlipNo,
}: UseSalarySlipPeriodParams) {
  const currentYear = new Date().getFullYear();
  const years = useMemo(() => getPayrollYears(currentYear), [currentYear]);
  const selectedMonth = formData.monthYear?.split(' ')[0] || PAYROLL_MONTHS[new Date().getMonth()];
  const selectedYear = formData.monthYear?.split(' ')[1] || String(currentYear);

  const handleMonthChange = (month: string) => {
    const year = formData.monthYear?.split(' ')[1] || String(currentYear);
    const monthYear = `${month} ${year}`;
    setFormData((prev) => ({
      ...prev,
      monthYear,
      payPeriod: calculatePayPeriod(month, year, formData.payCycle, biWeeklyPeriod),
    }));
    if (selectedEmployee) void loadNextUniqueSlipNo(undefined, undefined, monthYear);
  };

  const handleYearChange = (year: string) => {
    const month = formData.monthYear?.split(' ')[0] || PAYROLL_MONTHS[new Date().getMonth()];
    const monthYear = `${month} ${year}`;
    setFormData((prev) => ({
      ...prev,
      monthYear,
      payPeriod: calculatePayPeriod(
        month,
        year,
        formData.payCycle,
        cyclePeriodPart,
        customStart,
        customEnd
      ),
    }));
    if (selectedEmployee) void loadNextUniqueSlipNo(undefined, undefined, monthYear);
  };

  const handleCycleChange = (cycle: PayCycleOption) => {
    const [storedMonth, storedYear] = (formData.monthYear || '').split(' ');
    const month = storedMonth || PAYROLL_MONTHS[new Date().getMonth()];
    const year = storedYear || String(currentYear);
    const totalDays = getDaysInMonth(Number(year), PAYROLL_MONTHS.indexOf(month.toUpperCase()));
    let paidDays = totalDays;
    if (cycle === 'Weekly') paidDays = cyclePeriodPart === 5 ? Math.max(1, totalDays - 28) : 7;
    else if (cycle === 'Bi-Weekly')
      paidDays = cyclePeriodPart === 1 ? 14 : Math.max(1, totalDays - 14);
    else if (cycle === 'Semi-Monthly')
      paidDays = cyclePeriodPart === 1 ? 15 : Math.max(1, totalDays - 15);

    setFormData((prev) => ({
      ...prev,
      payCycle: cycle,
      payPeriod: calculatePayPeriod(month, year, cycle, cyclePeriodPart, customStart, customEnd),
      paidDays,
    }));
  };

  const handlePeriodPartChange = (part: number) => {
    setCyclePeriodPart(part);
    if (part === 1 || part === 2) setBiWeeklyPeriod(part as 1 | 2);
    const [storedMonth, storedYear] = (formData.monthYear || '').split(' ');
    const month = storedMonth || PAYROLL_MONTHS[new Date().getMonth()];
    const year = storedYear || String(currentYear);
    const totalDays = getDaysInMonth(Number(year), PAYROLL_MONTHS.indexOf(month.toUpperCase()));
    let paidDays = totalDays;
    if (formData.payCycle === 'Weekly') paidDays = part === 5 ? Math.max(1, totalDays - 28) : 7;
    else if (formData.payCycle === 'Bi-Weekly')
      paidDays = part === 1 ? 14 : Math.max(1, totalDays - 14);
    else if (formData.payCycle === 'Semi-Monthly')
      paidDays = part === 1 ? 15 : Math.max(1, totalDays - 15);

    setFormData((prev) => ({
      ...prev,
      cyclePart: part,
      payPeriod: calculatePayPeriod(
        month,
        year,
        formData.payCycle || 'Monthly',
        part,
        customStart,
        customEnd
      ),
      paidDays,
    }));
  };

  const handleCustomDatesChange = (start: string, end: string) => {
    setCustomStart(start);
    setCustomEnd(end);
    const [storedMonth, storedYear] = (formData.monthYear || '').split(' ');
    const month = storedMonth || PAYROLL_MONTHS[new Date().getMonth()];
    const year = storedYear || String(currentYear);
    let paidDays = 15;
    if (start && end)
      paidDays =
        Math.ceil(Math.abs(new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1;
    setFormData((prev) => ({
      ...prev,
      customStartDate: start,
      customEndDate: end,
      payPeriod: calculatePayPeriod(month, year, 'Custom', 1, start, end),
      paidDays,
    }));
  };

  return {
    currentYear,
    years,
    months: PAYROLL_MONTHS,
    selectedMonth,
    selectedYear,
    handleMonthChange,
    handleYearChange,
    handleCycleChange,
    handlePeriodPartChange,
    handleCustomDatesChange,
  };
}
