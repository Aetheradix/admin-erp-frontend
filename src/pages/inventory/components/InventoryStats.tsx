import { Skeleton, Progress, Statistic, Typography } from 'antd';
import {
  Package,
  CheckCircle2,
  CalendarCheck,
  UserCheck,
  Wrench,
  Sparkles,
} from 'lucide-react';
import type { InventoryStats as InventoryStatsType } from '@/types/inventory';

interface InventoryStatsProps {
  stats?: InventoryStatsType | null;
  isLoading?: boolean;
  onSelectCategory?: (category: string) => void;
  selectedCategory?: string;
}

export const InventoryStats = ({ stats, isLoading }: InventoryStatsProps) => {
  if (isLoading || !stats) {
    return <Skeleton active title={false} paragraph={{ rows: 2, width: '100%' }} />;
  }

  const entries = [
    {
      label: 'Assets',
      value: stats.totalItems,
      icon: Package,
      note: `${stats.totalQuantity} units · ${Number(stats.totalValuation).toLocaleString()} total value`,
    },
    { label: 'Available', value: stats.availableItems, icon: CheckCircle2 },
    { label: 'Bookable', value: stats.bookableItems, icon: Sparkles },
    { label: 'Reserved', value: stats.bookedItems, icon: CalendarCheck },
    { label: 'Assigned', value: stats.assignedItems, icon: UserCheck },
    {
      label: 'In maintenance',
      value: stats.maintenanceItems,
      icon: Wrench,
      note: stats.retiredItems > 0 ? `${stats.retiredItems} retired` : undefined,
    },
  ];

  return (
    <section aria-label="Inventory overview" className="erp-stat-grid grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
      {entries.map(({ label, value, icon: Icon, note }) => (
        <div key={label} className="erp-stat-cell min-w-0 px-3 py-2.5">
          <Typography.Text className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-muted">
            <Icon size={13} className="text-primary" aria-hidden="true" />
            {label}
          </Typography.Text>
          <Statistic
            value={value}
            valueStyle={{ fontSize: 20, lineHeight: 1.25, fontWeight: 650, color: 'var(--foreground)' }}
          />
          {note && <Typography.Text className="block truncate text-[10px] text-muted">{note}</Typography.Text>}
        </div>
      ))}
      <div className="col-span-2 flex items-center gap-3 border-t border-border-subtle bg-surface-elevated px-3 py-2.5 md:col-span-3 xl:col-span-6">
        <div className="min-w-24">
          <Typography.Text className="block text-[11px] text-muted">Resource utilization</Typography.Text>
          <Typography.Text strong className="tabular-nums">{stats.utilizationRate}%</Typography.Text>
        </div>
        <Progress
          percent={Math.max(0, Math.min(100, stats.utilizationRate))}
          showInfo={false}
          size="small"
          className="max-w-sm flex-1"
          aria-label={`Resource utilization ${stats.utilizationRate}%`}
        />
        <Typography.Text className="hidden text-xs text-muted sm:inline">
          {stats.assignedItems + stats.bookedItems} of {Math.max(0, stats.totalItems - stats.retiredItems)} active
        </Typography.Text>
      </div>
    </section>
  );
};
