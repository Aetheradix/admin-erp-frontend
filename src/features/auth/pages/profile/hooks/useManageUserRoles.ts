import { useCallback, useMemo, useState } from 'react';
import { message } from 'antd';
import { recordAuditLog } from '@/services/auditService';
import { useGetRolesQuery } from '@/features/permissions';
import { useUpdateStaffMutation } from '@/features/employees';
import { aggregateRolePermissions, extractUserRoles, SYSTEM_ROLE_PERMISSIONS } from '@/domain/permissions/rbac';
import { useAuth } from '../../../hooks/useAuth';
import type { UserRole } from '@/config/navItems';
import type { ManageUserRolesTarget } from '../types';

interface UseManageUserRolesOptions {
  user: ManageUserRolesTarget;
  onClose: () => void;
  onSaved?: (newRoles: Array<{ id: string | number; name: string }>) => void;
}

function getAssignedRoleNames(user: ManageUserRolesTarget): string[] {
  const assigned = extractUserRoles(user).map((role) => role.name);
  const uniqueNames = Array.from(new Set(assigned));
  return uniqueNames.length > 0 ? uniqueNames : ['Employee'];
}

export function useManageUserRoles({ user, onClose, onSaved }: UseManageUserRolesOptions) {
  const { user: currentAuthUser, updateUser } = useAuth();
  const { data: rolesData, isLoading: isLoadingRoles } = useGetRolesQuery();
  const [updateStaffApi, { isLoading: isUpdatingStaff }] = useUpdateStaffMutation();
  const [selectedUserRoleNames, setSelectedUserRoleNames] = useState<string[]>(() =>
    getAssignedRoleNames(user)
  );
  const roles = useMemo(() => rolesData?.data || [], [rolesData]);

  const availableRoleOptions = useMemo(() => {
    const roleNames = new Map<string, string>();
    Object.keys(SYSTEM_ROLE_PERMISSIONS).forEach((name) => roleNames.set(name.toLowerCase(), name));
    roles.forEach((role) => {
      if (role.name?.trim()) roleNames.set(role.name.trim().toLowerCase(), role.name.trim());
    });
    return Array.from(roleNames.values()).map((name) => ({ value: name, label: name }));
  }, [roles]);

  const previewPermissions = useMemo(() => {
    if (selectedUserRoleNames.length === 0) return [];
    const roleEntries = selectedUserRoleNames.map((name) => {
      const found = roles.find((role) => role.name.toLowerCase() === name.toLowerCase());
      return found || { name, permissions: SYSTEM_ROLE_PERMISSIONS[name] || [] };
    });
    return aggregateRolePermissions(roleEntries, roles);
  }, [selectedUserRoleNames, roles]);

  const roleContributionCounts = useMemo(
    () =>
      Object.fromEntries(
        selectedUserRoleNames.map((name) => {
          const role = roles.find((item) => item.name.toLowerCase() === name.toLowerCase());
          return [name, role?.permissions?.length || SYSTEM_ROLE_PERMISSIONS[name]?.length || 0];
        })
      ),
    [roles, selectedUserRoleNames]
  );

  const handleSave = useCallback(async () => {
    if (!user) return;
    if (selectedUserRoleNames.length === 0) {
      message.error('A user must have at least one assigned role.');
      return;
    }

    const primaryRole = selectedUserRoleNames[0];
    const roleObjects = selectedUserRoleNames.map((name) => {
      const found = roles.find((role) => role.name.toLowerCase() === name.toLowerCase());
      return {
        id: found ? found.id : undefined,
        name: found ? found.name : name,
        is_system: found ? Boolean(found.is_system) : true,
      };
    });
    const validRoleIds = roleObjects
      .map((role) => Number(role.id))
      .filter((id) => !isNaN(id) && id > 0);

    try {
      if (user.id) {
        await updateStaffApi({
          id: user.id,
          role: primaryRole,
          roles: roleObjects,
          roleIds: validRoleIds,
          roleNames: selectedUserRoleNames,
        }).unwrap();
      }
      message.success('User roles updated successfully.');
    } catch (err: unknown) {
      const error = err as { data?: { message?: string }; error?: string };
      message.error(`Failed to save roles: ${error.data?.message || error.error || 'Save failed'}`);
      return;
    }

    if (
      currentAuthUser &&
      (String(currentAuthUser.id) === String(user.id) ||
        currentAuthUser.email?.toLowerCase() === user.email?.toLowerCase())
    ) {
      const effective = aggregateRolePermissions(roleObjects, roles);
      updateUser({ role: primaryRole as UserRole, roles: roleObjects });
      localStorage.setItem('erp_permissions', JSON.stringify(effective));
      localStorage.setItem('erp_roles_list', JSON.stringify(selectedUserRoleNames));
      window.dispatchEvent(
        new CustomEvent('aether_user_updated', {
          detail: { ...currentAuthUser, role: primaryRole, roles: roleObjects },
        })
      );
    }

    recordAuditLog({
      action: 'User Roles Updated (RBAC)',
      category: 'user_management',
      user: currentAuthUser?.username || 'Administrator',
      userEmail: currentAuthUser?.email || '',
      target: user.name || user.email || String(user.id || ''),
      targetEmail: user.email || '',
      status: 'Success',
      details: `Assigned roles [${selectedUserRoleNames.join(', ')}] to user ${user.name || user.email}`,
    });
    onSaved?.(roleObjects.map((role) => ({ id: role.id || role.name, name: role.name })));
    onClose();
  }, [
    currentAuthUser,
    onClose,
    onSaved,
    roles,
    selectedUserRoleNames,
    updateStaffApi,
    updateUser,
    user,
  ]);

  return {
    roles,
    isLoadingRoles,
    isUpdatingStaff,
    selectedUserRoleNames,
    setSelectedUserRoleNames,
    availableRoleOptions,
    previewPermissions,
    roleContributionCounts,
    handleSave,
  };
}
