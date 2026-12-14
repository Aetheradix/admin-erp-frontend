import type { Dayjs } from 'dayjs';

/** Roll Saturday and Sunday forward to Monday per task scheduling rules. */
export function rollWeekendToMonday(date: Dayjs | null): { date: Dayjs | null; rolled: boolean } {
  if (!date) return { date: null, rolled: false };
  const day = date.day();
  if (day === 6) return { date: date.add(2, 'day'), rolled: true };
  if (day === 0) return { date: date.add(1, 'day'), rolled: true };
  return { date, rolled: false };
}
