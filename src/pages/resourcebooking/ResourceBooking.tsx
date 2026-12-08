import { useState } from 'react';
import {
  Building2,
  CalendarDays,
  CalendarPlus,
  Car,
  Clock,
  Layers,
  Monitor,
  Package,
  Plus,
  Search,
} from 'lucide-react';
import { Button, Card, Col, Empty, Input, Row, Segmented, Space, Tag } from 'antd';

import ResourceCard from './components/ResourceCard';
import ResourceBookingModal from './components/ResourceBookingModal';
import AddResourceModal from './components/AddResourceModal';
import BookingStats from './components/BookingStats';
import { getStatusBadge } from './MyBookingsPage';

import { useResourceBookingPage } from './hooks/useResouceBookingPage';

import type { Resource } from './types/index.types';

const ResourceBooking = () => {
  const [bookingOpen, setBookingOpen] = useState(false);
  const [addResourceOpen, setAddResourceOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');

  const {
    resources,
    allBookings,
    myBookings,
    handleBookingSubmit,
    handleCreateResource,
    isCreating,
    isCreatingResource,
  } = useResourceBookingPage();

  const openBooking = (resource: Resource | null = null) => {
    setSelectedResource(resource);
    setBookingOpen(true);
  };

  const closeBooking = () => {
    setBookingOpen(false);
    setSelectedResource(null);
  };

  const filteredResources = resources.filter((resource) => {
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      resource.name.toLowerCase().includes(term) ||
      (resource.location || '').toLowerCase().includes(term) ||
      (resource.type || '').toLowerCase().includes(term);

    const matchesType =
      typeFilter === 'All' || (resource.type || '').toLowerCase() === typeFilter.toLowerCase();

    return matchesSearch && matchesType;
  });

  const handleAddResource = async (data: Parameters<typeof handleCreateResource>[0]) => {
    await handleCreateResource(data);
    setAddResourceOpen(false);
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2.5 m-0">
            <CalendarDays className="h-6 w-6 text-slate-900" />
            <span>Resource Booking</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 mb-0">
            Book conference rooms, equipment, vehicles and other company resources.
          </p>
        </div>

        <Space size={10} wrap>
          <Button icon={<Plus size={15} />} onClick={() => setAddResourceOpen(true)}>
            Add Resource
          </Button>
          <Button
            type="primary"
            icon={<CalendarPlus size={15} />}
            onClick={() => openBooking()}>
            Book Resource
          </Button>
        </Space>
      </div>

      <BookingStats bookings={myBookings} />

      <div className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold m-0">Available Resources</h2>
            <p className="text-sm text-slate-500 mb-0">Select a resource to create a booking.</p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <Segmented
              value={typeFilter}
              onChange={(val) => setTypeFilter(String(val))}
              options={[
                {
                  value: 'All',
                  label: (
                    <Space size={4}>
                      <Layers size={13} />
                      <span>All</span>
                    </Space>
                  ),
                },
                {
                  value: 'Room',
                  label: (
                    <Space size={4}>
                      <Building2 size={13} />
                      <span>Room</span>
                    </Space>
                  ),
                },
                {
                  value: 'Equipment',
                  label: (
                    <Space size={4}>
                      <Monitor size={13} />
                      <span>Equipment</span>
                    </Space>
                  ),
                },
                {
                  value: 'Vehicle',
                  label: (
                    <Space size={4}>
                      <Car size={13} />
                      <span>Vehicle</span>
                    </Space>
                  ),
                },
                {
                  value: 'Other',
                  label: (
                    <Space size={4}>
                      <Package size={13} />
                      <span>Other</span>
                    </Space>
                  ),
                },
              ]}
            />

            <Input
              allowClear
              prefix={<Search className="h-4 w-4 text-slate-400" />}
              placeholder="Search resources..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-64"
            />
          </div>
        </div>

        {filteredResources.length === 0 ? (
          <Card style={{ borderRadius: 14 }}>
            <Empty
              description={
                <div>
                  <p className="font-medium text-slate-700 m-0">No resources found</p>
                  <p className="text-xs text-slate-500 mt-1 mb-0">
                    Add a resource or try a different search term.
                  </p>
                </div>
              }>
              <Button icon={<Plus size={14} />} onClick={() => setAddResourceOpen(true)}>
                Add Resource
              </Button>
            </Empty>
          </Card>
        ) : (
          <Row gutter={[16, 16]}>
            {filteredResources.map((resource) => (
              <Col key={resource.id} xs={24} md={12} lg={8}>
                <ResourceCard resource={resource} onBook={() => openBooking(resource)} />
              </Col>
            ))}
          </Row>
        )}
      </div>

      <div className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold m-0">My Upcoming Bookings</h2>
          <p className="text-sm text-slate-500 mb-0">Your upcoming resource reservations.</p>
        </div>

        <Card style={{ borderRadius: 14 }} styles={{ body: { padding: 0 } }}>
          {myBookings.length === 0 ? (
            <div className="p-8">
              <Empty description="No upcoming bookings. Book a resource to see it here." />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {myBookings.slice(0, 5).map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                      <Package size={16} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-slate-900">
                          {booking.resource_name || 'Resource'}
                        </span>
                        {getStatusBadge(booking.status)}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 mb-0">
                        {booking.purpose || 'Resource booking'}
                      </p>
                    </div>
                  </div>

                  <div className="sm:text-right flex sm:flex-col items-center sm:items-end justify-between gap-2">
                    <Tag icon={<CalendarDays size={11} className="inline mr-1" />}>
                      {new Date(booking.start_datetime).toLocaleDateString()}
                    </Tag>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock size={12} />
                      {new Date(booking.start_datetime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      -{' '}
                      {new Date(booking.end_datetime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <AddResourceModal
        open={addResourceOpen}
        onClose={() => setAddResourceOpen(false)}
        onSubmit={handleAddResource}
        isSubmitting={isCreatingResource}
      />

      <ResourceBookingModal
        open={bookingOpen}
        resource={selectedResource}
        resources={resources}
        bookings={allBookings}
        onClose={closeBooking}
        onSubmit={handleBookingSubmit}
        isSubmitting={isCreating}
      />
    </div>
  );
};

export default ResourceBooking;
