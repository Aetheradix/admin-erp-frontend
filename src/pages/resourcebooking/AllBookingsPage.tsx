import { useState } from 'react';
import { CalendarDays, Package, Search, Trash2, Ban, User } from 'lucide-react';
import { Button, Card, Input, Popconfirm, Segmented, Space, Table, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';

import {
  useGetAllResourceBookingsQuery,
  useCancelResourceBookingMutation,
  useDeleteResourceBookingMutation,
  type ResourceBooking,
} from '../../store/api/resourceBookingSlice';
import { getStatusBadge } from './MyBookingsPage';

const AllBookingsPage = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const { data: bookings = [], isLoading } = useGetAllResourceBookingsQuery();
  const [cancelBooking, { isLoading: cancelling }] = useCancelResourceBookingMutation();
  const [deleteBooking, { isLoading: deleting }] = useDeleteResourceBookingMutation();

  const handleCancel = async (id: number) => {
    try {
      await cancelBooking(id).unwrap();
      message.success('Booking cancelled successfully.');
    } catch (error: unknown) {
      const apiErr = error as { data?: { message?: string } };
      message.error(apiErr?.data?.message || 'Failed to cancel booking.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteBooking(id).unwrap();
      message.success('Booking deleted successfully.');
    } catch (error: unknown) {
      const apiErr = error as { data?: { message?: string } };
      message.error(apiErr?.data?.message || 'Failed to delete booking.');
    }
  };

  const filteredBookings = bookings.filter((booking) => {
    const value = search.toLowerCase();
    const matchesSearch =
      booking.username?.toLowerCase().includes(value) ||
      booking.email?.toLowerCase().includes(value) ||
      booking.resource_name?.toLowerCase().includes(value) ||
      booking.purpose?.toLowerCase().includes(value) ||
      booking.notes?.toLowerCase().includes(value);

    const matchesStatus =
      statusFilter === 'All' || booking.status?.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  const columns: ColumnsType<ResourceBooking> = [
    {
      title: 'Employee',
      key: 'employee',
      render: (_, booking) => (
        <Space size={8}>
          <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <User size={14} />
          </div>
          <div>
            <p className="font-medium text-slate-900 m-0">
              {booking.username || 'Unknown Employee'}
            </p>
            <p className="text-xs text-slate-500 m-0">{booking.email || '-'}</p>
          </div>
        </Space>
      ),
    },
    {
      title: 'Resource',
      key: 'resource',
      render: (_, booking) => (
        <Space size={8}>
          <Package size={15} className="text-slate-400 shrink-0" />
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
      title: 'Date & Time',
      key: 'date_time',
      render: (_, booking) => (
        <div>
          <p className="text-xs font-medium m-0">
            {new Date(booking.start_datetime).toLocaleDateString()}
          </p>
          <p className="text-xs text-slate-500 m-0">
            {new Date(booking.start_datetime).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}{' '}
            -{' '}
            {new Date(booking.end_datetime).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (value) => getStatusBadge(value),
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right',
      render: (_, booking) => (
        <Space size={4}>
          {booking.status?.toLowerCase() !== 'cancelled' && (
            <Popconfirm
              title="Cancel Booking"
              description="Are you sure you want to cancel this booking?"
              onConfirm={() => handleCancel(booking.id)}
              okText="Yes, Cancel"
              cancelText="No"
              okButtonProps={{ danger: true }}>
              <Button
                type="text"
                size="small"
                disabled={cancelling}
                icon={<Ban className="h-3.5 w-3.5 text-amber-600" />}>
                <span className="text-amber-700">Cancel</span>
              </Button>
            </Popconfirm>
          )}

          <Popconfirm
            title="Delete Booking"
            description="Are you sure you want to permanently delete this booking record?"
            onConfirm={() => handleDelete(booking.id)}
            okText="Yes, Delete"
            cancelText="No"
            okButtonProps={{ danger: true }}>
            <Button
              type="text"
              danger
              size="small"
              disabled={deleting}
              icon={<Trash2 className="h-3.5 w-3.5" />}>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-semibold flex items-center gap-2.5 m-0">
          <CalendarDays className="h-6 w-6 text-slate-900" />
          <span>All Resource Bookings</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500 mb-0">
          Manage and monitor company-wide resource reservations.
        </p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <Input
          allowClear
          prefix={<Search className="h-4 w-4 text-slate-400" />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search employee, resource, purpose..."
          className="w-full md:w-80"
        />

        <div className="overflow-x-auto">
          <Segmented
            value={statusFilter}
            onChange={(val) => setStatusFilter(String(val))}
            options={['All', 'Confirmed', 'Pending', 'Cancelled', 'Completed']}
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
          locale={{ emptyText: 'No resource bookings found' }}
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  );
};

export default AllBookingsPage;
