import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Loader2, X, XCircle } from 'lucide-react';

import type { ResourceBooking } from '@/store/api/resourceBookingSlice';

import type { Resource, CreateResourceBookingRequest } from '../types/index.types';

interface ResourceBookingModalProps {
  open: boolean;
  resource: Resource | null;
  resources: Resource[];
  bookings: ResourceBooking[];
  onClose: () => void;
  onSubmit: (data: CreateResourceBookingRequest) => Promise<void>;
  isSubmitting?: boolean;
}

const ResourceBookingModal = ({
  open,
  resource,
  resources,
  bookings,
  onClose,
  onSubmit,
  isSubmitting = false,
}: ResourceBookingModalProps) => {
  const [selectedResourceId, setSelectedResourceId] = useState('');

  const [startDatetime, setStartDatetime] = useState('');
  const [endDatetime, setEndDatetime] = useState('');
  const [purpose, setPurpose] = useState('');
  const [notes, setNotes] = useState('');

  /*
   * Reset form whenever modal opens.
   */
  useEffect(() => {
    if (!open) return;

    setSelectedResourceId(resource?.id ? String(resource.id) : '');

    setStartDatetime('');
    setEndDatetime('');
    setPurpose('');
    setNotes('');
  }, [open, resource]);

  /*
   * Validate date range.
   */
  const invalidTime = useMemo(() => {
    if (!startDatetime || !endDatetime) {
      return false;
    }

    return new Date(endDatetime).getTime() <= new Date(startDatetime).getTime();
  }, [startDatetime, endDatetime]);

  /*
   * Find conflicting booking.
   */
  const conflictingBooking = useMemo(() => {
    if (!selectedResourceId || !startDatetime || !endDatetime || invalidTime) {
      return null;
    }

    const selectedResource = Number(selectedResourceId);

    const start = new Date(startDatetime);
    const end = new Date(endDatetime);

    return (
      bookings.find((booking) => {
        /*
         * Different resource = no conflict.
         */
        if (Number(booking.resource_id) !== selectedResource) {
          return false;
        }

        /*
         * These statuses should not block availability.
         */
        if (
          booking.status === 'Cancelled' ||
          booking.status === 'Rejected' ||
          booking.status === 'Completed'
        ) {
          return false;
        }

        const bookingStart = new Date(booking.start_datetime);

        const bookingEnd = new Date(booking.end_datetime);

        /*
         * Overlap:
         *
         * requested start < existing end
         * AND
         * requested end > existing start
         */
        return start < bookingEnd && end > bookingStart;
      }) ?? null
    );
  }, [bookings, selectedResourceId, startDatetime, endDatetime, invalidTime]);

  const canCheckAvailability =
    Boolean(selectedResourceId) && Boolean(startDatetime) && Boolean(endDatetime) && !invalidTime;

  const isAvailable = canCheckAvailability && !conflictingBooking;

  /*
   * Submit booking.
   */
  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    if (!selectedResourceId || !startDatetime || !endDatetime) {
      return;
    }

    if (invalidTime) {
      return;
    }

    if (conflictingBooking) {
      return;
    }

    const bookingData: CreateResourceBookingRequest = {
      resource_id: Number(selectedResourceId),
      start_datetime: startDatetime,
      end_datetime: endDatetime,
      purpose: purpose.trim(),
      notes: notes.trim() || undefined,
    };

    /*
     * This calls:
     *
     * useResourceBookingPage()
     *        ↓
     * handleBookingSubmit()
     *        ↓
     * createResourceBooking()
     *        ↓
     * NETWORK REQUEST
     */
    await onSubmit(bookingData);
  };

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}>
      <div
        className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-border-subtle bg-background shadow-xl sm:max-h-[calc(100dvh-2rem)]"
        onMouseDown={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border-subtle px-4 py-4 sm:items-center sm:px-6">
          <div>
            <h2 className="text-lg font-semibold">Book Resource</h2>

            <p className="text-sm text-muted-foreground">
              Create a reservation for a company resource.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
            aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <div className="min-h-0 space-y-5 overflow-y-auto p-4 sm:p-6">
          {/* Resource */}
          <div className="space-y-2">
            <label htmlFor="resource" className="text-sm font-medium">
              Resource
            </label>

            <select
              id="resource"
              value={selectedResourceId}
              onChange={(e) => setSelectedResourceId(e.target.value)}
              disabled={isSubmitting}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50">
              <option value="" disabled>
                Select resource
              </option>

              {resources.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          {/* Start */}
          <div className="space-y-2">
            <label htmlFor="start-datetime" className="text-sm font-medium">
              Start Date & Time
            </label>

            <input
              id="start-datetime"
              type="datetime-local"
              value={startDatetime}
              onChange={(e) => setStartDatetime(e.target.value)}
              disabled={isSubmitting}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
            />
          </div>

          {/* End */}
          <div className="space-y-2">
            <label htmlFor="end-datetime" className="text-sm font-medium">
              End Date & Time
            </label>

            <input
              id="end-datetime"
              type="datetime-local"
              value={endDatetime}
              onChange={(e) => setEndDatetime(e.target.value)}
              disabled={isSubmitting}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
            />

            {invalidTime && (
              <p className="text-xs text-red-600">
                End date and time must be after the start date and time.
              </p>
            )}
          </div>

          {/* Availability */}
          {canCheckAvailability && (
            <div
              className={`flex items-start gap-3 rounded-lg border p-3 ${
                conflictingBooking
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-green-200 bg-green-50 text-green-700'
              }`}>
              {conflictingBooking ? (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              )}

              <div className="text-sm">
                {conflictingBooking ? (
                  <>
                    <p className="font-medium">Resource is not available</p>

                    <p className="mt-1">
                      Already booked from{' '}
                      {new Date(conflictingBooking.start_datetime).toLocaleString()} to{' '}
                      {new Date(conflictingBooking.end_datetime).toLocaleString()}.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-medium">Resource is available</p>

                    <p className="mt-1">This resource is available for the selected time.</p>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Purpose */}
          <div className="space-y-2">
            <label htmlFor="purpose" className="text-sm font-medium">
              Purpose
            </label>

            <textarea
              id="purpose"
              rows={3}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              disabled={isSubmitting}
              placeholder="Why do you need this resource?"
              className="w-full resize-none rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <label htmlFor="notes" className="text-sm font-medium">
              Notes (Optional)
            </label>

            <textarea
              id="notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isSubmitting}
              placeholder="Additional instructions or notes..."
              className="w-full resize-none rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border-subtle px-4 py-4 sm:flex-row sm:justify-end sm:gap-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="min-h-10 w-full rounded-lg border border-border-subtle px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50 sm:w-auto">
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!isAvailable || isSubmitting}
            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}

            {isSubmitting ? 'Booking...' : 'Book Resource'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResourceBookingModal;
