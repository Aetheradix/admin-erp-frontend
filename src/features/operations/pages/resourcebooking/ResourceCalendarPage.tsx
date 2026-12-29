import { useState, useMemo } from 'react';
import {
  CalendarDays,
  CalendarPlus,
  Clock,
  Filter,
  MapPin,
  Plus,
  User,
} from 'lucide-react';
import {
  Button,
  Calendar,
  Card,
  Col,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Spin,
  message,
} from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';

import { PageHeader } from '@/shared/components/ui/composed/PageHeader';
import {
  useGetAllResourceBookingsQuery,
  useGetResourcesQuery,
  useCreateResourceBookingMutation,
  useCancelResourceBookingMutation,
  type CreateResourceBookingRequest,
  type ResourceBooking,
} from '../../api/resourceBookingSlice';
import ResourceBookingModal from './components/ResourceBookingModal';
import ResourceBookingNav from './components/ResourceBookingNav';
import { BookingStatusBadge } from './components/BookingStatusBadge';
import { cleanResourceLabel, getResourceTypeMeta } from './components/resourceTypeMeta';

const ResourceCalendarPage = () => {
  const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs());
  const [selectedResourceFilter, setSelectedResourceFilter] = useState<string>('All');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('All');
  const [selectedBooking, setSelectedBooking] = useState<ResourceBooking | null>(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);

  const { data: bookings = [], isLoading: bookingsLoading } = useGetAllResourceBookingsQuery();
  const { data: resources = [] } = useGetResourcesQuery();
  const [createBooking, { isLoading: isCreating }] = useCreateResourceBookingMutation();
  const [cancelBooking, { isLoading: isCancelling }] = useCancelResourceBookingMutation();

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const matchResource =
        selectedResourceFilter === 'All' ||
        String(b.resource_id) === selectedResourceFilter ||
        cleanResourceLabel(b.resource_name).toLowerCase() ===
          selectedResourceFilter.toLowerCase();

      const matchStatus =
        selectedStatusFilter === 'All' ||
        b.status?.toLowerCase() === selectedStatusFilter.toLowerCase();

      return matchResource && matchStatus;
    });
  }, [bookings, selectedResourceFilter, selectedStatusFilter]);

  const bookingsByDate = useMemo(() => {
    const map = new Map<string, ResourceBooking[]>();
    for (const booking of filteredBookings) {
      if (!booking.start_datetime) continue;
      const dateKey = dayjs(booking.start_datetime).format('YYYY-MM-DD');
      const list = map.get(dateKey) || [];
      list.push(booking);
      map.set(dateKey, list);
    }
    return map;
  }, [filteredBookings]);

  const selectedDayBookings = useMemo(() => {
    const key = selectedDate.format('YYYY-MM-DD');
    return bookingsByDate.get(key) || [];
  }, [selectedDate, bookingsByDate]);

  const handleCreateSubmit = async (data: CreateResourceBookingRequest) => {
    try {
      await createBooking(data).unwrap();
      message.success('Resource booking created successfully!');
      setIsBookingModalOpen(false);
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      message.error(apiErr?.data?.message || 'Failed to create booking.');
      throw err;
    }
  };

  const handleCancelBooking = async (id: number) => {
    try {
      await cancelBooking(id).unwrap();
      message.success('Booking cancelled successfully.');
      setSelectedBooking(null);
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      message.error(apiErr?.data?.message || 'Failed to cancel booking.');
    }
  };

  const dateCellRender = (current: Dayjs) => {
    const key = current.format('YYYY-MM-DD');
    const dayBookings = bookingsByDate.get(key) || [];
    if (dayBookings.length === 0) return null;

    return (
      <ul className="m-0 p-0 list-none space-y-1 overflow-hidden">
        {dayBookings.slice(0, 3).map((b) => {
          const isCancelled = b.status?.toLowerCase() === 'cancelled';
          const isPending = b.status?.toLowerCase() === 'pending';
          const dotClass = isCancelled
            ? 'bg-red-500'
            : isPending
              ? 'bg-amber-500'
              : 'bg-emerald-500';

          const timeStr = dayjs(b.start_datetime).format('HH:mm');
          const resName = cleanResourceLabel(b.resource_name) || 'Resource';

          return (
            <li
              key={b.id}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedBooking(b);
              }}
              className="group flex items-center gap-1.5 truncate rounded-md px-1.5 py-0.5 text-[11px] font-medium leading-tight bg-surface-subtle hover:bg-primary/10 hover:text-primary cursor-pointer transition-colors"
              title={`${timeStr} - ${resName} (${b.status})`}>
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
              <span className="shrink-0 text-muted">{timeStr}</span>
              <span className="truncate text-foreground">{resName}</span>
            </li>
          );
        })}
        {dayBookings.length > 3 && (
          <li className="text-[10px] text-muted font-medium pl-1">
            +{dayBookings.length - 3} more
          </li>
        )}
      </ul>
    );
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
      <PageHeader
        title="Booking Calendar"
        description="View resource reservations and availability in an interactive monthly calendar."
        className="mb-2"
        actions={
          <Button
            type="primary"
            icon={<CalendarPlus size={15} />}
            onClick={() => setIsBookingModalOpen(true)}>
            Book Resource
          </Button>
        }
      />

      <ResourceBookingNav />

      <div className="p-4 sm:p-5 rounded-3xl bg-surface-elevated border border-border-subtle shadow-soft">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground pb-2 pr-1">
              <Filter size={14} className="text-primary" />
              <span>Filters</span>
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">Resource</label>
              <Select
                showSearch
                optionFilterProp="label"
                style={{ minWidth: 220 }}
                value={selectedResourceFilter}
                onChange={(val) => setSelectedResourceFilter(val)}
                options={[
                  { value: 'All', label: 'All Resources' },
                  ...resources.map((r) => ({
                    value: String(r.id),
                    label: `${cleanResourceLabel(r.name)} (${r.type})`,
                  })),
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted mb-1">Status</label>
              <Select
                style={{ minWidth: 160 }}
                value={selectedStatusFilter}
                onChange={(val) => setSelectedStatusFilter(val)}
                options={[
                  { value: 'All', label: 'All Statuses' },
                  { value: 'Confirmed', label: 'Confirmed' },
                  { value: 'Pending', label: 'Pending' },
                  { value: 'Cancelled', label: 'Cancelled' },
                  { value: 'Completed', label: 'Completed' },
                ]}
              />
            </div>
          </div>

          <Space size={16} wrap className="text-xs text-muted">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <span>Confirmed</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              <span>Pending</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              <span>Cancelled</span>
            </div>
          </Space>
        </div>
      </div>

      <Row gutter={[20, 20]}>
        <Col xs={24} lg={18}>
          <Card className="border-border-subtle rounded-3xl shadow-soft">
            <Spin spinning={bookingsLoading}>
              <Calendar
                value={selectedDate}
                onSelect={(date) => setSelectedDate(date)}
                cellRender={(current, info) => {
                  if (info.type === 'date') return dateCellRender(current);
                  return info.originNode;
                }}
              />
            </Spin>
          </Card>
        </Col>

        <Col xs={24} lg={6}>
          <Card className="border-border-subtle rounded-3xl shadow-soft h-full">
            <div className="mb-4">
              <h3 className="font-bold text-base text-foreground m-0">
                {selectedDate.format('dddd, MMMM D, YYYY')}
              </h3>
              <p className="text-xs text-muted mt-1 mb-0">
                {selectedDayBookings.length === 0
                  ? 'No bookings scheduled for this date.'
                  : `${selectedDayBookings.length} booking${
                      selectedDayBookings.length > 1 ? 's' : ''
                    } scheduled`}
              </p>
            </div>

            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {selectedDayBookings.map((b) => {
                const meta = getResourceTypeMeta(b.resource_type, b.resource_name);
                const TypeIcon = meta.icon;
                return (
                  <Card
                    key={b.id}
                    hoverable
                    size="small"
                    onClick={() => setSelectedBooking(b)}
                    className="border-border-subtle rounded-2xl">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${meta.badgeClass}`}>
                          <TypeIcon size={13} />
                        </div>
                        <h4 className="text-sm font-semibold text-foreground leading-snug truncate m-0">
                          {cleanResourceLabel(b.resource_name) || 'Resource'}
                        </h4>
                      </div>
                      <BookingStatusBadge status={b.status} />
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-muted mb-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>
                        {dayjs(b.start_datetime).format('h:mm A')} -{' '}
                        {dayjs(b.end_datetime).format('h:mm A')}
                      </span>
                    </div>

                    {b.purpose && (
                      <p className="text-xs text-muted line-clamp-2 mb-2">
                        <span className="font-semibold text-foreground">Purpose:</span>{' '}
                        {cleanResourceLabel(b.purpose)}
                      </p>
                    )}

                    <div className="flex items-center gap-1.5 text-xs text-muted pt-1.5 border-t border-border-subtle">
                      <User className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{cleanResourceLabel(b.username) || 'Employee'}</span>
                    </div>
                  </Card>
                );
              })}

              {selectedDayBookings.length === 0 && (
                <div className="py-10 text-center text-muted text-xs">
                  <CalendarDays className="h-8 w-8 mx-auto mb-2 text-primary opacity-60" />
                  <p className="mb-2">No bookings for this date.</p>
                  <Button
                    type="link"
                    size="small"
                    icon={<Plus className="h-3 w-3" />}
                    onClick={() => setIsBookingModalOpen(true)}>
                    Book a resource for this day
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </Col>
      </Row>

      {selectedBooking && (
        <Modal
          title={
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <CalendarDays size={16} />
              </div>
              <span className="text-base font-bold text-foreground">Booking Details</span>
            </div>
          }
          open={Boolean(selectedBooking)}
          onCancel={() => setSelectedBooking(null)}
          centered
          footer={[
            selectedBooking.status?.toLowerCase() !== 'cancelled' && (
              <Popconfirm
                key="cancel"
                title="Cancel Booking"
                description="Are you sure you want to cancel this booking?"
                onConfirm={() => handleCancelBooking(selectedBooking.id)}
                okText="Yes, Cancel"
                cancelText="No"
                okButtonProps={{ danger: true }}>
                <Button danger disabled={isCancelling}>
                  Cancel Booking
                </Button>
              </Popconfirm>
            ),
            <Button key="close" onClick={() => setSelectedBooking(null)}>
              Close
            </Button>,
          ]}>
          <div className="space-y-4 py-2">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground m-0">
                  {cleanResourceLabel(selectedBooking.resource_name) || 'Resource'}
                </h3>
                <p className="text-xs text-muted m-0">
                  {cleanResourceLabel(selectedBooking.resource_type) || 'Asset'}
                </p>
              </div>
              <BookingStatusBadge status={selectedBooking.status} />
            </div>

            <Row gutter={[16, 12]} className="text-xs">
              <Col span={12}>
                <p className="font-medium text-muted m-0">Booked By</p>
                <p className="mt-0.5 text-foreground font-semibold m-0">
                  {cleanResourceLabel(selectedBooking.username) || 'Employee'}
                </p>
                <p className="text-muted m-0">{selectedBooking.email || '-'}</p>
              </Col>

              <Col span={12}>
                <p className="font-medium text-muted m-0">Date</p>
                <p className="mt-0.5 text-foreground font-medium m-0">
                  {dayjs(selectedBooking.start_datetime).format('MMMM D, YYYY')}
                </p>
              </Col>

              <Col span={12}>
                <p className="font-medium text-muted m-0">Time Slot</p>
                <p className="mt-0.5 text-foreground font-medium m-0">
                  {dayjs(selectedBooking.start_datetime).format('h:mm A')} -{' '}
                  {dayjs(selectedBooking.end_datetime).format('h:mm A')}
                </p>
              </Col>

              {selectedBooking.resource_location && (
                <Col span={12}>
                  <p className="font-medium text-muted m-0">Location</p>
                  <p className="mt-0.5 text-foreground flex items-center gap-1 m-0">
                    <MapPin size={12} className="text-primary" />
                    {cleanResourceLabel(selectedBooking.resource_location)}
                  </p>
                </Col>
              )}
            </Row>

            {selectedBooking.purpose && (
              <Card size="small" className="bg-surface-subtle border-border-subtle rounded-xl">
                <p className="font-semibold text-xs text-foreground m-0">Purpose</p>
                <p className="mt-1 text-xs text-muted m-0">
                  {cleanResourceLabel(selectedBooking.purpose)}
                </p>
              </Card>
            )}

            {selectedBooking.notes && (
              <Card size="small" className="bg-surface-subtle border-border-subtle rounded-xl">
                <p className="font-semibold text-xs text-foreground m-0">Notes</p>
                <p className="mt-1 text-xs text-muted m-0">
                  {cleanResourceLabel(selectedBooking.notes)}
                </p>
              </Card>
            )}
          </div>
        </Modal>
      )}

      <ResourceBookingModal
        open={isBookingModalOpen}
        resource={null}
        resources={resources}
        bookings={bookings}
        onClose={() => setIsBookingModalOpen(false)}
        onSubmit={handleCreateSubmit}
        isSubmitting={isCreating}
      />
    </div>
  );
};

export default ResourceCalendarPage;
