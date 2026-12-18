import type { User } from '@/types/auth';

/**
 * DOMAIN: page-level access rules.
 *
 * Pure decision logic — no localStorage, no events, no network. The stored
 * permission map is supplied by the caller (infrastructure), which keeps these
 * rules testable and framework independent.
 */

/** Map of page path → role ids allowed to see that page. */
export type PagePermissionMap = Record<string, string[]>;

export interface PageRoleDefinition {
  id: string;
  label: string;
  isSuperAdmin?: boolean;
}

export const AVAILABLE_ROLES: PageRoleDefinition[] = [
  { id: 'SuperAdmin', label: 'Super Admin', isSuperAdmin: true },
  { id: 'Admin', label: 'Admin' },
  { id: 'HrAdmin', label: 'HR' },
  { id: 'FinanceAdmin', label: 'Finance' },
  { id: 'Manager', label: 'Manager' },
  { id: 'Employee', label: 'Employee' },
];

const STANDARD_ROLE_IDS = ['SuperAdmin', 'Admin', 'HrAdmin', 'FinanceAdmin', 'Employee', 'Manager'];

/**
 * Normalizes user role or role identifier to standard comparison keys.
 */
export const normalizeRole = (roleStr: string | undefined): string => {
  if (!roleStr) return '';
  const clean = roleStr.toLowerCase().replace(/[\s_-]/g, '');
  if (clean === 'superadmin') return 'SuperAdmin';
  if (clean === 'admin') return 'Admin';
  if (clean === 'hr' || clean === 'hradmin' || clean === 'humanresources') return 'HrAdmin';
  if (clean === 'finance' || clean === 'financeadmin') return 'FinanceAdmin';
  if (clean === 'manager') return 'Manager';
  if (
    clean === 'employee' ||
    clean === 'staff' ||
    clean === 'user' ||
    clean === 'regular' ||
    clean === 'normal' ||
    clean === 'viewer'
  ) {
    return 'Employee';
  }
  return roleStr;
};

/**
 * Check if the given user is a Super Admin.
 * Handles role names, designations, and legacy casing.
 */
export const isSuperAdmin = (user: User | null | undefined): boolean => {
  if (!user) return false;
  if (normalizeRole(user.role || '') === 'SuperAdmin') return true;
  const designation = (user.designation || '').toLowerCase();
  return designation.includes('super admin') || designation.includes('superadmin');
};

/**
 * Extracts all assigned normalized roles from a user object.
 */
export const getUserRoles = (user: User | null | undefined): string[] => {
  if (!user) return [];
  const roles: string[] = [];
  if (user.role) roles.push(String(user.role));
  if (Array.isArray(user.roles)) {
    user.roles.forEach((role) => {
      if (typeof role === 'string') roles.push(role);
      else if (role && typeof role === 'object' && 'name' in role && role.name) {
        roles.push(String(role.name));
      }
    });
  }
  if (roles.length === 0) {
    roles.push('Employee');
  }
  return [...new Set(roles.map(normalizeRole))];
};

/**
 * Active allowed roles for a page path. SuperAdmin is always included.
 * Falls back to the nav-item defaults or the standard role set.
 */
export const getEffectivePageRoles = (
  path: string,
  storedPermissions: PagePermissionMap,
  defaultRoles?: string[]
): string[] => {
  const stored = storedPermissions[path];
  if (Array.isArray(stored)) {
    return stored.includes('SuperAdmin') ? stored : ['SuperAdmin', ...stored];
  }

  const defaults =
    defaultRoles && defaultRoles.length > 0 ? defaultRoles : STANDARD_ROLE_IDS;
  return defaults.includes('SuperAdmin') ? defaults : ['SuperAdmin', ...defaults];
};

/**
 * Checks whether a specific role (e.g. Employee) is allowed to access a page path.
 */
export const isRoleAllowedForPage = (
  path: string,
  roleId: string,
  storedPermissions: PagePermissionMap,
  defaultRoles?: string[]
): boolean => {
  if (normalizeRole(roleId) === 'SuperAdmin') return true;
  const allowedRoles = getEffectivePageRoles(path, storedPermissions, defaultRoles);
  const targetNorm = normalizeRole(roleId);
  return allowedRoles.some((r) => normalizeRole(r) === targetNorm);
};

/** Map of route prefix -> RBAC permission key. Sorted by specificity when matching. */
export const ROUTE_RBAC_MAP: Record<string, string> = {
  '/users': 'user:view',
  '/org/approvals': 'user:view',
  '/org': 'organization:view',
  '/teams': 'team:view',
  '/staff': 'user:view',
  '/settings/roles': 'role:view',
  '/settings/audit-log': 'audit:view',
  '/finance/payroll': 'payroll:view',
  '/finance/invoices': 'invoice:view',
  '/finance/expenses': 'expense:view',
  '/finance/audit': 'finance:manage',
  '/tasks': 'task:view',
  '/projects': 'task:view',
  '/inventory': 'inventory:view',
  '/events': 'event:view',
  '/resource-booking': 'resource:view',
  '/benefits-perks': 'perk:view',
};

/** Returns the most specific RBAC permission key matching a route pathname, if any. */
export const getRouteRequiredPermission = (pathname: string): string | undefined => {
  const matchedPrefix = Object.keys(ROUTE_RBAC_MAP)
    .filter((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
    .sort((a, b) => b.length - a.length)[0];
  return matchedPrefix ? ROUTE_RBAC_MAP[matchedPrefix] : undefined;
};

/**
 * Checks whether the current user has access to a given page path.
 * Super Admin always has full access.
 */
export const canAccessPage = (
  pagePath: string,
  user: User | null | undefined,
  storedPermissions: PagePermissionMap,
  defaultRoles?: string[]
): boolean => {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;

  const allowedRoles = getEffectivePageRoles(pagePath, storedPermissions, defaultRoles).map(
    normalizeRole
  );
  const userRoles = getUserRoles(user);

  return userRoles.some((uRole) => allowedRoles.includes(uRole));
};
