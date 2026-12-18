import { API_URL } from '@/config/env';
import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';

const baseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  prepareHeaders: (headers) => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
    } catch {
      // Ignore localStorage access restrictions in restricted frames
    }
    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions
) => {
  const result = await baseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Clear activity timestamp so stale session cannot cause a false
      // "Session Timeout" on the next login attempt.
      localStorage.removeItem('aether_last_activity');
      localStorage.removeItem('erp_permissions');
      localStorage.removeItem('erp_roles_list');
      localStorage.removeItem('erp_team_scopes');
      localStorage.removeItem('erp_is_superadmin');
    } catch {
      // Ignore
    }
    api.dispatch(apiSlice.util.resetApiState());
    // If not already on auth page, redirect cleanly
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/auth')) {
      window.location.href = '/auth/login';
    }
  }

  return result;
};

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Blog',
    'Career',
    'Event',
    'Gallery',
    'User',
    'Attendance',
    'Leaves',
    'Mood',
    'Reimbursements',
    'Grievances',
    'GuestPasses',
    'Projects',
    'ProjectQuickLinks',
    'Permissions',
    'Tasks',
    'Settings',
    'ResourceBooking',
    'Resource',
    'Perks',
    'ActivityLogs',
    'PerkTypes',
    'UserPerks',
    'Expense',
    'ApprovalLogs',
    'PendingUsers',
    'PerkExpenses',
    'SalarySlips',
    'PayrollSettings',
    'PayrollAdjustments',
    'EmployeeCompensation',
    'TaxProjection',
    'Roles',
    'RoleAuditLogs',
    'Inventory',
    'Channels',
    'ChatMessages',
    'DMConversations',
    'DMMessages',
    'SystemAuditLogs',
    'SystemInvitations',
    'InvoiceAuditLogs',
    'Invoices',
    'Vendors',
    'EmployeeProfile',
    'ProfileFormConfig',
    'Dashboard',
    'DayApprovals',
    'OrganizationHierarchy',
    'OrganizationProfile',
    'Departments',
    'LeaveApproverConfig',
    'Offices',
    'Teams',
    'TeamMembers',
    'StickyNotes',
    'DocTemplates',
    'ProjectDocuments',
  ],
  endpoints: () => ({}),
});
