import { useState } from 'react';
import {
  Building2,
  CalendarDays,
  CalendarPlus,
  Car,
  Clock,
  Filter,
  Layers,
  Monitor,
  Plus,
  Search,
  Shapes,
} from 'lucide-react';
import { Button, Card, Col, Empty, Input, Row, Segmented, Space, Tag } from 'antd';

import { PageHeader } from '@/shared/components/ui/composed/PageHeader';
import ResourceCard from './components/ResourceCard';
import ResourceBookingModal from './components/ResourceBookingModal';
import AddResourceModal from './components/AddResourceModal';
import BookingStats from './components/BookingStats';
import ResourceBookingNav from './components/ResourceBookingNav';
import { BookingStatusBadge } from './components/BookingStatusBadge';
import { cleanResourceLabel, getResourceTypeMeta } from './components/resourceTypeMeta';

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
      cleanResourceLabel(resource.name).toLowerCase().includes(term) ||
      cleanResourceLabel(resource.location).toLowerCase().includes(term) ||
      cleanResourceLabel(resource.type).toLowerCase().includes(term);

    const matchesType =
      typeFilter === 'All' || (resource.type || '').toLowerCase() === typeFilter.toLowerCase();

    return matchesSearch && matchesType;
  });

  const handleAddResource = async (data: Parameters<typeof handleCreateResource>[0]) => {
    await handleCreateResource(data);
    setAddResourceOpen(false);
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
      <PageHeader
        title="Resource Booking"
        description="Reserve conference rooms, shared equipment, vehicles, and workspace assets."
        className="mb-2"
        actions={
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
        }
      />

      <ResourceBookingNav />

      <BookingStats bookings={myBookings} />

      <div className="space-y-4">
        <div className="p-4 sm:p-5 rounded-3xl bg-surface-elevated border border-border-subtle shadow-soft flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-foreground flex items-center gap-2 m-0">
                <Filter size={15} className="text-primary" />
                <span>Available Resources</span>
              </h2>
              <p className="text-xs text-muted mt-0.5 mb-0">
                Select a resource to check conflicts and create a reservation.
              </p>
            </div>
            <span className="text-xs font-semibold text-muted">
              Showing {filteredResources.length} of {resources.length} resources
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="overflow-x-auto">
              <Segmented
                value={typeFilter}
                onChange={(val) => setTypeFilter(String(val))}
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
                    value: 'Room',
                    label: (
                      <Space size={5}>
                        <Building2 size={13} />
                        <span>Room</span>
                      </Space>
                    ),
                  },
                  {
                    value: 'Equipment',
                    label: (
                      <Space size={5}>
                        <Monitor size={13} />
                        <span>Equipment</span>
                      </Space>
                    ),
                  },
                  {
                    value: 'Vehicle',
                    label: (
                      <Space size={5}>
                        <Car size={13} />
                        <span>Vehicle</span>
                      </Space>
                    ),
                  },
                  {
                    value: 'Other',
                    label: (
                      <Space size={5}>
                        <Shapes size={13} />
                        <span>Other</span>
                      </Space>
                    ),
                  },
                ]}
              />
            </div>

            <Input
              allowClear
              prefix={<Search className="h-4 w-4 text-muted" />}
              placeholder="Search resources by name, type, location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full lg:w-72"
            />
          </div>
        </div>

        {filteredResources.length === 0 ? (
          <Card className="border-border-subtle rounded-3xl shadow-soft">
            <Empty
              image={
                <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                  <CalendarPlus size={28} />
                </div>
              }
              styles={{ image: { height: 'auto', marginBottom: 12 } }}
              description={
                <div>
                  <p className="font-semibold text-foreground m-0">No resources found</p>
                  <p className="text-xs text-muted mt-1 mb-0">
                    Add a resource or try adjusting your search or category filter.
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
          <h2 className="text-lg font-bold text-foreground m-0">My Upcoming Bookings</h2>
          <p className="text-xs text-muted mt-0.5 mb-0">
            Recent and upcoming reservations scheduled under your account.
          </p>
        </div>

        <Card
          className="border-border-subtle rounded-3xl shadow-soft overflow-hidden"
          styles={{ body: { padding: 0 } }}>
          {myBookings.length === 0 ? (
            <div className="p-8">
              <Empty
                image={
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                    <CalendarDays size={28} />
                  </div>
                }
                styles={{ image: { height: 'auto', marginBottom: 12 } }}
                description="No upcoming bookings. Book a resource to see it here."
              />
            </div>
          ) : (
            <div className="divide-y divide-border-subtle">
              {myBookings.slice(0, 5).map((booking) => {
                const meta = getResourceTypeMeta(booking.resource_type, booking.resource_name);
                const TypeIcon = meta.icon;
                return (
                  <div
                    key={booking.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-surface-subtle/60 transition-colors">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.badgeClass}`}>
                        <TypeIcon size={17} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-foreground">
                            {cleanResourceLabel(booking.resource_name) || 'Resource'}
                          </span>
                          <BookingStatusBadge status={booking.status} />
                        </div>
                        <p className="text-xs text-muted mt-0.5 mb-0">
                          {cleanResourceLabel(booking.purpose) || 'Resource booking'}
                        </p>
                      </div>
                    </div>

                    <div className="sm:text-right flex sm:flex-col items-center sm:items-end justify-between gap-1.5">
                      <Tag icon={<CalendarDays size={11} className="inline mr-1" />}>
                        {new Date(booking.start_datetime).toLocaleDateString()}
                      </Tag>
                      <span className="text-xs text-muted flex items-center gap-1">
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
                );
              })}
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
