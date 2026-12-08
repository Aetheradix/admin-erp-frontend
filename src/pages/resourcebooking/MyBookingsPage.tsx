import { useState } from 'react';
import {
  BadgeCheck,
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Package,
  Search,
  XCircle,
} from 'lucide-react';
import { Button, Card, Input, Popconfirm, Segmented, Space, Table, Tag, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';

import {
  useGetMyResourceBookingsQuery,
  useCancelResourceBookingMutation,
  type ResourceBooking,
} from '../../store/api/resourceBookingSlice';

export const getStatusBadge = (status?: string) => {
  const s = status?.toLowerCase();
  switch (s) {
    case 'confirmed':
      return (
        <Tag color="success" icon={<CheckCircle2 size={12} className="inline mr-1" />}>
          Confirmed
        </Tag>
      );
    case 'pending':
      return (
        <Tag color="warning" icon={<Clock3 size={12} className="inline mr-1" />}>
          Pending
        </Tag>
      );
    case 'cancelled':
      return (
        <Tag color="error" icon={<Ban size={12} className="inline mr-1" />}>
          Cancelled
        </Tag>
      );
    case 'rejected':
      return (
        <Tag color="magenta" icon={<XCircle size={12} className="inline mr-1" />}>
          Rejected
        </Tag>
      );
    case 'completed':
      return (
        <Tag color="processing" icon={<BadgeCheck size={12} className="inline mr-1" />}>
          Completed
        </Tag>
      );
    default:
      return <Tag>{status || 'Unknown'}</Tag>;
  }
};

const MyBookingsPage = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const { data: bookings = [], isLoading } = useGetMyResourceBookingsQuery();
  const [cancelBooking, { isLoading: cancelling }] = useCancelResourceBookingMutation();

  const handleCancel = async (id: number) => {
    try {
      await cancelBooking(id).unwrap();
      message.success('Booking cancelled successfully.');
    } catch (error: unknown) {
      const apiErr = error as { data?: { message?: string } };
      message.error(apiErr?.data?.message || 'Failed to cancel booking.');
    }
  };

  const filteredBookings = bookings.filter((booking) => {
    const value = search.toLowerCase();
    const matchesSearch =
      booking.resource_name?.toLowerCase().includes(value) ||
      booking.purpose?.toLowerCase().includes(value) ||
      booking.notes?.toLowerCase().includes(value);

    const matchesStatus =
      statusFilter === 'All' || booking.status?.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  const columns: ColumnsType<ResourceBooking> = [
    {
      title: 'Resource',
      key: 'resource',
      render: (_, booking) => (
        <Space size={10}>
          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <Package size={15} />
          </div>
          <div>
            <p className="font-medium text-slate-900 m-0">{booking.resource_name || 'Resource'}</p>
            <p className="text-xs text-slate-500 m-0">{booking.resource_type || 'Asset'}</p>
          </div>
        </Space>
      ),
    },
    {
      title: 'Purpose',
      dataIndex: 'purpose',
      key: 'purpose',
      render: (value, booking) => (
        <div>
          <p className="m-0">{value || '-'}</p>
          {booking.notes && (
            <p className="text-xs text-slate-500 italic truncate max-w-xs m-0">{booking.notes}</p>
          )}
        </div>
      ),
    },
    {
      title: 'Date',
      dataIndex: 'start_datetime',
      key: 'date',
      render: (value) => (
        <span className="inline-flex items-center gap-1.5 text-xs">
          <CalendarDays size={13} className="text-slate-400" />
          {new Date(value).toLocaleDateString()}
        </span>
      ),
    },
    {
      title: 'Time',
      key: 'time',
      render: (_, booking) =>
        `${new Date(booking.start_datetime).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })} - ${new Date(booking.end_datetime).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })}`,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (value) => getStatusBadge(value),
    },
    {
      title: 'Action',
      key: 'action',
      align: 'right',
      render: (_, booking) =>
        booking.status?.toLowerCase() !== 'cancelled' && (
          <Popconfirm
            title="Cancel Booking"
            description="Are you sure you want to cancel this booking?"
            onConfirm={() => handleCancel(booking.id)}
            okText="Yes, Cancel"
            cancelText="No"
            okButtonProps={{ danger: true }}>
            <Button
              type="text"
              danger
              size="small"
              icon={<Ban size={13} />}
              disabled={cancelling}>
              Cancel
            </Button>
          </Popconfirm>
        ),
    },
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-semibold flex items-center gap-2.5 m-0">
          <CalendarDays className="h-6 w-6 text-slate-900" />
          <span>My Bookings</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500 mb-0">Manage your resource reservations.</p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <Input
          allowClear
          prefix={<Search className="h-4 w-4 text-slate-400" />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search bookings..."
          className="w-full md:w-72"
        />

        <div className="overflow-x-auto">
          <Segmented
            value={statusFilter}
            onChange={(val) => setStatusFilter(String(val))}
            options={['All', 'Confirmed', 'Pending', 'Cancelled']}
          />
        </div>
      </div>

      <Card style={{ borderRadius: 14 }} styles={{ body: { padding: 0 } }}>
        <Table
          columns={columns}
          dataSource={filteredBookings}
          rowKey="id"
          loading={isLoading}
          pagination={{ pageSize: 10, showSizeChanger: true }}
          locale={{ emptyText: 'No bookings found' }}
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  );
};

export default MyBookingsPage;
