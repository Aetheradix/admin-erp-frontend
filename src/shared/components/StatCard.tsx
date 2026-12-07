import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Statistic, Typography } from 'antd';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '@/utils/cn';

export type StatTone = 'primary' | 'success' | 'warning' | 'error' | 'info';

export interface StatTrend {
  direction: 'up' | 'down';
  label: string;
}

const TONE_COLOR: Record<StatTone, string> = {
  primary: 'var(--primary)',
  success: 'var(--success)',
  warning: 'var(--warning)',
  error: 'var(--error)',
  info: 'var(--info)',
};

export interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: StatTone;
  className?: string;
  subtext?: ReactNode;
  badge?: ReactNode;
  trend?: StatTrend;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
  className,
  subtext,
  badge,
  trend,
}: StatCardProps) {
  return (
    <section className={cn('erp-stat-cell min-w-0 px-3 py-2.5', className)}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <Typography.Text className="flex min-w-0 items-center gap-1.5 truncate text-[11px] font-medium text-muted">
          <Icon size={13} style={{ color: TONE_COLOR[tone] }} aria-hidden="true" />
          <span className="truncate">{label}</span>
        </Typography.Text>
        {badge && <span className="shrink-0">{badge}</span>}
      </div>
      <Statistic
        value={0}
        formatter={() => <span>{value}</span>}
        valueStyle={{ fontSize: 21, lineHeight: 1.25, fontWeight: 650, color: 'var(--foreground)' }}
      />
      {(subtext || trend) && (
        <div className="mt-1 flex flex-wrap items-center gap-x-1 text-[11px] text-muted">
          {subtext}
          {trend && (
            <span
              className={cn(
                'inline-flex items-center gap-1',
                trend.direction === 'up' ? 'text-success' : 'text-error'
              )}>
              {trend.direction === 'up' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {trend.label}
            </span>
          )}
        </div>
      )}
    </section>
  );
}
