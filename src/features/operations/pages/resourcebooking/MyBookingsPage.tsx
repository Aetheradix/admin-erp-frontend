import { useState } from 'react';
import {
  Ban,
  BookmarkCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  Clock3,
  Filter,
  Layers,
  Search,
} from 'lucide-react';
import { Button, Card, Empty, Input, Popconfirm, Segmented, Space, Table, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';

import { PageHeader } from '@/shared/components/ui/composed/PageHeader';
import {
  useGetMyResourceBookingsQuery,
  useCancelResourceBookingMutation,
  type ResourceBooking,
} from '../../api/resourceBookingSlice';
import ResourceBookingNav from './components/ResourceBookingNav';
import { BookingStatusBadge } from './components/BookingStatusBadge';
import { cleanResourceLabel, getResourceTypeMeta } from './components/resourceTypeMeta';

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
      cleanResourceLabel(booking.resource_name).toLowerCase().includes(value) ||
      cleanResourceLabel(booking.purpose).toLowerCase().includes(value) ||
      cleanResourceLabel(booking.notes).toLowerCase().includes(value);

    const matchesStatus =
      statusFilter === 'All' || booking.status?.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  const columns: ColumnsType<ResourceBooking> = [
    {
      title: 'Resource',
      key: 'resource',
      render: (_, booking) => {
        const meta = getResourceTypeMeta(booking.resource_type, booking.resource_name);
        const TypeIcon = meta.icon;
        return (
          <Space size={10}>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meta.badgeClass}`}>
              <TypeIcon size={16} />
            </div>
            <div>
              <p className="font-semibold text-foreground m-0">
                {cleanResourceLabel(booking.resource_name) || 'Resource'}
              </p>
              <p className="text-xs text-muted m-0">{meta.label}</p>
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
          <p className="text-foreground m-0">{cleanResourceLabel(value) || '-'}</p>
          {booking.notes && (
            <p className="text-xs text-muted italic truncate max-w-xs m-0">
              {cleanResourceLabel(booking.notes)}
            </p>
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

      <div className="p-4 sm:p-5 rounded-3xl bg-surface-elevated border border-border-subtle shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <Filter size={15} className="text-primary shrink-0 hidden sm:block" />
          <Input
            allowClear
            prefix={<Search className="h-4 w-4 text-muted" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bookings by resource, purpose, or notes..."
            className="w-full md:w-80"
          />
        </div>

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
        className="border-border-subtle rounded-3xl shadow-soft overflow-hidden"
        styles={{ body: { padding: 0 } }}>
        <Table
          columns={columns}
          dataSource={filteredBookings}
          rowKey="id"
          loading={isLoading}
          pagination={{ pageSize: 10, showSizeChanger: true }}
          locale={{
            emptyText: (
              <Empty
                image={
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                    <BookmarkCheck size={24} />
                  </div>
                }
                styles={{ image: { height: 'auto', marginBottom: 8 } }}
                description="No bookings found"
              />
            ),
          }}
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  );
};

export default MyBookingsPage;
