import { Button, DatePicker, Select, Space, Typography } from 'antd';
import dayjs from 'dayjs';
import { X } from 'lucide-react';
import { DATE_RANGE_PRESETS } from '../constants';
import type { DateRangePreset } from '../types';

interface ExpenseReportCenterProps {
  recordCount: number;
  datePreset: DateRangePreset;
  onPresetChange: (preset: DateRangePreset) => void;
  customStartDate: string;
  customEndDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onClearCustomDates: () => void;
}

export function ExpenseReportCenter({
  recordCount,
  datePreset,
  onPresetChange,
  customStartDate,
  customEndDate,
  onStartDateChange,
  onEndDateChange,
  onClearCustomDates,
}: ExpenseReportCenterProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Space wrap size={8}>
        <Typography.Text className="text-xs text-muted">Period</Typography.Text>
        <Select
          value={datePreset}
          aria-label="Filter expenses by date range"
          className="min-w-40"
          options={DATE_RANGE_PRESETS.map((preset) => ({ label: preset.label, value: preset.id }))}
          onChange={(value) => onPresetChange(value as DateRangePreset)}
        />
        {datePreset === 'custom' && (
          <>
            <DatePicker
              aria-label="Start date"
              placeholder="Start date"
              value={customStartDate ? dayjs(customStartDate) : null}
              onChange={(date) => onStartDateChange(date?.format('YYYY-MM-DD') || '')}
            />
            <DatePicker
              aria-label="End date"
              placeholder="End date"
              value={customEndDate ? dayjs(customEndDate) : null}
              disabledDate={(date) => Boolean(customStartDate && date.isBefore(dayjs(customStartDate), 'day'))}
              onChange={(date) => onEndDateChange(date?.format('YYYY-MM-DD') || '')}
            />
            {(customStartDate || customEndDate) && (
              <Button size="small" type="text" icon={<X size={13} />} onClick={onClearCustomDates}>
                Clear dates
              </Button>
            )}
          </>
        )}
      </Space>
      <Typography.Text className="text-xs tabular-nums text-muted" aria-live="polite">
        {recordCount} {recordCount === 1 ? 'claim' : 'claims'}
      </Typography.Text>
    </div>
  );
}
