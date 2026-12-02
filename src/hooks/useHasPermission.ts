import { useAuth } from './useAuth';

/** Reads the active user's aggregated server-backed RBAC permissions. */
export function useHasPermission(permission: string): boolean {
  const { hasPermission } = useAuth();
  return hasPermission(permission);
}
