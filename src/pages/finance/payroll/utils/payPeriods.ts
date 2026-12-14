import type { PayCycleOption } from '../types';

export const getLocalSystemDate = (): string => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Helper to get total days in a given month and year
export const getDaysInMonth = (year: number, monthIndex: number): number => {
  return new Date(year, monthIndex + 1, 0).getDate();
};

// Helper to format date as DD Month YYYY (e.g., "01 October 2026")
export const formatDateFormatted = (date: Date): string => {
  const day = String(date.getDate()).padStart(2, '0');
  const monthName = date.toLocaleString('en-US', { month: 'long' });
  const year = date.getFullYear();
  return `${day} ${monthName} ${year}`;
};

// Helper to calculate pay period dates based on cycle
export const calculatePayPeriod = (
  monthName: string,
  yearStr: string,
  cycle: PayCycleOption = 'Monthly',
  periodPart: number = 1,
  customStart?: string,
  customEnd?: string
): string => {
  if (cycle === 'Custom') {
    if (customStart && customEnd) {
      const s = new Date(customStart);
      const e = new Date(customEnd);
      return `${formatDateFormatted(s)} - ${formatDateFormatted(e)}`;
    }
    return 'Custom Pay Period';
  }

  const months = [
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
  const monthIndex = months.indexOf(monthName.toUpperCase());
  if (monthIndex === -1) return '';

  const year = parseInt(yearStr, 10);
  const totalDays = getDaysInMonth(year, monthIndex);

  if (cycle === 'Weekly') {
    const part = Math.max(1, Math.min(5, periodPart));
    const startDay = (part - 1) * 7 + 1;
    const endDay = part === 5 ? totalDays : Math.min(totalDays, part * 7);
    const startDate = new Date(year, monthIndex, startDay);
    const endDate = new Date(year, monthIndex, endDay);
    return `Week ${part}: ${formatDateFormatted(startDate)} - ${formatDateFormatted(endDate)}`;
  }

  if (cycle === 'Bi-Weekly') {
    if (periodPart === 1) {
      const startDate = new Date(year, monthIndex, 1);
      const endDate = new Date(year, monthIndex, 14);
      return `${formatDateFormatted(startDate)} - ${formatDateFormatted(endDate)}`;
    } else {
      const startDate = new Date(year, monthIndex, 15);
      const endDate = new Date(year, monthIndex, totalDays);
      return `${formatDateFormatted(startDate)} - ${formatDateFormatted(endDate)}`;
    }
  }

  if (cycle === 'Semi-Monthly') {
    if (periodPart === 1) {
      const startDate = new Date(year, monthIndex, 1);
      const endDate = new Date(year, monthIndex, 15);
      return `1st Half: ${formatDateFormatted(startDate)} - ${formatDateFormatted(endDate)}`;
    } else {
      const startDate = new Date(year, monthIndex, 16);
      const endDate = new Date(year, monthIndex, totalDays);
      return `2nd Half: ${formatDateFormatted(startDate)} - ${formatDateFormatted(endDate)}`;
    }
  }

  // Monthly
  const startDate = new Date(year, monthIndex, 1);
  const endDate = new Date(year, monthIndex, totalDays);
  return `${formatDateFormatted(startDate)} - ${formatDateFormatted(endDate)}`;
};
