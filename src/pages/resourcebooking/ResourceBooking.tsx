import { useState } from 'react';
import { Plus, Search } from 'lucide-react';

import ResourceCard from './components/ResourceCard';
import ResourceBookingModal from './components/ResourceBookingModal';
import AddResourceModal from './components/AddResourceModal';
import BookingStats from './components/BookingStats';

import { useResourceBookingPage } from './hooks/useResouceBookingPage';

import type { Resource } from './types/index.types';

const ResourceBooking = () => {
  const [bookingOpen, setBookingOpen] = useState(false);

  const [addResourceOpen, setAddResourceOpen] = useState(false);

  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);

  const [search, setSearch] = useState('');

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

  const filteredResources = resources.filter((resource) =>
    resource.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const handleAddResource = async (data: Parameters<typeof handleCreateResource>[0]) => {
    await handleCreateResource(data);

    // Only reached when the API request succeeds
    setAddResourceOpen(false);
  };

  return (
    <div className="min-w-0 space-y-5 p-3 sm:space-y-6 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-foreground sm:text-2xl">Resource Booking</h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Book conference rooms, equipment, vehicles and other company resources.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
          {/* ADD RESOURCE */}

          <button
            type="button"
            onClick={() => setAddResourceOpen(true)}
            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-border-subtle px-4 py-2 text-sm font-medium transition-colors hover:bg-muted sm:w-auto">
            <Plus className="h-4 w-4" />
            Add Resource
          </button>

          {/* BOOK RESOURCE */}

          <button
            type="button"
            onClick={() => openBooking()}
            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover sm:w-auto">
            <Plus className="h-4 w-4" />
            Book Resource
          </button>
        </div>
      </div>

      <BookingStats bookings={myBookings} />

      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Available Resources</h2>

            <p className="text-sm text-muted-foreground">Select a resource to create a booking.</p>
          </div>

          {/* SEARCH */}

          <div className="relative w-full sm:w-64">
            <Search
              className="absolute left-3 top-1/2 h-4 w-4
                         -translate-y-1/2
                         text-muted-foreground"
            />

            <input
              type="text"
              placeholder="Search resources..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border
                         bg-background
                         py-2 pl-9 pr-3
                         text-sm outline-none
                         focus:ring-2
                         focus:ring-primary/20"
            />
          </div>
        </div>

        {/* RESOURCE LIST */}

        {filteredResources.length === 0 ? (
          <div className="rounded-xl border bg-card p-10 text-center">
            <p className="font-medium">No resources found</p>

            <p className="mt-1 text-sm text-muted-foreground">
              Add a resource or try a different search term.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredResources.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                onBook={() => openBooking(resource)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">My Upcoming Bookings</h2>

          <p className="text-sm text-muted-foreground">Your upcoming resource reservations.</p>
        </div>

        <div className="rounded-xl border bg-card">
          {myBookings.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-medium">No upcoming bookings</p>

              <p className="mt-1 text-sm text-muted-foreground">Book a resource to see it here.</p>
            </div>
          ) : (
            <div className="divide-y">
              {myBookings.slice(0, 5).map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-words font-medium text-foreground">
                      {booking.resource_name}
                    </p>

                    <p className="text-sm text-muted-foreground">
                      {booking.purpose || 'Resource booking'}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-sm font-medium">
                      {new Date(booking.start_datetime).toLocaleDateString()}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {new Date(booking.start_datetime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}

                      {' - '}

                      {new Date(booking.end_datetime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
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
