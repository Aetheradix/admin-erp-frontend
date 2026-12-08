import type { KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/utils/cn';
import type { DashboardKpiItem } from '../../types';

export function KpiCard({ kpi }: { kpi: DashboardKpiItem }) {
  const navigate = useNavigate();
  const Icon = kpi.icon;

  const open = () => navigate(kpi.to);
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={handleKeyDown}
      className="erp-card-interactive p-4 flex flex-col justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-muted truncate">{kpi.label}</span>
        <Icon size={15} className="text-muted shrink-0" />
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <span className="text-lg sm:text-xl font-semibold text-foreground tracking-tight truncate tabular-nums">
          {kpi.value}
        </span>
        <span
          className={cn(
            'text-xs font-medium px-2 py-0.5 rounded-[6px] shrink-0',
            kpi.badgeColor
          )}>
          {kpi.subtext}
        </span>
      </div>
    </div>
  );
}
