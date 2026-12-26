import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Alert, Button, Col, Form, Input, Row, Select } from 'antd';
import { useAuth } from '@/features/auth';
import { usePermission } from '@/features/permissions';
import { isSuperAdmin, getUserRoles } from '@/domain/permissions';
import { usePendingUsers } from '@/hooks/usePendingUsers';
import { useGetRolesQuery } from '@/features/permissions';
import type { AuditLog } from '@/features/auth';
import type { User } from '@/types/auth';
import type { UserRole } from '@/config/navItems';
import { resolveImageUrl } from '@/utils/imageUrl';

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

  const handleSubmitInvite = async () => {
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
      <div className="bg-white rounded-2xl border border-border-subtle shadow-soft p-6">
        <h2 className="text-lg font-black text-foreground">Invite New User</h2>
        <p className="text-xs text-muted-foreground mb-4">
          Send an automated email with temporary credentials and first-time login instructions
          directly to the recipient.
        </p>

        <Form layout="vertical" onFinish={() => void handleSubmitInvite()}>
          <Row gutter={[12, 8]} align="bottom">
            <Col xs={24} md={14}>
              <Form.Item label="Recipient Email" required style={{ marginBottom: 0 }}>
                <Input
                  type="email"
                  placeholder="Recipient Email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={5}>
              <Form.Item label="Assigned Role" style={{ marginBottom: 0 }}>
                <Select
                  value={inviteRole}
                  onChange={(val) => setInviteRole(val as UserRole)}
                  options={userroles.map((role) => ({ value: role, label: role }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={5}>
              <Button
                type="primary"
                htmlType="submit"
                block
                loading={isSendingInvite}
                disabled={isSendingInvite}>
                {isSendingInvite ? 'Sending Email...' : 'Send Invitation'}
              </Button>
            </Col>
          </Row>
        </Form>

        {inviteStatus && (
          <Alert
            type={inviteStatus.type}
            showIcon
            message={inviteStatus.message}
            className="mt-4"
          />
        )}
      </div>

      {/* SECTION 2: PENDING USERS APPROVAL SECTION */}
      <div className="bg-white rounded-2xl border border-border-subtle shadow-soft overflow-hidden">
        <div className="p-6 border-b border-border-subtle">
          <h2 className="text-lg font-black text-foreground">Pending Users</h2>
          <p className="text-xs text-muted-foreground">Approve or reject new user registrations.</p>
        </div>

        <div className="p-6 flex flex-col gap-4">
          {pendingUsers.length === 0 ? (
            <div className="text-center text-sm text-muted py-6">No pending users found</div>
          ) : (
            pendingUsers.map((user: User) => (
              <div
                key={user.id}
                className="flex items-center justify-between p-4 rounded-xl border border-border-subtle hover:bg-surface-subtle/50 transition-all">
                <div className="flex items-center gap-4">
                  <img
                    src={resolveImageUrl(user.image_url) || '/avatar.png'}
                    className="w-12 h-12 rounded-full object-cover border"
                  />

                  <div>
                    <h3 className="font-bold text-foreground">{user.username}</h3>
                    <p className="text-xs text-muted">{user.email}</p>
                    <p className="text-xs text-muted">
                      {user.department} • {user.role}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <select
                    value={selectedRoles[user.id] ?? ''}
                    onChange={(e) => handleRoleChange(user.id, e.target.value as UserRole)}
                    className="text-xs border rounded-lg px-3 py-2">
                    <option value="">Select Role</option>
                    {userroles.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>

                  <div className="flex gap-2">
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
                      className="px-4 py-2 rounded-lg text-xs font-bold bg-green-500/10 text-green-600 border border-green-500/20 hover:bg-green-500 hover:text-white transition-all disabled:opacity-50">
                      Approve
                    </button>

                    <button
                      disabled={isRejecting}
                      onClick={() => handleRejectUser(user.id)}
                      className="px-4 py-2 rounded-lg text-xs font-bold bg-red-500/10 text-red-600 border border-red-500/20 hover:bg-red-500 hover:text-white transition-all disabled:opacity-50">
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
        <div className="p-6 border-b border-border-subtle flex items-center justify-between">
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

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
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
