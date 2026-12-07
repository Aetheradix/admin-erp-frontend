import type { KeyboardEvent, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Statistic, Typography } from 'antd';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '@/utils/cn';
import { StatCard, type StatTone, type StatTrend } from './StatCard';

const TONE_COLOR: Record<StatTone, string> = {
  primary: 'var(--primary)',
  success: 'var(--success)',
  warning: 'var(--warning)',
  error: 'var(--error)',
  info: 'var(--info)',
};

export interface StatCardItem {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: StatTone;
  colorClassName?: string;
  className?: string;
  onClick?: () => void;
  subtext?: ReactNode;
  badge?: ReactNode;
  trend?: StatTrend;
}

export interface StatCardGridProps {
  items: readonly StatCardItem[];
  variant?: 'stacked' | 'inline';
  className?: string;
}

export function StatCardGrid({ items, variant = 'inline', className }: StatCardGridProps) {
  return (
    <div className={cn('erp-stat-grid grid grid-cols-2 xl:grid-cols-4', className)}>
      {items.map((item) =>
        variant === 'stacked' ? (
          <StatCard key={item.label} {...item} />
        ) : (
          <InlineStatCard key={item.label} item={item} />
        )
      )}
    </div>
  );
}

function InlineStatCard({ item }: { item: StatCardItem }) {
  const Icon = item.icon;
  const isInteractive = Boolean(item.onClick);
  const toneColor = item.colorClassName ? undefined : TONE_COLOR[item.tone ?? 'primary'];

  return (
    <div
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      onClick={item.onClick}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        if (isInteractive && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          item.onClick?.();
        }
      }}
      className={cn(
        'erp-stat-cell min-w-0 px-3 py-2.5',
        isInteractive && 'cursor-pointer transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
        item.className
      )}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <Typography.Text className="flex min-w-0 items-center gap-1.5 truncate text-[11px] font-medium text-muted">
          <Icon
            size={13}
            className={item.colorClassName}
            style={toneColor ? { color: toneColor } : undefined}
            aria-hidden="true"
          />
          <span className="truncate">{item.label}</span>
        </Typography.Text>
        {item.badge}
      </div>
      <Statistic
        value={0}
        formatter={() => <span>{item.value}</span>}
        valueStyle={{ fontSize: 21, lineHeight: 1.25, fontWeight: 650, color: 'var(--foreground)' }}
      />
      {(item.subtext || item.trend) && (
        <div className="mt-1 flex flex-wrap items-center gap-x-1 text-[11px] text-muted">
          {item.subtext}
          {item.trend && (
            <span className={cn('inline-flex items-center gap-1', item.trend.direction === 'up' ? 'text-success' : 'text-error')}>
              {item.trend.direction === 'up' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {item.trend.label}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
