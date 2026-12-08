import { useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  Clock3,
  Layers,
  Search,
  CalendarDays,
} from 'lucide-react';
import { Button, Card, Input, Popconfirm, Segmented, Space, Table, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';

import { PageHeader } from '@/components/ui/composed/PageHeader';
import {
  useGetMyResourceBookingsQuery,
  useCancelResourceBookingMutation,
  type ResourceBooking,
} from '../../store/api/resourceBookingSlice';
import ResourceBookingNav from './components/ResourceBookingNav';
import { BookingStatusBadge } from './components/BookingStatusBadge';
import { getResourceTypeMeta } from './components/resourceTypeMeta';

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
      render: (_, booking) => {
        const meta = getResourceTypeMeta(booking.resource_type);
        const TypeIcon = meta.icon;
        return (
          <Space size={10}>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meta.badgeClass}`}>
              <TypeIcon size={16} />
            </div>
            <div>
              <p className="font-semibold text-foreground m-0">
                {booking.resource_name || 'Resource'}
              </p>
              <p className="text-xs text-muted m-0">{booking.resource_type || 'Asset'}</p>
            </div>
          </Space>
        );
      },
    },
    {
      title: 'Purpose',
      dataIndex: 'purpose',
      key: 'purpose',
      render: (value, booking) => (
        <div>
          <p className="text-foreground m-0">{value || '-'}</p>
          {booking.notes && (
            <p className="text-xs text-muted italic truncate max-w-xs m-0">{booking.notes}</p>
          )}
        </div>
      ),
    },
    {
      title: 'Date',
      dataIndex: 'start_datetime',
      key: 'date',
      render: (value) => (
        <span className="inline-flex items-center gap-1.5 text-xs text-foreground">
          <CalendarDays size={13} className="text-primary" />
          {new Date(value).toLocaleDateString()}
        </span>
      ),
    },
    {
      title: 'Time',
      key: 'time',
      render: (_, booking) => (
        <span className="inline-flex items-center gap-1.5 text-xs text-muted">
          <Clock size={13} />
          {`${new Date(booking.start_datetime).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })} - ${new Date(booking.end_datetime).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}`}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (value) => <BookingStatusBadge status={value} />,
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
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
      <PageHeader
        title="My Bookings"
        description="View and manage resource reservations created under your account."
        className="mb-2"
      />

      <ResourceBookingNav />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <Input
          allowClear
          prefix={<Search className="h-4 w-4 text-muted" />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search bookings by resource, purpose, or notes..."
          className="w-full md:w-80"
        />

        <div className="overflow-x-auto">
          <Segmented
            value={statusFilter}
            onChange={(val) => setStatusFilter(String(val))}
            options={[
              {
                value: 'All',
                label: (
                  <Space size={5}>
                    <Layers size={13} />
                    <span>All</span>
                  </Space>
                ),
              },
              {
                value: 'Confirmed',
                label: (
                  <Space size={5}>
                    <CheckCircle2 size={13} />
                    <span>Confirmed</span>
                  </Space>
                ),
              },
              {
                value: 'Pending',
                label: (
                  <Space size={5}>
                    <Clock3 size={13} />
                    <span>Pending</span>
                  </Space>
                ),
              },
              {
                value: 'Cancelled',
                label: (
                  <Space size={5}>
                    <Ban size={13} />
                    <span>Cancelled</span>
                  </Space>
                ),
              },
            ]}
          />
        </div>
      </div>

      <Card
        className="border-border-subtle rounded-2xl shadow-soft overflow-hidden"
        styles={{ body: { padding: 0 } }}>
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
