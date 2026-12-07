import { Button, Input, Select, Space } from 'antd';
import { Search, X } from 'lucide-react';
import { EXPENSE_ALL, EXPENSE_CATEGORIES, EXPENSE_STATUSES } from '../constants';

interface ExpenseFiltersBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  status: string;
  onStatusChange: (value: string) => void;
  onReset: () => void;
}

export function ExpenseFiltersBar({
  searchQuery,
  onSearchChange,
  category,
  onCategoryChange,
  status,
  onStatusChange,
  onReset,
}: ExpenseFiltersBarProps) {
  const hasFilters = Boolean(searchQuery || category !== EXPENSE_ALL || status !== EXPENSE_ALL);

  return (
    <div className="erp-toolbar flex flex-wrap items-center justify-between gap-2 border-y border-border-subtle py-2">
      <Space wrap size={8} className="min-w-0 flex-1">
        <Input
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search claims, people, or vendors"
          prefix={<Search size={14} className="text-muted" />}
          allowClear
          aria-label="Search expense claims"
          className="w-full min-w-56 sm:max-w-80"
        />
        <Select
          value={category}
          aria-label="Filter by expense category"
          className="min-w-36"
          options={EXPENSE_CATEGORIES.map((option) => ({ label: option, value: option }))}
          onChange={onCategoryChange}
        />
        <Select
          value={status}
          aria-label="Filter by expense status"
          className="min-w-32"
          options={EXPENSE_STATUSES.map((option) => ({ label: option, value: option }))}
          onChange={onStatusChange}
        />
      </Space>
      {hasFilters && (
        <Button type="text" size="small" icon={<X size={14} />} onClick={onReset}>
          Clear filters
        </Button>
      )}
    </div>
  );
}
