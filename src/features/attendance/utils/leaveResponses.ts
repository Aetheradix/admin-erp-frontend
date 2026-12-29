import type { LeaveBalance, LeaveDeductionPreview } from '../api/leaveSlice';

const unwrapData = (response: unknown): unknown =>
  response !== null && typeof response === 'object' && 'data' in response
    ? response.data
    : response;

export function normalizeLeaveBalances(response: unknown): LeaveBalance[] {
  const data = unwrapData(response);
  return Array.isArray(data) ? (data as LeaveBalance[]) : [];
}

export function normalizeLeavePreview(response: unknown): LeaveDeductionPreview | null {
  const data = unwrapData(response);
  if (!data || typeof data !== 'object' || !('days' in data) || !Array.isArray(data.days)) {
    return null;
  }
  if (!data.days.every((day: unknown) => day !== null && typeof day === 'object' && 'date' in day && typeof day.date === 'string')) {
    return null;
  }
  return data as LeaveDeductionPreview;
}
