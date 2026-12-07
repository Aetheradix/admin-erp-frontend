import { Button, Dropdown, Tooltip } from 'antd';
import { Download, FileText, Plus, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/ui/composed/PageHeader';

interface ExpensePageHeaderProps {
  isFetching: boolean;
  onRefresh: () => void;
  onExportPdf: () => void;
  onExportCsv: () => void;
  onNewExpense: () => void;
}

export function ExpensePageHeader({
  isFetching,
  onRefresh,
  onExportPdf,
  onExportCsv,
  onNewExpense,
}: ExpensePageHeaderProps) {
  return (
    <PageHeader
      title="Expenses"
      description="Review claims, move approvals forward, and track reimbursements."
      actions={
        <>
          <Tooltip title="Refresh claims">
            <Button
              type="default"
              icon={<RefreshCw size={15} />}
              loading={isFetching}
              onClick={onRefresh}
              aria-label="Refresh expense claims"
            />
          </Tooltip>
          <Dropdown
            trigger={['click']}
            menu={{
              items: [
                {
                  key: 'pdf',
                  icon: <FileText size={15} />,
                  label: 'Download PDF report',
                  onClick: onExportPdf,
                },
                {
                  key: 'csv',
                  icon: <Download size={15} />,
                  label: 'Export CSV',
                  onClick: onExportCsv,
                },
              ],
            }}>
            <Button icon={<Download size={15} />}>Export</Button>
          </Dropdown>
          <Button type="primary" icon={<Plus size={16} />} onClick={onNewExpense}>
            New expense
          </Button>
        </>
      }
    />
  );
}
