import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Clock3, Flame, House, TrendingUp, UserCheck, UserRoundX } from 'lucide-react';
import { useGetAttendanceHeatmapQuery } from '../../../api/dashboardSlice';
import type { HeatmapCell } from '@/types/dashboard';
import { cn } from '@/utils/cn';
import {
  DASHBOARD_CARD_CLASS,
  DASHBOARD_CARD_SKELETON_CLASS,
} from '../constants';
import type { HeatmapHoverState } from '../types';
import { buildMonthHeaders, buildWeekColumns, sumWorkingHours } from '../utils/heatmap';
import { HeatmapGrid } from './heatmap/HeatmapGrid';
import { HeatmapLegend } from './heatmap/HeatmapLegend';
import { HeatmapTooltip } from './heatmap/HeatmapTooltip';

export function CompactAttendanceHeatmap() {
  const navigate = useNavigate();
  const [rangeMonths, setRangeMonths] = useState<3 | 6 | 12>(6);
  const [hoveredCell, setHoveredCell] = useState<HeatmapHoverState | null>(null);

  const monthsBack = rangeMonths - 1;
  const { data: heatmapData, isLoading, isFetching, isError, refetch } =
    useGetAttendanceHeatmapQuery(monthsBack, { refetchOnMountOrArgChange: true });
  const cells = heatmapData?.cells;

  const totalLoggedHours = useMemo(() => sumWorkingHours(cells), [cells]);
  const weekColumns = useMemo(() => buildWeekColumns(cells), [cells]);
  const monthHeaders = useMemo(() => buildMonthHeaders(weekColumns), [weekColumns]);

  const handleCellClick = (cell: HeatmapCell) => {
    if (cell.day === 0 || cell.status === 'future') return;
    navigate(`/checkin?date=${cell.date}`);
  };

  if (isLoading) {
    return (
      <div className={DASHBOARD_CARD_SKELETON_CLASS}>
        <div className="h-4 w-40 bg-surface-subtle rounded mb-3" />
        <div className="h-24 bg-surface-subtle rounded" />
      </div>
    );
  }

  return (
    <div className={cn(DASHBOARD_CARD_CLASS, 'relative p-5')}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-bold text-foreground tracking-tight flex items-center gap-2">
            <TrendingUp size={17} className="text-primary" /> Attendance activity
          </h2>
          <p className="text-xs text-muted mt-1">Daily presence, work mode and attendance patterns</p>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-3">
          <div role="group" aria-label="Heatmap date range" className="inline-flex rounded-lg bg-surface-subtle p-1">
            {[3, 6, 12].map((range) => (
              <button key={range} type="button" aria-pressed={rangeMonths === range}
                onClick={() => setRangeMonths(range as 3 | 6 | 12)}
                className={cn('px-3 py-1.5 rounded-md text-xs font-semibold transition-colors', rangeMonths === range ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-foreground')}>
                {range === 12 ? '1Y' : `${range}M`}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => navigate('/checkin')}
            className="flex items-center gap-1 text-[10px] font-bold text-muted hover:text-primary transition-colors cursor-pointer">
            <span>Details</span>
            <ArrowUpRight size={11} />
          </button>
        </div>
      </div>

      <div className="-mt-3 mb-3 flex items-center justify-between text-[11px] text-muted">
        <span>{heatmapData ? `${heatmapData.range.startDate} – ${heatmapData.range.endDate}` : `Last ${rangeMonths} months`}</span>
        {isFetching && <span role="status" className="text-primary">Updating range…</span>}
      </div>

      {isError ? (
        <div className="rounded-xl border border-border-subtle bg-surface-subtle/40 px-4 py-6 text-center">
          <p className="text-sm font-semibold text-foreground">Attendance activity couldn’t load</p>
          <button type="button" onClick={() => void refetch()} className="mt-2 text-xs font-semibold text-primary hover:underline">Try again</button>
        </div>
      ) : null}

      {heatmapData && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mb-5">
          <SummaryMetric icon={Clock3} label="Worked hours" value={`${totalLoggedHours.toFixed(1)}h`} />
          <SummaryMetric icon={UserCheck} label="Present days" value={heatmapData.summary.totalPresent} />
          <SummaryMetric icon={House} label="WFH days" value={heatmapData.summary.totalWfh} />
          <SummaryMetric icon={Flame} label="Late arrivals" value={heatmapData.summary.totalLate} />
          <SummaryMetric icon={CalendarDays} label="Leave days" value={heatmapData.summary.totalLeave} />
          <SummaryMetric icon={UserRoundX} label="Absent days" value={heatmapData.summary.totalAbsent} />
        </div>
      )}

      {!isError && cells?.length ? <HeatmapGrid
        weeks={weekColumns}
        monthHeaders={monthHeaders}
        onCellClick={handleCellClick}
        onHover={setHoveredCell}
      /> : !isError && <div className="py-8 text-center text-sm text-muted">No attendance activity in this range.</div>}

      {hoveredCell && <HeatmapTooltip hovered={hoveredCell} />}

      <HeatmapLegend />
      {heatmapData && (
        <div className="mt-3 pt-3 border-t border-border-subtle/60 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
          <span>Current streak: <strong className="text-foreground">{heatmapData.streaks.currentStreak} days</strong></span>
          <span>Longest streak: <strong className="text-foreground">{heatmapData.streaks.longestStreak} days</strong></span>
        </div>
      )}
    </div>
  );
}

function SummaryMetric({ icon: Icon, label, value }: { icon: typeof Clock3; label: string; value: string | number }) {
  return <div className="min-w-0 rounded-lg bg-surface-subtle/60 px-3 py-2.5">
    <div className="flex items-center gap-1.5 text-[11px] text-muted"><Icon size={13} /><span className="truncate">{label}</span></div>
    <div className="mt-1 text-lg leading-none font-bold text-foreground">{value}</div>
  </div>;
}
