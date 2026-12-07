import { Alert, Button, Empty, Skeleton, Table } from 'antd';
import { RotateCcw } from 'lucide-react';
import type { ExpenseRecord } from '@/store/api/expenseSlice';
import { createExpenseColumns, type ExpenseTableActions } from './columns';

interface ExpenseTableProps extends ExpenseTableActions {
  expenses: ExpenseRecord[];
  isLoading: boolean;
  isError: boolean;
  onRefetch: () => void;
}

export function ExpenseTable({
  expenses,
  isLoading,
  isError,
  onRefetch,
  ...actions
}: ExpenseTableProps) {
  if (isLoading) {
    return (
      <div className="rounded-lg border border-border-subtle bg-surface-elevated p-4">
        <Skeleton active title={false} paragraph={{ rows: 6, width: '100%' }} />
      </div>
    );
  }

  if (isError) {
    return (
      <Alert
        type="error"
        showIcon
        message="Couldn’t load expense claims"
        description="Check your connection and retry. Your filters will stay in place."
        action={
          <Button size="small" icon={<RotateCcw size={13} />} onClick={onRefetch}>
            Retry
          </Button>
        }
      />
    );
  }

  if (expenses.length === 0) {
    return (
      <div className="rounded-lg border border-border-subtle bg-surface-elevated py-6">
        <Empty description="No claims match these filters. Clear a filter or change the period." />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border-subtle bg-surface-elevated">
      <Table<ExpenseRecord>
        columns={createExpenseColumns(actions)}
        dataSource={expenses}
        rowKey="id"
        pagination={{ pageSize: 20, showSizeChanger: true, pageSizeOptions: ['10', '20', '50', '100'] }}
        scroll={{ x: 'max-content' }}
      />
    </div>
  );
}
