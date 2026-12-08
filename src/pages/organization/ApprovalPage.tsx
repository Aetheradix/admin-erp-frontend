import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { usePermission } from '@/hooks/usePermission';
import { isSuperAdmin, getUserRoles } from '@/utils/pagePermissions';
import { usePendingUsers } from '../settings/hooks/usePendingUsers';
import { useGetRolesQuery } from '@/store/api/roleApiSlice';
import type { AuditLog } from '@/store/api/authApiSlice';
import type { User } from '@/types/auth';
import type { UserRole } from '@/config/navItems';

// Backend may return snake_case fields alongside the typed AuditLog shape.
type AuditLogWithRawFields = AuditLog & {
  target_user_name?: string;
  target_user_email?: string;
  assigned_role?: string;
  action_by_name?: string;
  action_by_email?: string;
  created_at?: string;
};

function ApprovalPage() {
  const { user: currentAuthUser } = useAuth();
  const { isSuperadmin: isRbacSuperadmin, can } = usePermission();

  const isAuthorized = useMemo(() => {
    if (isSuperAdmin(currentAuthUser) || isRbacSuperadmin) return true;
    if (can('user:approve') || can('user:invite') || can('user:manage') || can('user:view'))
      return true;
    const userRoles = getUserRoles(currentAuthUser);
    return userRoles.some((r) => ['SuperAdmin', 'Admin', 'HrAdmin'].includes(r));
  }, [currentAuthUser, isRbacSuperadmin, can]);

  const { data: backendRolesData } = useGetRolesQuery();

  const userroles = useMemo(() => {
    if (backendRolesData?.data && backendRolesData.data.length > 0) {
      return backendRolesData.data.map((r) => r.name);
    }
    return ['SuperAdmin', 'Admin', 'HrAdmin', 'Manager', 'Employee'];
  }, [backendRolesData]);

  const {
    pendingUsers,
    logs,
    isLoading,
    isApproving,
    isRejecting,
    isSendingInvite,
    handleApproveUser,
    handleRejectUser,
    handleSendInvite,
  } = usePendingUsers();

  const [selectedRoles, setSelectedRoles] = useState<Record<number, UserRole>>({});

  // Invitation State
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('Employee');
  const [inviteStatus, setInviteStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [lastInviteTime, setLastInviteTime] = useState<number>(0);

  const handleRoleChange = (userId: number, role: UserRole) => {
    setSelectedRoles((prev) => ({
      ...prev,
      [userId]: role,
    }));
  };

  const handleSubmitInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;

    // Rate-limit invitation dispatches: minimum 10 seconds between invites
    const now = Date.now();
    if (now - lastInviteTime < 10000) {
      setInviteStatus({
        type: 'error',
        message: 'Rate limit active: Please wait 10 seconds before dispatching another invitation.',
      });
      return;
    }

    // Basic email format check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(inviteEmail.trim())) {
      setInviteStatus({
        type: 'error',
        message: 'Please provide a valid recipient email address.',
      });
      return;
    }

    setInviteStatus(null);
    setLastInviteTime(now);
    const success = await handleSendInvite(inviteEmail.trim(), inviteRole);

    if (success) {
      setInviteStatus({
        type: 'success',
        message: `Temporary credentials & login link sent to ${inviteEmail}`,
      });
      setInviteEmail('');
    } else {
      setInviteStatus({
        type: 'error',
        message: 'Failed to send invitation email. Please verify backend SMTP settings.',
      });
    }
  };

  if (!isAuthorized) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-border-subtle shadow-sm my-8">
        <h3 className="text-base font-bold text-foreground">Access Restricted</h3>
        <p className="text-xs text-muted-foreground mt-1">
          You do not have administrative privileges to manage user account approvals or dispatch
          invitations.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return <div className="p-6 text-xs text-muted-foreground">Loading approval data...</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-6">
      {/* SECTION 1: INVITATION EMAIL DISPATCH */}
      <div className="bg-white rounded-2xl border border-border-subtle shadow-soft p-4 sm:p-6">
        <h2 className="text-lg font-black text-foreground">Invite New User</h2>
        <p className="text-xs text-muted-foreground mb-4">
          Send an automated email with temporary credentials and first-time login instructions
          directly to the recipient.
        </p>

        <form onSubmit={handleSubmitInvite} className="flex flex-col sm:flex-row gap-3">
          <input
            type="email"
            placeholder="Recipient Email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            required
            className="w-full min-w-0 flex-1 text-sm sm:text-xs border border-border-subtle rounded-lg px-3 py-2.5 sm:py-2 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
          />

          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as UserRole)}
            className="w-full sm:w-auto text-sm sm:text-xs border border-border-subtle rounded-lg px-3 py-2.5 sm:py-2 outline-none">
            {userroles.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={isSendingInvite}
            className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-lg text-sm sm:text-xs font-bold bg-primary text-primary-foreground hover:bg-primary-hover transition-colors disabled:opacity-50">
            {isSendingInvite ? 'Sending Email...' : 'Send Invitation'}
          </button>
        </form>

        {inviteStatus && (
          <div
            className={`mt-4 p-3 rounded-xl border text-xs font-medium ${
              inviteStatus.type === 'success'
                ? 'bg-green-500/10 text-green-700 border-green-500/20'
                : 'bg-red-500/10 text-red-700 border-red-500/20'
            }`}>
            {inviteStatus.message}
          </div>
        )}
      </div>

      {/* SECTION 2: PENDING USERS APPROVAL SECTION */}
      <div className="bg-white rounded-2xl border border-border-subtle shadow-soft overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-border-subtle">
          <h2 className="text-lg font-black text-foreground">Pending Users</h2>
          <p className="text-xs text-muted-foreground">Approve or reject new user registrations.</p>
        </div>

        <div className="p-4 sm:p-6 flex flex-col gap-3 sm:gap-4">
          {pendingUsers.length === 0 ? (
            <div className="text-center text-sm text-muted py-6">No pending users found</div>
          ) : (
            pendingUsers.map((user: User) => (
              <div
                key={user.id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 rounded-xl border border-border-subtle hover:bg-surface-subtle/50 transition-colors">
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  <img
                    src={user.image_url || '/avatar.png'}
                    alt={`${user.username} profile`}
                    className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-full object-cover border border-border-subtle"
                  />

                  <div className="min-w-0">
                    <h3 className="font-bold text-foreground truncate">{user.username}</h3>
                    <p className="text-xs text-muted break-all">{user.email}</p>
                    <p className="text-xs text-muted truncate">
                      {user.department} • {user.role}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                  <select
                    value={selectedRoles[user.id] ?? ''}
                    onChange={(e) => handleRoleChange(user.id, e.target.value as UserRole)}
                    className="w-full sm:w-auto text-sm sm:text-xs border border-border-subtle rounded-lg px-3 py-2.5 sm:py-2 bg-white">
                    <option value="">Select Role</option>
                    {userroles.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      disabled={isApproving}
                      onClick={() => {
                        const role = selectedRoles[user.id];
                        if (!role) {
                          alert('Please select a role before approving');
                          return;
                        }
                        handleApproveUser(user.id, role);
                      }}
                      className="px-3 sm:px-4 py-2.5 sm:py-2 rounded-lg text-xs font-bold bg-green-500/10 text-green-700 border border-green-500/20 hover:bg-green-600 hover:text-white transition-colors disabled:opacity-50">
                      Approve
                    </button>

                    <button
                      disabled={isRejecting}
                      onClick={() => handleRejectUser(user.id)}
                      className="px-3 sm:px-4 py-2.5 sm:py-2 rounded-lg text-xs font-bold bg-red-500/10 text-red-700 border border-red-500/20 hover:bg-red-600 hover:text-white transition-colors disabled:opacity-50">
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* SECTION 3: APPROVAL/REJECTION AUDIT LOG TABLE */}
      <div className="bg-white rounded-2xl border border-border-subtle shadow-soft overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-border-subtle flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-black text-foreground">Approval Logs</h2>
              {/* <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Auto-Sync
              </span> */}
            </div>
          </div>
        </div>

        <div className="md:hidden p-3 sm:p-4 space-y-3">
          {!Array.isArray(logs) || logs.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">No approval logs available.</div>
          ) : logs.map((log) => {
            const rawLog = log as AuditLogWithRawFields;
            const targetName = log.targetUser?.name || rawLog.target_user_name || log.targetUser?.email || rawLog.target_user_email || 'N/A';
            const targetEmail = log.targetUser?.email || rawLog.target_user_email || '';
            const role = log.assignedRole || rawLog.assigned_role || '—';
            const actionRaw = (log.action || 'INVITATION_SENT').toUpperCase();
            const actorName = log.actionBy?.name || rawLog.action_by_name || 'System';
            const rawDate = log.timestamp || rawLog.created_at;
            const parsedDate = rawDate ? new Date(rawDate) : null;
            const formattedDate = parsedDate && !isNaN(parsedDate.getTime())
              ? parsedDate.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })
              : '—';
            const actionColor = actionRaw === 'APPROVED' ? 'text-green-700 bg-green-500/10 border-green-500/20' : actionRaw === 'REJECTED' ? 'text-red-700 bg-red-500/10 border-red-500/20' : actionRaw === 'PENDING' ? 'text-amber-700 bg-amber-500/10 border-amber-500/20' : 'text-primary bg-primary/10 border-primary/20';
            const actionLabel = actionRaw === 'INVITATION_SENT' || actionRaw === 'INVITATION' || actionRaw === 'INVITED' ? 'Invitation' : actionRaw.replace(/_/g, ' ');
            return (
              <article key={log.id} className="min-w-0 rounded-xl border border-border-subtle bg-white p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground break-words">{targetName}</p>
                    {targetEmail && <p className="text-xs text-muted-foreground break-all mt-0.5">{targetEmail}</p>}
                  </div>
                  <span className={`shrink-0 px-2 py-1 rounded-md border text-[10px] font-bold uppercase tracking-wide ${actionColor}`}>{actionLabel}</span>
                </div>
                <div className="mt-3 pt-3 border-t border-border-subtle grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                  <div><span className="block text-muted-foreground">Assigned role</span><span className="font-medium text-foreground">{role}</span></div>
                  <div><span className="block text-muted-foreground">Action by</span><span className="font-medium text-foreground break-words">{actorName}</span></div>
                  <div className="col-span-2"><span className="block text-muted-foreground">Date &amp; time</span><span className="font-medium text-foreground">{formattedDate}</span></div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border-subtle bg-surface-subtle/30 text-xs text-muted-foreground font-semibold">
                <th className="p-4">Target User</th>
                <th className="p-4">Action</th>
                <th className="p-4">Assigned Role</th>
                <th className="p-4">Action By</th>
                <th className="p-4">Date & Time</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border-subtle text-xs">
              {!Array.isArray(logs) || logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-muted-foreground">
                    No approval logs available.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const rawLog = log as AuditLogWithRawFields;
                  const targetName =
                    log.targetUser?.name ||
                    rawLog.target_user_name ||
                    log.targetUser?.email ||
                    rawLog.target_user_email ||
                    'N/A';
                  const targetEmail = log.targetUser?.email || rawLog.target_user_email || '';
                  const role = log.assignedRole || rawLog.assigned_role || '—';
                  const actionRaw = (log.action || 'INVITATION_SENT').toUpperCase();
                  const actorName = log.actionBy?.name || rawLog.action_by_name || 'System';
                  const actorEmail = log.actionBy?.email || rawLog.action_by_email || '';

                  const rawDate = log.timestamp || rawLog.created_at;
                  let formattedDate = '—';
                  if (rawDate) {
                    const parsed = new Date(rawDate);
                    if (!isNaN(parsed.getTime())) {
                      formattedDate = parsed.toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true,
                      });
                    }
                  }

                  let badgeStyle = 'bg-primary/10 text-primary border border-primary/20';
                  let displayAction = actionRaw.replace(/_/g, ' ');
                  if (actionRaw === 'APPROVED') {
                    badgeStyle = 'bg-green-500/10 text-green-600 border border-green-500/20';
                    displayAction = 'Approved';
                  } else if (actionRaw === 'REJECTED') {
                    badgeStyle = 'bg-red-500/10 text-red-600 border border-red-500/20';
                    displayAction = 'Rejected';
                  } else if (
                    actionRaw === 'INVITATION' ||
                    actionRaw === 'INVITATION_SENT' ||
                    actionRaw === 'INVITED'
                  ) {
                    badgeStyle = 'bg-blue-500/10 text-blue-600 border border-blue-500/20';
                    displayAction = 'Invitation';
                  } else if (actionRaw === 'PENDING') {
                    badgeStyle = 'bg-amber-500/10 text-amber-600 border border-amber-500/20';
                    displayAction = 'Pending';
                  }

                  return (
                    <tr key={log.id} className="hover:bg-surface-subtle/40 transition-all">
                      <td className="p-4">
                        <div className="font-bold text-foreground">{targetName}</div>
                        {targetEmail && (
                          <div className="text-muted-foreground text-[11px]">{targetEmail}</div>
                        )}
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider inline-block ${badgeStyle}`}>
                          {displayAction}
                        </span>
                      </td>
                      <td className="p-4 font-medium text-foreground">{role}</td>
                      <td className="p-4">
                        <div className="font-semibold text-foreground">{actorName}</div>
                        {actorEmail && (
                          <div className="text-muted-foreground text-[11px]">{actorEmail}</div>
                        )}
                      </td>
                      <td className="p-4 text-muted-foreground font-medium">{formattedDate}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}

export default ApprovalPage;
