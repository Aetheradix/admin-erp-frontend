import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight, TrendingUp } from 'lucide-react';
import { useGetAttendanceHeatmapQuery } from '@/store/api/dashboardSlice';
import type { HeatmapCell } from '@/types/dashboard';
import { cn } from '@/utils/cn';
import {
  DASHBOARD_CARD_CLASS,
  DASHBOARD_CARD_SKELETON_CLASS,
  HEATMAP_MONTHS_BACK_DEFAULT,
  HEATMAP_MONTHS_BACK_MAX,
  HEATMAP_MONTHS_BACK_MIN,
} from '../constants';
import type { HeatmapHoverState } from '../types';
import { buildMonthHeaders, buildWeekColumns, sumWorkingHours } from '../utils/heatmap';
import { HeatmapGrid } from './heatmap/HeatmapGrid';
import { HeatmapLegend } from './heatmap/HeatmapLegend';
import { HeatmapTooltip } from './heatmap/HeatmapTooltip';

export function CompactAttendanceHeatmap() {
  const navigate = useNavigate();
  const [monthsBack, setMonthsBack] = useState<number>(HEATMAP_MONTHS_BACK_DEFAULT);
  const [hoveredCell, setHoveredCell] = useState<HeatmapHoverState | null>(null);

  const { data: heatmapData, isLoading } = useGetAttendanceHeatmapQuery(monthsBack);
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
    <div className={cn(DASHBOARD_CARD_CLASS, 'relative')}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-semibold text-foreground flex items-center gap-2">
            <TrendingUp size={15} className="text-primary" />
            Attendance Activity Heatmap
          </span>
          <span className="text-[13px] text-muted">
            ·{' '}
            {totalLoggedHours > 0 ? `${Math.round(totalLoggedHours)} hrs logged` : 'Daily presence'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-[13px] text-muted">
            <button
              type="button"
              onClick={() => setMonthsBack((prev) => Math.min(HEATMAP_MONTHS_BACK_MAX, prev + 1))}
              disabled={monthsBack >= HEATMAP_MONTHS_BACK_MAX}
              className="w-7 h-7 rounded-[8px] flex items-center justify-center hover:bg-surface-hover hover:text-foreground disabled:opacity-30 cursor-pointer transition-colors duration-150"
              title="Expand range"
              aria-label="Expand range">
              <ChevronLeft size={14} />
            </button>
            <span className="font-medium text-foreground min-w-7 text-center">
              {monthsBack + 1}M
            </span>
            <button
              type="button"
              onClick={() => setMonthsBack((prev) => Math.max(HEATMAP_MONTHS_BACK_MIN, prev - 1))}
              disabled={monthsBack <= HEATMAP_MONTHS_BACK_MIN}
              className="w-7 h-7 rounded-[8px] flex items-center justify-center hover:bg-surface-hover hover:text-foreground disabled:opacity-30 cursor-pointer transition-colors duration-150"
              title="Shrink range"
              aria-label="Shrink range">
              <ChevronRight size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('/checkin')}
            className="flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[13px] font-medium text-muted hover:text-foreground hover:bg-surface-hover transition-colors duration-150 cursor-pointer">
            <span>Details</span>
            <ArrowUpRight size={13} />
          </button>
        </div>
      </div>

      <HeatmapGrid
        weeks={weekColumns}
        monthHeaders={monthHeaders}
        onCellClick={handleCellClick}
        onHover={setHoveredCell}
      />

      {hoveredCell && <HeatmapTooltip hovered={hoveredCell} />}

      <HeatmapLegend />
    </div>
  );
}
