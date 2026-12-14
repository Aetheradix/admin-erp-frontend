import { apiSlice } from '@/app/store/api/apiSlice';
import type {
  Resource,
  ResourceType,
  ResourceStatus,
  ResourceBooking,
  ResourceBookingStatus,
  ResourceAvailability,
  ResourceBookingStats,
  CreateResourceBookingRequest,
} from '../pages/resourcebooking/types/index.types';

export type {
  Resource,
  ResourceType,
  ResourceStatus,
  ResourceBooking,
  ResourceBookingStatus,
  ResourceAvailability,
  ResourceBookingStats,
  CreateResourceBookingRequest,
};

export interface CreateResourceRequest {
  name: string;
  type?: string;
  location?: string;
  description?: string;
  capacity?: number | null;
  is_active?: boolean;
}

const stripEmojis = (value?: string | null): string => {
  if (!value) return '';
  return value
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
};

const mapResourceType = (type?: string | null): ResourceType => {
  if (!type) return 'Other';
  const t = stripEmojis(type).toLowerCase();
  if (t.includes('room')) return 'Room';
  if (t.includes('equipment')) return 'Equipment';
  if (t.includes('vehicle')) return 'Vehicle';
  return 'Other';
};

const mapResourceStatus = (raw: {
  status?: string;
  is_active?: number | boolean;
}): ResourceStatus => {
  if (raw.status === 'Active' || raw.status === 'Inactive') {
    return raw.status;
  }
  return raw.is_active ? 'Active' : 'Inactive';
};

const mapBookingStatus = (status?: string): ResourceBookingStatus => {
  if (!status) return 'Pending';
  const s = status.trim().toLowerCase();
  switch (s) {
    case 'confirmed':
      return 'Confirmed';
    case 'rejected':
      return 'Rejected';
    case 'cancelled':
      return 'Cancelled';
    case 'completed':
      return 'Completed';
    default:
      return 'Pending';
  }
};

interface RawResourceRecord {
  id: number;
  name?: string;
  type?: string | null;
  description?: string | null;
  location?: string | null;
  capacity?: number | null;
  status?: string;
  is_active?: number | boolean;
  image_url?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface RawBookingRecord {
  id: number;
  resource_id: number;
  user_id?: number;
  booked_by?: number;
  start_datetime: string;
  end_datetime: string;
  purpose?: string | null;
  notes?: string | null;
  status?: string;
  approved_by?: number | null;
  approved_at?: string | null;
  created_at?: string;
  updated_at?: string;
  resource_name?: string;
  resource_type?: string | null;
  resource_location?: string | null;
  location?: string | null;
  username?: string;
  email?: string;
}

interface RawBookingStats {
  total?: number;
  pending?: number;
  confirmed?: number;
  rejected?: number;
  cancelled?: number;
  completed?: number;
  byStatus?: Record<string, number | undefined>;
}

const transformResource = (raw: RawResourceRecord): Resource => ({
  id: raw.id,
  name: stripEmojis(raw.name),
  type: mapResourceType(raw.type),
  description: raw.description ? stripEmojis(raw.description) : null,
  location: raw.location ? stripEmojis(raw.location) : null,
  capacity: raw.capacity ?? null,
  status: mapResourceStatus(raw),
  image_url: raw.image_url ?? null,
  created_at: raw.created_at,
  updated_at: raw.updated_at,
});

const transformBooking = (raw: RawBookingRecord): ResourceBooking => ({
  id: raw.id,
  resource_id: raw.resource_id,
  user_id: raw.user_id ?? raw.booked_by ?? 0,
  start_datetime: raw.start_datetime,
  end_datetime: raw.end_datetime,
  purpose: raw.purpose ? stripEmojis(raw.purpose) : null,
  notes: raw.notes ? stripEmojis(raw.notes) : null,
  status: mapBookingStatus(raw.status),
  approved_by: raw.approved_by ?? null,
  approved_at: raw.approved_at ?? null,
  created_at: raw.created_at,
  updated_at: raw.updated_at,
  resource_name: raw.resource_name ? stripEmojis(raw.resource_name) : undefined,
  resource_type: raw.resource_type ? mapResourceType(raw.resource_type) : undefined,
  resource_location:
    raw.resource_location || raw.location
      ? stripEmojis(raw.resource_location ?? raw.location)
      : null,
  username: raw.username ? stripEmojis(raw.username) : undefined,
  email: raw.email,
});

export const resourceBookingSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // GET ALL RESOURCES
    getResources: builder.query<Resource[], void>({
      query: () => '/schedule/get-all',
      transformResponse: (response: { success: boolean; data: RawResourceRecord[] }) => {
        const list = response?.data ?? [];
        return list.map(transformResource);
      },
      providesTags: ['Resource'],
    }),

    // CREATE RESOURCE
    createResource: builder.mutation<
      { success: boolean; message: string; data?: Resource },
      CreateResourceRequest
    >({
      query: (body) => ({
        url: '/schedule/create-resource',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Resource'],
    }),

    // GET ALL BOOKINGS
    getAllResourceBookings: builder.query<ResourceBooking[], void>({
      query: () => '/schedule',
      transformResponse: (response: { success: boolean; data: RawBookingRecord[] }) => {
        const list = response?.data ?? [];
        return list.map(transformBooking);
      },
      providesTags: ['ResourceBooking'],
    }),

    // GET MY BOOKINGS
    getMyResourceBookings: builder.query<ResourceBooking[], void>({
      query: () => '/schedule/my',
      transformResponse: (response: { success: boolean; data: RawBookingRecord[] }) => {
        const list = response?.data ?? [];
        return list.map(transformBooking);
      },
      providesTags: ['ResourceBooking'],
    }),

    // GET BOOKING BY ID
    getResourceBookingById: builder.query<ResourceBooking, number>({
      query: (id) => `/schedule/${id}`,
      transformResponse: (response: { success: boolean; data?: RawBookingRecord }) => {
        if (!response?.data) throw new Error('Resource booking not found');
        return transformBooking(response.data);
      },
      providesTags: (_res, _err, id) => [{ type: 'ResourceBooking', id }],
    }),

    // CHECK AVAILABILITY
    checkResourceAvailability: builder.query<
      ResourceAvailability,
      { resource_id: number; start_datetime: string; end_datetime: string }
    >({
      query: (params) => ({
        url: '/schedule/availability',
        params,
      }),
      transformResponse: (response: { success: boolean; data?: ResourceAvailability }) => {
        return (
          response?.data ?? {
            available: false,
            message: 'Unable to check availability',
          }
        );
      },
      providesTags: ['ResourceBooking'],
    }),

    // CREATE BOOKING
    createResourceBooking: builder.mutation<
      { success: boolean; message: string; data?: ResourceBooking },
      CreateResourceBookingRequest
    >({
      query: (body) => ({
        url: '/schedule',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ResourceBooking'],
    }),

    // CANCEL BOOKING
    cancelResourceBooking: builder.mutation<{ success: boolean; message: string }, number>({
      query: (id) => ({
        url: `/schedule/${id}/cancel`,
        method: 'PATCH',
      }),
      invalidatesTags: ['ResourceBooking'],
    }),

    // DELETE BOOKING
    deleteResourceBooking: builder.mutation<{ success: boolean; message: string }, number>({
      query: (id) => ({
        url: `/schedule/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ResourceBooking'],
    }),

    // BOOKING STATS
    getResourceBookingStats: builder.query<ResourceBookingStats, void>({
      query: () => '/schedule/stats',
      transformResponse: (response: { success: boolean; data?: RawBookingStats }) => {
        const data = response?.data ?? {};
        const byStatus = data.byStatus ?? {};
        return {
          total: data.total ?? 0,
          pending: data.pending ?? byStatus.pending ?? 0,
          confirmed: data.confirmed ?? byStatus.confirmed ?? 0,
          rejected: data.rejected ?? byStatus.rejected ?? 0,
          cancelled: data.cancelled ?? byStatus.cancelled ?? 0,
          completed: data.completed ?? byStatus.completed ?? 0,
        };
      },
      providesTags: ['ResourceBooking'],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetResourcesQuery,
  useCreateResourceMutation,
  useGetAllResourceBookingsQuery,
  useGetMyResourceBookingsQuery,
  useGetResourceBookingByIdQuery,
  useCheckResourceAvailabilityQuery,
  useCreateResourceBookingMutation,
  useCancelResourceBookingMutation,
  useDeleteResourceBookingMutation,
  useGetResourceBookingStatsQuery,
} = resourceBookingSlice;
