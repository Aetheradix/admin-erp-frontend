import { BadgeDollarSign, CircleCheck, Clock3, CreditCard, XCircle } from 'lucide-react';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { StatCardGrid } from '@/shared/components/StatCardGrid';
import type { CompanyExpenseStats } from '../types';

interface ExpenseStatsCardsProps {
  stats: CompanyExpenseStats;
}

export function ExpenseStatsCards({ stats }: ExpenseStatsCardsProps) {
  return (
    <StatCardGrid
      className="xl:grid-cols-5"
      items={[
        {
          label: 'Total submitted',
          value: formatCurrency(stats.totalExpenses),
          icon: BadgeDollarSign,
          tone: 'primary',
        },
        {
          label: 'Awaiting review',
          value: formatCurrency(stats.pendingAmount),
          icon: Clock3,
          tone: 'warning',
          subtext: `${stats.pendingCount} claims`,
        },
        {
          label: 'Approved',
          value: formatCurrency(stats.approvedAmount),
          icon: CircleCheck,
          tone: 'info',
          subtext: `${stats.approvedCount} claims`,
        },
        {
          label: 'Paid',
          value: formatCurrency(stats.paidAmount),
          icon: CreditCard,
          tone: 'success',
          subtext: `${stats.paidCount} claims`,
        },
        {
          label: 'Rejected',
          value: formatCurrency(stats.rejectedAmount),
          icon: XCircle,
          tone: 'error',
          subtext: `${stats.rejectedCount} claims`,
        },
      ]}
    />
  );
}
