import { useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import {
  useLoginMutation,
  useLogoutMutation,
  useLazyGetMyPermissionsQuery,
} from '@/features/auth';
import type { User, LoginCredentials, TeamScope } from '@/types/auth';
import type { UserRole } from '@/config/navItems';
import {
  aggregateRolePermissions,
  matchesPermission,
  isUserSuperadmin,
  extractUserRoles,
} from '@/domain/permissions/rbac';
import { getStoredRoleDefinitions } from '@/infrastructure/permissions/permissionStorage';
import { useAppDispatch } from '@/app/store/hooks';
import { apiSlice } from '@/app/store/api/apiSlice';
import { clearAllConversationPassphrases } from '@/utils/chatCrypto';

import { AuthContext } from './AuthContext.base';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const dispatch = useAppDispatch();

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    return !!(token && savedUser && savedUser !== 'undefined');
  });

  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser && savedUser !== 'undefined') {
      try {
        return JSON.parse(savedUser) as User;
      } catch {
        return null;
      }
    }
    return null;
  });

  const userRef = useRef<User | null>(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const [permissions, setPermissions] = useState<string[]>(() => {
    try {
      const savedUserStr = localStorage.getItem('user');
      const savedUser = savedUserStr ? (JSON.parse(savedUserStr) as User) : null;
      const saved = localStorage.getItem('erp_permissions');
      const directPerms = saved ? (JSON.parse(saved) as string[]) : [];
      if (savedUser) {
        const userRoles = extractUserRoles(savedUser);
        return aggregateRolePermissions(userRoles, getStoredRoleDefinitions(), directPerms);
      }
      return directPerms;
    } catch {
      return [];
    }
  });

  const [roles, setRoles] = useState<string[]>(() => {
    try {
      const savedUserStr = localStorage.getItem('user');
      const savedUser = savedUserStr ? (JSON.parse(savedUserStr) as User) : null;
      const saved = localStorage.getItem('erp_roles_list');
      const parsedRoles = saved ? (JSON.parse(saved) as string[]) : [];
      if (savedUser) {
        const userRoles = extractUserRoles(savedUser).map((r) => r.name);
        return Array.from(new Set([...parsedRoles, ...userRoles]));
      }
      return parsedRoles;
    } catch {
      return [];
    }
  });

  const [teamScopes, setTeamScopes] = useState<TeamScope[]>(() => {
    try {
      const saved = localStorage.getItem('erp_team_scopes');
      return saved ? (JSON.parse(saved) as TeamScope[]) : [];
    } catch {
      return [];
    }
  });

  const [isSuperadmin, setIsSuperadmin] = useState<boolean>(() => {
    try {
      const savedUserStr = localStorage.getItem('user');
      if (savedUserStr) {
        const parsed = JSON.parse(savedUserStr) as User;
        return isUserSuperadmin(parsed) || localStorage.getItem('erp_is_superadmin') === 'true';
      }
    } catch {
      return false;
    }
    return false;
  });

  const [isLoading, setIsLoading] = useState(true);

  const [loginApi] = useLoginMutation();
  const [logoutApi] = useLogoutMutation();
  const [fetchMyPermissionsTrigger] = useLazyGetMyPermissionsQuery();

  const clearLocalAuthState = useCallback(() => {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('aether_last_activity');
      localStorage.removeItem('erp_permissions');
      localStorage.removeItem('erp_roles_list');
      localStorage.removeItem('erp_team_scopes');
      localStorage.removeItem('erp_is_superadmin');

      Object.keys(sessionStorage).forEach((k) => {
        if (k.startsWith('aether_form_draft_')) {
          sessionStorage.removeItem(k);
        }
      });
    } catch {
      // Ignore storage access errors in restricted frames
    }

    clearAllConversationPassphrases();
    setIsAuthenticated(false);
    setUser(null);
    setPermissions([]);
    setRoles([]);
    setTeamScopes([]);
    setIsSuperadmin(false);
    dispatch(apiSlice.util.resetApiState());
  }, [dispatch]);

  const fetchPermissions = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const result = await fetchMyPermissionsTrigger().unwrap();
      if (result && result.data) {
        const rawPerms = (result.data.permissions || []) as string[];
        const roleList = (result.data.roles || []) as string[];
        const scopes = (result.data.teamScopes || []) as TeamScope[];
        const currentUser = userRef.current;

        const assignedRoleList = extractUserRoles(result.data.user || currentUser);
        const combinedRoles = Array.from(
          new Set([...roleList, ...assignedRoleList.map((r) => r.name)])
        );

        const effectivePerms = aggregateRolePermissions(
          combinedRoles,
          getStoredRoleDefinitions(),
          rawPerms
        );
        const superadmin =
          Boolean(result.data.isSuperadmin) ||
          isUserSuperadmin(result.data.user || currentUser, combinedRoles);

        setPermissions(effectivePerms);
        setRoles(combinedRoles);
        setTeamScopes(scopes);
        setIsSuperadmin(superadmin);

        localStorage.setItem('erp_permissions', JSON.stringify(effectivePerms));
        localStorage.setItem('erp_roles_list', JSON.stringify(combinedRoles));
        localStorage.setItem('erp_team_scopes', JSON.stringify(scopes));
        localStorage.setItem('erp_is_superadmin', String(superadmin));

        setUser((prev) => {
          if (!prev) return prev;
          const roleObjs = combinedRoles.map((rName) => ({
            id: rName,
            name: rName,
          }));
          const apiUser = (result.data.user || {}) as Partial<User>;
          const updated: User = {
            ...prev,
            ...apiUser,
            role: (prev.role || combinedRoles[0] || 'Employee') as UserRole,
            roles: roleObjs,
            employeeId: apiUser.employee_code || apiUser.employeeId || prev.employeeId,
            employee_id: apiUser.employee_code || apiUser.employee_id || prev.employee_id,
          };
          try {
            localStorage.setItem('user', JSON.stringify(updated));
          } catch {
            // Ignore quota errors
          }
          return updated;
        });
      }
    } catch (err: unknown) {
      console.warn('[RBAC] Could not fetch permissions from /me/permissions:', err);
      const status =
        err && typeof err === 'object' && 'status' in err
          ? (err as { status?: number }).status
          : undefined;
      if (status === 401 || status === 403) {
        setPermissions([]);
        setRoles([]);
        setIsSuperadmin(false);
        localStorage.removeItem('erp_permissions');
        localStorage.removeItem('erp_roles_list');
        localStorage.removeItem('erp_is_superadmin');
        if (status === 401) {
          clearLocalAuthState();
        }
      }
    }
  }, [fetchMyPermissionsTrigger, clearLocalAuthState]);

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      try {
        localStorage.removeItem('aether_last_activity');

        const response = await loginApi(credentials).unwrap();
        if (response && response.token) {
          dispatch(apiSlice.util.resetApiState());
          localStorage.setItem('token', response.token);
          localStorage.setItem('user', JSON.stringify(response.user));
          localStorage.setItem('aether_last_activity', String(Date.now()));
          userRef.current = response.user;
          setIsAuthenticated(true);
          setUser(response.user);

          await fetchPermissions();
        }
      } catch (error) {
        console.error('Login failed:', error);
        throw error;
      }
    },
    [loginApi, dispatch, fetchPermissions]
  );

  /**
   * Called after each onboarding step to persist new token + updated user fields.
   * Does NOT re-fetch permissions (onboarded users will get them on next full login).
   */
  const updateUser = useCallback((partial: Partial<User>, newToken?: string) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...partial };
      localStorage.setItem('user', JSON.stringify(updated));

      if (
        partial.roles !== undefined ||
        partial.role !== undefined ||
        partial.permissions !== undefined
      ) {
        const assignedRoleList = extractUserRoles(updated);
        const partialRoleNames = Array.isArray(partial.roles)
          ? partial.roles.map((r) => (typeof r === 'string' ? r : r.name))
          : [];
        const combinedRoles = Array.from(
          new Set([...assignedRoleList.map((r) => r.name), ...partialRoleNames])
        );
        const effectivePerms = aggregateRolePermissions(
          assignedRoleList,
          getStoredRoleDefinitions(),
          partial.permissions || updated.permissions || []
        );
        const superadmin = isUserSuperadmin(updated, combinedRoles);

        setPermissions(effectivePerms);
        setRoles(combinedRoles);
        setIsSuperadmin(superadmin);

        localStorage.setItem('erp_permissions', JSON.stringify(effectivePerms));
        localStorage.setItem('erp_roles_list', JSON.stringify(combinedRoles));
        localStorage.setItem('erp_is_superadmin', String(superadmin));
      }

      return updated;
    });
    if (newToken) {
      localStorage.setItem('token', newToken);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutApi().unwrap();
    } catch (error) {
      console.warn('Logout API call failed, clearing session locally:', error);
    } finally {
      clearLocalAuthState();
    }
  }, [logoutApi, clearLocalAuthState]);

  const hasPermission = useCallback(
    (permissionKey: string): boolean => {
      const isSuper = isSuperadmin || isUserSuperadmin(user, roles);
      if (isSuper) return true;
      return matchesPermission(permissions, permissionKey, false);
    },
    [isSuperadmin, roles, permissions, user]
  );

  useEffect(() => {
    const handleUserUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<User>;
      if (customEvent.detail) {
        setUser(customEvent.detail);
      } else {
        const raw = localStorage.getItem('user');
        if (raw) {
          try {
            setUser(JSON.parse(raw) as User);
          } catch {
            // Ignore malformed local user cache
          }
        }
      }
    };
    window.addEventListener('aether_user_updated', handleUserUpdate);
    window.addEventListener('auth_user_updated', handleUserUpdate);
    return () => {
      window.removeEventListener('aether_user_updated', handleUserUpdate);
      window.removeEventListener('auth_user_updated', handleUserUpdate);
    };
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchPermissions().finally(() => {
        setIsLoading(false);
      });
    } else {
      setIsLoading(false);
    }
  }, [fetchPermissions]);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        user,
        permissions,
        roles,
        teamScopes,
        isSuperadmin,
        hasPermission,
        refreshPermissions: fetchPermissions,
        login,
        logout,
        isLoading,
        updateUser,
      }}>
      {children}
    </AuthContext.Provider>
  );
};
