import { Alert, Button } from 'antd';
import type { DashboardSummaryData } from '@/types/dashboard';
import { KPI_COUNT, KPI_GRID_CLASS } from '../constants';
import { buildKpiItems } from '../utils/dashboardKpis';
import { KpiCard } from './kpi/KpiCard';

interface CompactKpiRowProps {
  data: DashboardSummaryData | null;
  isLoading: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

function KpiRowSkeleton() {
  return (
    <div className={KPI_GRID_CLASS}>
      {Array.from({ length: KPI_COUNT }).map((_, index) => (
        <div
          key={index}
          className="h-[78px] rounded-[12px] bg-surface-elevated border border-border-subtle p-4 animate-pulse flex flex-col justify-between">
          <div className="h-3.5 w-20 bg-surface-hover rounded" />
          <div className="h-5 w-24 bg-surface-hover rounded mt-1" />
        </div>
      ))}
    </div>
  );
}

export function CompactKpiRow({ data, isLoading, isError, onRetry }: CompactKpiRowProps) {
  if (isLoading && !data) return <KpiRowSkeleton />;

  if ((isError || !data) && !isLoading) {
    return (
      <Alert
        type="warning"
        showIcon
        message="Unable to load live organization KPI metrics."
        action={
          onRetry ? (
            <Button size="small" onClick={onRetry}>
              Retry
            </Button>
          ) : undefined
        }
        className="rounded-[12px]"
      />
    );
  }

  if (!data) return <KpiRowSkeleton />;

  return (
    <div className={KPI_GRID_CLASS}>
      {buildKpiItems(data).map((kpi) => (
        <KpiCard key={kpi.id} kpi={kpi} />
      ))}
    </div>
  );
}
