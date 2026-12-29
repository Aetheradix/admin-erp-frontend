import { Dialog } from '@/shared/components/ui/composed/Dialog';
import { Button } from '@/shared/components/ui/primitives/Button';
import { Select as AntSelect, Tag } from 'antd';
import { Check, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { useManageUserRoles } from '../hooks/useManageUserRoles';
import type { ManageUserRolesModalProps, ManageUserRolesTarget } from '../types';

export type { ManageUserRolesModalProps } from '../types';

export function ManageUserRolesModal(props: ManageUserRolesModalProps) {
  const { visible, onClose, user, onSaved } = props;

  return (
    <Dialog
      visible={visible}
      onHide={onClose}
      header="Manage User Roles & RBAC"
      className="max-w-2xl w-full">
      {visible && user && (
        <ManageUserRolesContent
          key={JSON.stringify([user.id, user.role, user.roles])}
          user={user}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  );
}

function ManageUserRolesContent({
  user,
  onClose,
  onSaved,
}: {
  user: ManageUserRolesTarget;
  onClose: () => void;
  onSaved?: ManageUserRolesModalProps['onSaved'];
}) {
  const {
    isLoadingRoles,
    isUpdatingStaff,
    selectedUserRoleNames,
    setSelectedUserRoleNames,
    availableRoleOptions,
    previewPermissions,
    roleContributionCounts,
    handleSave,
  } = useManageUserRoles({ user, onClose, onSaved });
  const displayName = user.name || user.username || user.email || 'User';

  return (
    <>
      <div className="space-y-4 pt-2">
        <div className="p-4 rounded-2xl bg-surface-subtle border border-border-subtle flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-black text-sm">
              {displayName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h4 className="text-sm font-black text-foreground">{displayName}</h4>
              <p className="text-xs text-muted-foreground">
                {user.email} • {user.department || 'Staff'}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
              Assigned Roles
            </div>
            <span className="text-xs font-black text-primary">
              {selectedUserRoleNames.length} Role{selectedUserRoleNames.length !== 1 ? 's' : ''}{' '}
              Active
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-primary" />
              <span>Assign Roles (Multiple Roles Supported) *</span>
            </label>
            <span className="text-[11px] text-muted-foreground">Select one or more roles</span>
          </div>
          <AntSelect
            mode="multiple"
            value={selectedUserRoleNames}
            onChange={setSelectedUserRoleNames}
            options={availableRoleOptions}
            loading={isLoadingRoles}
            placeholder="Select roles to assign to user..."
            className="w-full text-xs"
            style={{ minHeight: 38 }}
          />
        </div>

        <div className="p-4 rounded-2xl bg-card border border-primary/20 bg-primary/5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-primary font-bold text-xs">
              <Sparkles className="w-4 h-4 text-primary" />
              <span>Aggregated Permissions (Role Inheritance Union)</span>
            </div>
            <Tag color="blue" className="font-bold text-xs rounded-full border-0">
              {previewPermissions.length} Combined Permissions
            </Tag>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Effective permissions are derived from all roles assigned to this user. The user
            inherits the combined union of permissions from each role (e.g. Role A granting{' '}
            <span className="font-semibold text-foreground">View Users, Edit Users</span> combined
            with Role B granting{' '}
            <span className="font-semibold text-foreground">Manage Reports, Delete Reports</span>{' '}
            gives all four permissions).
          </p>
          <div className="space-y-1.5 pt-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
              Assigned Role Breakdown:
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedUserRoleNames.map((roleName) => {
                const count = roleContributionCounts[roleName] || 0;
                return (
                  <div
                    key={roleName}
                    className="px-2.5 py-1 rounded-xl bg-surface-elevated border border-border-subtle flex items-center gap-1.5 text-xs shadow-2xs">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <span className="font-bold text-foreground">{roleName}</span>
                    <span className="text-[10px] text-muted-foreground font-semibold">
                      ({count} perms)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="pt-2 border-t border-border/50">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground mb-1.5">
              Effective Combined Permissions ({previewPermissions.length}):
            </div>
            <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1 p-2 rounded-xl bg-surface-subtle/80 border border-border-subtle">
              {previewPermissions.map((permission, index) => (
                <span
                  key={`${permission}-${index}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-elevated text-[10px] font-bold text-foreground border border-border-subtle">
                  <Check className="w-3 h-3 text-success shrink-0" />
                  {permission}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-border/60">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSave}
            disabled={isUpdatingStaff || selectedUserRoleNames.length === 0}
            className="gap-2 font-bold">
            <ShieldCheck className="w-4 h-4" />
            {isUpdatingStaff ? 'Saving Changes...' : 'Save Role Assignments'}
          </Button>
        </div>
      </div>
    </>
  );
}
