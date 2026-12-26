import { useMemo } from 'react';
import { useAuth } from '@/features/auth';
import {
  buildSectionAccessMap,
  extractUserRoles,
  isUserSuperadmin,
} from '@/domain/permissions';
import {
  getStoredRoleDefinitions,
  getStoredSectionVisibility,
} from '@/infrastructure/permissions/permissionStorage';

/**
 * Application hook: resolves which feature sections the signed-in user may open.
 *
 * Reads the stored section config and role grants once per user change, then
 * delegates the decision to the pure domain rules (`buildSectionAccessMap`).
 */
export function useSectionAccess(): Record<string, boolean> {
  const { user } = useAuth();

  return useMemo(() => {
    const roleDefinitions = getStoredRoleDefinitions();

    return buildSectionAccessMap({
      isSuperadmin: isUserSuperadmin(user),
      visibleSections: getStoredSectionVisibility(),
      roleDefinitions,
      assignedRoleNames: extractUserRoles(user).map((role) => role.name),
    });
  }, [user]);
}
