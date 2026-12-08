import React from 'react';
import { Breadcrumb, Button, Space, Tooltip, Typography } from 'antd';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { resolvePrimeIcon } from '@/utils/primeIcon';
import { cn } from '@/utils/cn';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  description?: string;
  actions?: React.ReactNode;
  primaryAction?: {
    label: string;
    onClick: () => void | Promise<void>;
    icon?: string;
    className?: string;
  };
  breadcrumbs?: Array<{ label: string; url?: string }>;
  back?: boolean;
  className?: string;
}

export const PageHeader = ({
  title,
  subtitle,
  description,
  actions,
  primaryAction,
  breadcrumbs,
  back,
  className,
}: PageHeaderProps) => {
  const navigate = useNavigate();

  return (
    <section className={cn('erp-page-header mb-5', className)}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumb
          className="mb-2 text-xs"
          items={breadcrumbs.map((item) => ({ title: item.label, href: item.url }))}
        />
      )}
      <div className="flex items-start justify-between gap-4 max-sm:flex-col">
        <div className="flex items-start gap-2 min-w-0">
          {back && (
            <Tooltip title="Go back" mouseEnterDelay={0.3}>
              <button
                type="button"
                onClick={() => navigate(-1)}
                aria-label="Go back"
                className="erp-icon-btn shrink-0">
                <ArrowLeft size={17} />
              </button>
            </Tooltip>
          )}
          <div className="min-w-0">
            <Typography.Title level={3} className="!m-0 !text-xl !font-semibold !leading-7">
              {title}
            </Typography.Title>
            {(description || subtitle) && (
              <Typography.Paragraph className="!mb-0 !mt-1 !max-w-3xl !text-[13px] !leading-5 !text-muted">
                {description || subtitle}
              </Typography.Paragraph>
            )}
          </div>
        </div>
        {(actions || primaryAction) && (
          <Space wrap size={8} className="shrink-0 max-sm:w-full max-sm:flex-wrap">
            {actions}
            {primaryAction && (
              <Button
                type="primary"
                icon={primaryAction.icon ? resolvePrimeIcon(primaryAction.icon) : undefined}
                onClick={() => void primaryAction.onClick()}
                className={primaryAction.className}>
                {primaryAction.label}
              </Button>
            )}
          </Space>
        )}
      </div>
    </section>
  );
};
