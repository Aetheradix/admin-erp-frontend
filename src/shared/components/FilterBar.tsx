import { Fragment, type ReactNode } from 'react';
import { Input, Select, Segmented, Space, Tooltip, Typography } from 'antd';
import { Search } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { FilterConfig } from '../types/filters';

export interface FilterBarProps {
  filters: readonly FilterConfig[];
  className?: string;
}

function renderFilter(filter: FilterConfig): ReactNode {
  switch (filter.kind) {
    case 'search':
      return (
        <Input
          allowClear={filter.clearable !== false}
          value={filter.value}
          onChange={(event) => filter.onChange(event.target.value)}
          placeholder={filter.placeholder || 'Search'}
          prefix={<Search size={15} className="text-muted" />}
          aria-label={filter.ariaLabel || filter.placeholder || 'Search records'}
          className={cn('w-full min-w-52 max-w-sm', filter.className, filter.inputClassName)}
        />
      );
    case 'tabs':
      return (
        <Segmented
          options={filter.items.map((item) => ({ label: item, value: item }))}
          value={filter.value}
          onChange={(value) => filter.onChange(String(value))}
          className={filter.tabsClassName}
        />
      );
    case 'segmented':
      return (
        <Segmented
          aria-label={filter.ariaLabel}
          options={filter.items.map((item) => ({ label: item, value: item }))}
          value={filter.value}
          onChange={(value) => filter.onChange(String(value))}
          className={filter.className}
        />
      );
    case 'viewToggle':
      return (
        <Segmented
          aria-label={filter.ariaLabel}
          options={filter.options.map((option) => ({
            label: <Tooltip title={option.label}>{option.icon}</Tooltip>,
            value: option.value,
          }))}
          value={filter.value}
          onChange={(value) => filter.onChange(value as typeof filter.value)}
          className={filter.className}
        />
      );
    case 'select':
      return (
        <Select
          aria-label={filter.ariaLabel || filter.placeholder || 'Filter records'}
          value={filter.value}
          placeholder={filter.placeholder || 'All'}
          className={cn('min-w-36', filter.className)}
          options={filter.options.map((option) => ({ label: option.label, value: option.value }))}
          onChange={(value) => filter.onChange(String(value ?? ''))}
        />
      );
    case 'count':
      return (
        <Typography.Text className={cn('text-xs text-muted', filter.className)}>
          {filter.label}
        </Typography.Text>
      );
    case 'custom':
      return filter.node;
  }
}

export function FilterBar({ filters, className }: FilterBarProps) {
  return (
    <Space wrap size={[8, 8]} className={cn('erp-filter-bar w-full', className)}>
      {filters.map((filter, index) => (
        <Fragment key={`${filter.kind}-${index}`}>{renderFilter(filter)}</Fragment>
      ))}
    </Space>
  );
}
