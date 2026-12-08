import { CalendarDays } from 'lucide-react';
import type { UpcomingHolidayItem } from '@/store/api/leaveSlice';
import { HOLIDAY_UPCOMING_LIMIT } from '../../constants';
import { formatHolidayDate } from '../../utils/holidays';

function HolidayDayBadge({ daysAway }: { daysAway: number }) {
  if (daysAway === 0) {
    return (
      <span className="px-2 py-0.5 rounded-[6px] bg-warning text-slate-950 text-xs font-semibold">
        Today
      </span>
    );
  }
  if (daysAway === 1) {
    return (
      <span className="px-2 py-0.5 rounded-[6px] bg-primary-soft text-primary text-xs font-medium">
        Tomorrow
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-[6px] bg-surface-elevated text-muted text-xs font-medium border border-border-subtle">
      in {daysAway}d
    </span>
  );
}

export function HolidayList({ holidays }: { holidays: UpcomingHolidayItem[] }) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <span className="text-[13px] font-medium text-muted">
          Upcoming Holidays ({holidays.length})
        </span>
        <span className="text-xs text-muted">Auto-disappears after date</span>
      </div>

      {holidays.length === 0 ? (
        <div className="py-5 text-center text-muted text-[13px]">
          <CalendarDays size={18} className="mx-auto mb-1.5 text-muted" />
          <p className="text-[13px] m-0">No upcoming holidays remaining this year.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2 max-h-48 overflow-y-auto no-scrollbar pr-0.5">
          {holidays.slice(0, HOLIDAY_UPCOMING_LIMIT).map((holiday) => (
            <div
              key={holiday.id}
              className="p-2.5 rounded-[10px] bg-background hover:bg-surface-hover border border-border-subtle transition-colors duration-150 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-2 h-2 rounded-full bg-warning shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate m-0">
                    {holiday.name}
                  </p>
                  <p className="text-xs text-muted truncate m-0 mt-0.5">
                    {formatHolidayDate(holiday.holiday_date)}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <HolidayDayBadge daysAway={holiday.days_away} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
