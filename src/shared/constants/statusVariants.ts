import type { StatusVariant } from '../types/common';

export const STATUS_VARIANT_MAP: Record<string, StatusVariant> = {
  active: 'success',
  approved: 'success',
  completed: 'success',
  paid: 'success',
  present: 'success',
  available: 'success',
  accepted: 'success',
  fulfilled: 'success',
  pending: 'warning',
  'on leave': 'warning',
  'on hold': 'warning',
  'partially paid': 'warning',
  'low stock': 'warning',
  'in progress': 'info',
  'in-progress': 'info',
  processing: 'info',
  scheduled: 'info',
  submitted: 'info',
  'under review': 'info',
  reserved: 'info',
  'in transit': 'info',
  booked: 'info',
  assigned: 'info',
  'out of stock': 'danger',
  'out-of-stock': 'danger',
  draft: 'neutral',
  inactive: 'neutral',
  archived: 'neutral',
  'not started': 'neutral',
  rejected: 'danger',
  failed: 'danger',
  cancelled: 'danger',
  canceled: 'danger',
  expired: 'danger',
  overdue: 'danger',
  absent: 'danger',
  retired: 'neutral',
};

export function resolveStatusVariant(status?: string | null): StatusVariant {
  if (!status) return 'neutral';
  return STATUS_VARIANT_MAP[status.trim().toLowerCase()] ?? 'neutral';
}
