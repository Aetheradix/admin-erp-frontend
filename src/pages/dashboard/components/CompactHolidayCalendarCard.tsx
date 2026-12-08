import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Sun } from 'lucide-react';
import { useGetUpcomingHolidaysQuery } from '@/store/api/leaveSlice';
import { DASHBOARD_CARD_CLASS, DASHBOARD_CARD_SKELETON_CLASS } from '../constants';
import { useHolidayCalendar } from '../hooks/useHolidayCalendar';
import { HolidayList } from './holidays/HolidayList';
import { HolidayMonthGrid } from './holidays/HolidayMonthGrid';

export function CompactHolidayCalendarCard() {
  const navigate = useNavigate();
  const { data, isLoading } = useGetUpcomingHolidaysQuery();

  const calendar = data?.calendar;
  const upcomingHolidays = data?.upcomingHolidays || [];
  const allHolidays = data?.allHolidays || [];
  const monthCalendar = useHolidayCalendar(allHolidays);

  if (isLoading) {
    return (
      <div className={DASHBOARD_CARD_SKELETON_CLASS}>
        <div className="h-4 w-32 bg-surface-subtle rounded mb-3" />
        <div className="h-32 bg-surface-subtle rounded" />
      </div>
    );
  }

  return (
    <div className={DASHBOARD_CARD_CLASS}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-[13px] font-medium text-muted flex items-center gap-1.5">
              <Sun size={13} className="text-warning" /> Holidays
            </span>
            {calendar && (
              <span className="text-[13px] text-muted truncate max-w-[150px]">
                · {calendar.name}
              </span>
            )}
          </div>
          <h3 className="text-[15px] font-semibold text-foreground m-0">Calendar &amp; Holidays</h3>
        </div>

        <button
          type="button"
          onClick={() => navigate('/calendar')}
          className="flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[13px] font-medium text-muted hover:text-foreground hover:bg-surface-hover transition-colors duration-150 cursor-pointer"
          title="Open Calendar">
          <span>All ({allHolidays.length})</span>
          <ArrowUpRight size={13} />
        </button>
      </div>

      <HolidayMonthGrid calendar={monthCalendar} />

      <HolidayList holidays={upcomingHolidays} />
    </div>
  );
}
