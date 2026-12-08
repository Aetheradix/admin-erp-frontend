import type { KeyboardEvent, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface ContentCardProps {
  media?: ReactNode;
  badges?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  meta?: ReactNode;
  footer?: ReactNode;
  actions?: ReactNode;
  onClick?: () => void;
  className?: string;
  bodyClassName?: string;
}

export function ContentCard({
  media,
  badges,
  title,
  subtitle,
  meta,
  footer,
  actions,
  onClick,
  className,
  bodyClassName,
}: ContentCardProps) {
  const isInteractive = Boolean(onClick);

  return (
    <div
      {...(isInteractive
        ? {
            role: 'button',
            tabIndex: 0,
            onClick,
            onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onClick?.();
              }
            },
          }
        : {})}
      className={cn(
        isInteractive ? 'erp-card-interactive' : 'erp-card',
        'overflow-hidden flex flex-col',
        isInteractive && 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        className
      )}>
      {media && (
        <div className="relative">
          {media}
          {badges && <div className="absolute top-3 left-3 flex flex-wrap gap-2">{badges}</div>}
          {actions && <div className="absolute top-3 right-3 flex gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn('p-5 sm:p-6 flex flex-col gap-3 flex-1', bodyClassName)}>
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-foreground truncate m-0">{title}</h3>
          {subtitle && <p className="text-[13px] text-muted mt-1 mb-0">{subtitle}</p>}
        </div>
        {meta}
        {footer && <div className="mt-auto pt-2">{footer}</div>}
      </div>
    </div>
  );
}
