import type { ReactNode } from 'react';
import { Alert, Button } from 'antd';
import { RotateCcw } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface ErrorStateProps {
  message?: ReactNode;
  className?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({
  message = 'Something went wrong. Please try again.',
  className,
  onRetry,
  retryLabel = 'Retry',
}: ErrorStateProps) {
  return (
    <div className={cn('erp-error-state', className)}>
      <Alert
        role="alert"
        showIcon
        type="error"
        message={message}
        action={
          onRetry ? (
            <Button size="small" icon={<RotateCcw size={13} />} onClick={onRetry}>
              {retryLabel}
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}
