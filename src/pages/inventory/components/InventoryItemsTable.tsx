import { Avatar, Switch, Table, Typography, type TableColumnsType } from 'antd';
import {
  CalendarCheck,
  CheckCircle2,
  Eye,
  Edit3,
  Package,
  RotateCcw,
  Trash2,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { EmptyState, RowActions, StatusBadge } from '@/shared';
import type { RowAction } from '@/shared/types/table';
import { resolveImageUrl } from '@/utils/imageUrl';
import type { InventoryItem } from '@/types/inventory';

type MaintenanceMode = 'start' | 'complete';

interface InventoryItemsTableProps {
  items: InventoryItem[];
  totalItems: number;
  page: number;
  limit: number;
  isLoading: boolean;
  isFetching: boolean;
  isToggling: boolean;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onView: (item: InventoryItem) => void;
  onEdit: (item: InventoryItem) => void;
  onBook: (item: InventoryItem) => void;
  onAssign: (item: InventoryItem) => void;
  onUnassign: (item: InventoryItem) => void;
  onMaintenance: (item: InventoryItem, mode: MaintenanceMode) => void;
  onRetire: (item: InventoryItem) => void;
  onToggleBookable: (item: InventoryItem, nextChecked: boolean) => void;
}

export function InventoryItemsTable({
  items,
  totalItems,
  page,
  limit,
  isLoading,
  isFetching,
  isToggling,
  onPageChange,
  onLimitChange,
  onView,
  onEdit,
  onBook,
  onAssign,
  onUnassign,
  onMaintenance,
  onRetire,
  onToggleBookable,
}: InventoryItemsTableProps) {
  const getActions = (item: InventoryItem): RowAction<InventoryItem>[] => {
    const isAvailable = item.status === 'Available';
    const actions: RowAction<InventoryItem>[] = [
      { key: 'view', label: 'View asset details', icon: <Eye size={14} />, onClick: onView },
    ];

    if (isAvailable && item.is_bookable) {
      actions.push({ key: 'book', label: 'Book this resource', icon: <CalendarCheck size={14} />, onClick: onBook });
    }
    if (item.status === 'Assigned') {
      actions.push({ key: 'return', label: 'Return to inventory', icon: <RotateCcw size={14} />, onClick: onUnassign });
    } else if (isAvailable) {
      actions.push({ key: 'assign', label: 'Assign to employee', icon: <UserCheck size={14} />, onClick: onAssign });
    }
    actions.push({ key: 'edit', label: 'Edit asset', icon: <Edit3 size={14} />, onClick: onEdit });

    if (item.status !== 'Retired') {
      actions.push(
        item.status === 'Under Maintenance'
          ? { key: 'maintenance-complete', label: 'Complete maintenance', icon: <CheckCircle2 size={14} />, onClick: (row) => onMaintenance(row, 'complete') }
          : { key: 'maintenance-start', label: 'Send for maintenance', icon: <Wrench size={14} />, onClick: (row) => onMaintenance(row, 'start') }
      );
    }
    actions.push({
      key: 'retire',
      label: item.status === 'Retired' ? 'Remove retired asset' : 'Retire asset',
      icon: <Trash2 size={14} />,
      danger: true,
      onClick: onRetire,
    });
    return actions;
  };

  const columns: TableColumnsType<InventoryItem> = [
    {
      title: 'Asset',
      key: 'asset',
      render: (_value, item) => (
        <span className="flex min-w-52 items-center gap-2.5">
          <Avatar
            shape="square"
            size={34}
            src={item.image_url ? resolveImageUrl(item.image_url) : undefined}
            icon={<Package size={16} />}
          />
          <span className="flex min-w-0 flex-col">
            <Typography.Text strong className="max-w-56 truncate text-[13px]">
              {item.name}
            </Typography.Text>
            <Typography.Text className="text-[11px] text-muted">
              {item.brand_model || `${item.condition_status} condition`}
            </Typography.Text>
          </span>
        </span>
      ),
    },
    {
      title: 'Asset ID',
      dataIndex: 'asset_id',
      key: 'asset_id',
      render: (value: string) => <span className="font-mono text-xs">{value || '—'}</span>,
    },
    { title: 'Category', dataIndex: 'category', key: 'category' },
    {
      title: 'Qty',
      dataIndex: 'quantity',
      key: 'quantity',
      align: 'right',
      render: (value: number) => <span className="tabular-nums">{value}</span>,
    },
    {
      title: 'Location',
      dataIndex: 'location',
      key: 'location',
      ellipsis: true,
      render: (value: string) => value || '—',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <StatusBadge status={status} />,
    },
    {
      title: 'Bookable',
      dataIndex: 'is_bookable',
      key: 'is_bookable',
      align: 'center',
      render: (value: number | boolean, item) => (
        <Switch
          size="small"
          checked={value === true || value === 1}
          disabled={isToggling}
          aria-label={`${value === true || value === 1 ? 'Disable' : 'Enable'} booking for ${item.name}`}
          onClick={(_checked, event) => event.stopPropagation()}
          onChange={(checked) => onToggleBookable(item, checked)}
        />
      ),
    },
    {
      title: 'Assigned to',
      dataIndex: 'assigned_to',
      key: 'assigned_to',
      render: (_value, item) =>
        item.assigned_to ? (
          <span className="flex min-w-32 items-center gap-2">
            <Avatar size="small" src={item.assigned_user_avatar ? resolveImageUrl(item.assigned_user_avatar) : undefined}>
              {item.assigned_user_name?.slice(0, 1).toUpperCase() || 'U'}
            </Avatar>
            <Typography.Text className="max-w-28 truncate align-middle text-xs">
              {item.assigned_user_name || 'Assigned'}
            </Typography.Text>
          </span>
        ) : (
          <Typography.Text className="text-xs text-muted">Unassigned</Typography.Text>
        ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 116,
      align: 'right',
      render: (_value, item) => <RowActions row={item} actions={getActions(item)} />,
    },
  ];

  return (
    <Table<InventoryItem>
      rowKey="id"
      columns={columns}
      dataSource={items}
      size="small"
      loading={isLoading || isFetching}
      scroll={{ x: 940 }}
      pagination={{
        current: page,
        pageSize: limit,
        total: totalItems,
        showSizeChanger: true,
        pageSizeOptions: ['10', '15', '25', '50'],
        showTotal: (total, range) => `${range[0]}–${range[1]} of ${total} assets`,
        onChange: (nextPage, nextLimit) => {
          if (nextLimit !== limit) onLimitChange(nextLimit);
          onPageChange(nextPage);
        },
      }}
      onRow={(item) => ({
        onClick: () => onView(item),
        onKeyDown: (event) => {
          if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            onView(item);
          }
        },
        tabIndex: 0,
        'aria-label': `View ${item.name} asset details`,
      })}
      locale={{
        emptyText: (
          <EmptyState
            icon={Package}
            title="No inventory assets found"
            message="Adjust your filters or register a new asset."
          />
        ),
      }}
    />
  );
}
