import { useState } from 'react';
import {
  useGetAttendanceHistoryQuery,
  useGetAttendanceSummaryQuery,
} from '../../../api/attendanceSlice';
import {
  useGetLeavesQuery,
  useCreateLeaveRequestMutation,
  useUpdateLeaveStatusMutation,
} from '../../../api/leaveSlice';
import { useAuth } from '@/features/auth';
import { showToast } from '@/shared/components/ui/composed/Toast.utils';
import type { AttendanceRequest } from '@/types/models';

export const useAttendancePage = () => {
  const { user } = useAuth();
  const isAdmin = Boolean(
    user?.role &&
    ['admin', 'superadmin', 'hradmin', 'financeadmin', 'manager'].some((r) =>
      String(user.role).toLowerCase().includes(r)
    )
  );

  const { data: records = [], isLoading: recordsLoading } = useGetAttendanceHistoryQuery();
  const today = new Date();
  const monthStart = `${today.getFullYear()}-01-01`;
  const monthEnd = `${today.getFullYear()}-12-31`;
  const { data: attendanceSummary, isLoading: summaryLoading } = useGetAttendanceSummaryQuery({
    startDate: monthStart,
    endDate: monthEnd,
  });
  const { data: requests = [], isLoading: requestsLoading } = useGetLeavesQuery();
  const [createLeaveRequest, { isLoading: isSubmittingRequest }] = useCreateLeaveRequestMutation();
  const [updateLeaveStatus, { isLoading: isUpdatingStatus }] = useUpdateLeaveStatusMutation();

  const [showRequestForm, setShowRequestForm] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const resolvedRecords = attendanceSummary?.days?.map((day) => ({
    id: day.attendanceId ?? `status-${day.date}`,
    date: day.date,
    type: day.status,
    status: day.status,
    checkIn: day.checkIn ?? undefined,
    checkOut: day.checkOut ?? undefined,
    is_wfh: day.isWfh,
    work_mode: day.isWfh ? ('wfh' as const) : ('office' as const),
  })) ?? records;

  // Show requests on calendar for both employee and admin
  const calendarRequests = requests;

  // Filter pending requests for approval workflows
  const pendingRequests = requests.filter((req) => (req.status || '').toLowerCase() === 'pending');

  const handleRequestSubmit = async (
    data: Partial<AttendanceRequest> & { startDate: string; endDate: string }
  ) => {
    setSubmissionError(null);
    try {
      await createLeaveRequest({
        type: data.type,
        start_date: data.startDate,
        end_date: data.endDate,
        reason: data.reason,
      }).unwrap();

      showToast({
        severity: 'success',
        summary: 'Request Submitted',
        detail: `Your ${data.type} request has been submitted for approval.`,
      });
      setShowRequestForm(false);
    } catch (error: unknown) {
      console.error('Failed to submit request:', error);
      const errMsg =
        (error as { data?: { message?: string } })?.data?.message ||
        'Failed to submit request. Please try again.';
      setSubmissionError(errMsg);
      showToast({
        severity: 'error',
        summary: 'Submission Failed',
        detail: errMsg,
      });
    }
  };

  const handleApprove = async (id: string | number, comment?: string): Promise<boolean> => {
    try {
      await updateLeaveStatus({ id, status: 'Approved', comment }).unwrap();
      showToast({
        severity: 'success',
        summary: 'Request Approved',
        detail: 'The attendance request has been approved successfully.',
      });
      return true;
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to approve request';
      showToast({
        severity: 'error',
        summary: 'Approval Failed',
        detail: msg,
      });
      return false;
    }
  };

  const handleReject = async (id: string | number, comment?: string): Promise<boolean> => {
    try {
      await updateLeaveStatus({ id, status: 'Rejected', comment }).unwrap();
      showToast({
        severity: 'info',
        summary: 'Request Rejected',
        detail: 'The attendance request has been rejected.',
      });
      return true;
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to reject request';
      showToast({
        severity: 'error',
        summary: 'Rejection Failed',
        detail: msg,
      });
      return false;
    }
  };

  return {
    user,
    isAdmin,
    requests,
    pendingRequests,
    calendarRequests,
    records: resolvedRecords,
    isLoading: recordsLoading || requestsLoading || summaryLoading,
    isSubmittingRequest,
    isUpdatingStatus,
    showRequestForm,
    setShowRequestForm,
    submissionError,
    setSubmissionError,
    selectedDate,
    setSelectedDate,
    handleRequestSubmit,
    handleApprove,
    handleReject,
  };
};
