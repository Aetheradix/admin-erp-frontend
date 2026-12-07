import { Skeleton, Spin } from 'antd';
import { cn } from '@/utils/cn';

export interface LoadingStateProps {
  className?: string;
  label?: string;
  variant?: 'spinner' | 'skeleton';
  rows?: number;
  skeletonClassName?: string;
}

export function LoadingState({
  className,
  label = 'Loading',
  variant = 'spinner',
  rows = 3,
  skeletonClassName,
}: LoadingStateProps) {
  if (variant === 'skeleton') {
    return (
      <div role="status" aria-live="polite" aria-label={label} className={cn('erp-loading-state', className)}>
        <Skeleton
          active
          title={{ width: '24%' }}
          paragraph={{ rows, width: Array.from({ length: rows }, () => '100%') }}
          className={cn('rounded-md', skeletonClassName)}
        />
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn('erp-loading-state flex min-h-40 items-center justify-center', className)}>
      <Spin size="default" tip={label} />
    </div>
  );
}
