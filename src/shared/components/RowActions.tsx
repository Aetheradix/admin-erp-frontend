import { Button, Dropdown, Space, Tooltip } from 'antd';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { RowAction } from '../types/table';

export interface RowActionsProps<T> {
  row: T;
  actions: readonly RowAction<T>[];
  className?: string;
  buttonClassName?: (action: RowAction<T>) => string | undefined;
}

export function RowActions<T>({ row, actions, className, buttonClassName }: RowActionsProps<T>) {
  const available = actions.filter((action) => !action.hidden?.(row));
  const inlineActions = available.length > 4 ? available.slice(0, 3) : available;
  const overflowActions = available.length > 4 ? available.slice(3) : [];

  return (
    <Space size={2} className={cn('justify-end', className)}>
      {inlineActions.map((action) => {
        const disabled = typeof action.disabled === 'function' ? action.disabled(row) : action.disabled;
        return (
          <Tooltip key={action.key} title={action.label}>
            <Button
              type="text"
              size="small"
              danger={action.danger}
              disabled={disabled}
              aria-label={action.label}
              icon={action.icon}
              onClick={(event) => {
                event.stopPropagation();
                action.onClick(row);
              }}
              className={cn('!h-7 !w-7 !min-w-7 !px-0 !text-muted hover:!text-foreground', buttonClassName?.(action))}
            />
          </Tooltip>
        );
      })}
      {overflowActions.length > 0 && (
        <Dropdown
          trigger={['click']}
          menu={{
            items: overflowActions.map((action) => ({
              key: action.key,
              label: action.label,
              icon: action.icon,
              danger: action.danger,
              disabled: typeof action.disabled === 'function' ? action.disabled(row) : action.disabled,
              onClick: () => action.onClick(row),
            })),
          }}>
          <Button
            type="text"
            size="small"
            aria-label="More row actions"
            icon={<MoreHorizontal size={16} />}
            className="!h-7 !w-7 !min-w-7 !px-0 !text-muted"
            onClick={(event) => event.stopPropagation()}
          />
        </Dropdown>
      )}
    </Space>
  );
}
