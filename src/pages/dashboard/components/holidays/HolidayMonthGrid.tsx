import { Tooltip } from 'antd';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buildDayKey } from '@/shared/utils/calendar';
import { cn } from '@/utils/cn';
import { HOLIDAY_MONTH_NAMES, HOLIDAY_WEEKDAY_LABELS } from '../../constants';
import type { HolidayCalendarState } from '../../hooks/useHolidayCalendar';

export function HolidayMonthGrid({ calendar }: { calendar: HolidayCalendarState }) {
  const {
    year,
    month,
    leadingBlanks,
    daysInMonth,
    holidaysByDate,
    todayKey,
    isCurrentMonth,
    goToPrevMonth,
    goToNextMonth,
    resetToToday,
  } = calendar;

  return (
    <div className="bg-background rounded-[12px] p-3 border border-border-subtle mb-3.5">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">
            {HOLIDAY_MONTH_NAMES[month]} {year}
          </span>
          {!isCurrentMonth && (
            <button
              type="button"
              onClick={resetToToday}
              className="text-xs font-medium text-primary hover:underline cursor-pointer">
              Today
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={goToPrevMonth}
            aria-label="Previous month"
            className="w-7 h-7 rounded-[8px] bg-surface-elevated border border-border-subtle flex items-center justify-center text-muted hover:text-foreground hover:bg-surface-hover hover:border-border-strong cursor-pointer transition-colors duration-150">
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            onClick={goToNextMonth}
            aria-label="Next month"
            className="w-7 h-7 rounded-[8px] bg-surface-elevated border border-border-subtle flex items-center justify-center text-muted hover:text-foreground hover:bg-surface-hover hover:border-border-strong cursor-pointer transition-colors duration-150">
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
        {HOLIDAY_WEEKDAY_LABELS.map((weekday) => (
          <span key={weekday} className="text-xs font-medium text-muted">
            {weekday}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: leadingBlanks }).map((_, index) => (
          <div key={`empty-${index}`} className="h-8" />
        ))}

        {Array.from({ length: daysInMonth }).map((_, index) => {
          const dayNum = index + 1;
          const dateStr = buildDayKey(year, month, dayNum);
          const holiday = holidaysByDate.get(dateStr);
          const isToday = dateStr === todayKey;

          const cellNode = (
            <div
              className={cn(
                'w-8 h-8 rounded-[8px] flex items-center justify-center text-[13px] font-medium transition-colors duration-150',
                holiday
                  ? 'bg-warning text-slate-950 font-semibold cursor-pointer'
                  : isToday
                    ? 'border border-primary bg-primary-soft text-primary font-semibold'
                    : 'text-foreground hover:bg-surface-hover'
              )}>
              {dayNum}
            </div>
          );

          return (
            <div key={`day-${dayNum}`} className="flex items-center justify-center">
              {holiday ? (
                <Tooltip
                  title={`${holiday.name} (${holiday.holiday_type || 'Holiday'})`}
                  trigger={['hover', 'click']}
                  mouseEnterDelay={0.2}>
                  {cellNode}
                </Tooltip>
              ) : (
                cellNode
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
