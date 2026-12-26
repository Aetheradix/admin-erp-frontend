/**
 * DOMAIN: role classification.
 *
 * Single place that decides what a role *is* — kept separate from
 * `rbac.ts` (permission matching) and `pageAccess.ts` (page visibility).
 */

/** Roles that administer the whole workspace (page/module access). */
export const ADMIN_ROLE_NAMES = ['SuperAdmin', 'Admin', 'HrAdmin'] as const;

/**
 * Roles treated as administrators when editing tasks and projects.
 * Includes collaboration roles (manager, founder) that are not workspace admins.
 */
export const TASK_ADMIN_ROLE_NAMES = [
  'superadmin',
  'admin',
  'founder',
  'hr',
  'hradmin',
  'manager',
] as const;

/** Strips separators/casing so "Super Admin", "superadmin" and "super_admin" compare equal. */
export const normalizeRoleKey = (role: string): string =>
  role.toLowerCase().replace(/[\s_-]/g, '');

/** Is this role a workspace admin? */
export const isAdminRole = (role?: string | null): boolean => {
  if (!role) return false;
  const key = normalizeRoleKey(role);
  return ADMIN_ROLE_NAMES.some((adminRole) => normalizeRoleKey(adminRole) === key);
};

/** Does the role list contain at least one workspace admin? */
export const hasAdminRole = (roles: readonly string[]): boolean =>
  roles.some((role) => isAdminRole(role));

/** Is this role allowed to lead/edit task work? */
export const isTaskAdminRole = (role?: string | null): boolean => {
  if (!role) return false;
  const key = normalizeRoleKey(role);
  return TASK_ADMIN_ROLE_NAMES.some((adminRole) => normalizeRoleKey(adminRole) === key);
};

/** Does the role list contain at least one task-admin role? */
export const hasTaskAdminRole = (roles: readonly string[]): boolean =>
  roles.some((role) => isTaskAdminRole(role));
