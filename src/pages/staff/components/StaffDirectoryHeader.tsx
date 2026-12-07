import { Typography } from 'antd';

interface StaffDirectoryHeaderProps {
  count: number;
  department: string;
}

export function StaffDirectoryHeader({ count, department }: StaffDirectoryHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-3 pt-1">
      <Typography.Text strong className="text-sm text-foreground">
        {count} {count === 1 ? 'person' : 'people'}
      </Typography.Text>
      <Typography.Text className="text-xs text-muted">
        {department === 'All' ? 'Across all departments' : department}
      </Typography.Text>
    </div>
  );
}
