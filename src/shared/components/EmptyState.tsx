import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Empty, Typography } from 'antd';
import { cn } from '@/utils/cn';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  message: ReactNode;
  variant?: 'card' | 'ghost';
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  message,
  variant = 'card',
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'erp-empty-state flex min-h-40 flex-col items-center justify-center gap-2 px-5 py-8 text-center',
        variant === 'card' && 'rounded-lg border border-dashed border-border-subtle bg-surface-subtle/40',
        className
      )}>
      <Empty
        image={<Icon size={26} strokeWidth={1.6} className="text-muted/70" aria-hidden="true" />}
        imageStyle={{ height: 30, marginBottom: 8 }}
        description={
          <div className="max-w-md">
            <Typography.Text strong className="block text-[13px] text-foreground">
              {title}
            </Typography.Text>
            <Typography.Paragraph className="!mb-0 !mt-1 !text-xs !text-muted">
              {message}
            </Typography.Paragraph>
          </div>
        }>
        {action && <div className="mt-2">{action}</div>}
      </Empty>
    </div>
  );
}
