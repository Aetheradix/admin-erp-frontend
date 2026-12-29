/**
 * DOMAIN: feature-section access rules.
 *
 * Decides whether a user may enter a top-level feature section (Blogs, Finance,
 * Inventory …). Pure: the caller supplies the stored section visibility, the
 * stored role definitions and the user's assigned role names.
 */

export const FEATURE_SECTIONS = [
  'Blogs',
  'Gallery',
  'Events',
  'Careers',
  'Attendance',
  'Finance',
  'Grievances',
  'Guest Pass',
  'Resource Booking',
  'Inventory',
] as const;

export type FeatureSection = (typeof FEATURE_SECTIONS)[number];

/** Feature label → permission key checked against the stored role grants. */
const SECTION_PERMISSION_KEYS: Record<string, string> = {
  'resource booking': 'resource_booking',
  organization: 'users',
  teams: 'users',
  team: 'users',
  tasks: 'projects',
  finance: 'finance',
  inventory: 'inventory',
  settings: 'settings',
  analytics: 'reports',
};

/** Role as persisted in `erp_roles` for section-level feature grants. */
export interface SectionRoleDefinition {
  name?: string;
  permissions?: unknown;
}

export interface SectionAccessInput {
  isSuperadmin: boolean;
  /** `visibleSections` from `erp_sections_config`; `false` hides the section. */
  visibleSections: Record<string, boolean>;
  roleDefinitions: SectionRoleDefinition[];
  assignedRoleNames: string[];
}

const resolvePermissionKey = (section: string): string | undefined =>
  SECTION_PERMISSION_KEYS[section.toLowerCase()];

/**
 * Reads a tri-state feature grant (`true` = granted, `false` = denied,
 * `undefined` = not specified). Non-map permission payloads (e.g. arrays)
 * yield `undefined`, which the caller treats as "no opinion".
 */
const readGrant = (permissions: unknown, permissionKey: string): boolean | undefined => {
  if (!permissions || typeof permissions !== 'object') return undefined;
  const value = (permissions as Record<string, unknown>)[permissionKey];
  if (value === true) return true;
  if (value === false) return false;
  return undefined;
};

/**
 * Whether the given feature section is available to the user.
 * Super admins always pass; a section explicitly hidden by config never does;
 * otherwise any assigned role granting the feature wins over a denial.
 */
export const isSectionAllowed = (
  section: string,
  input: SectionAccessInput
): boolean => {
  const { isSuperadmin, visibleSections, roleDefinitions, assignedRoleNames } = input;
  if (isSuperadmin) return true;
  if (visibleSections[section] === false) return false;

  const permissionKey = resolvePermissionKey(section);
  if (!permissionKey) return true;

  const assignedRoles = roleDefinitions.filter((role) =>
    assignedRoleNames.some((name) => name.toLowerCase() === role.name?.toLowerCase())
  );
  if (assignedRoles.length === 0) return true;

  const hasExplicitGrant = assignedRoles.some(
    (role) => readGrant(role.permissions, permissionKey) === true
  );
  if (hasExplicitGrant) return true;

  const allDenied = assignedRoles.every(
    (role) => readGrant(role.permissions, permissionKey) === false
  );
  return !allDenied;
};

/** Builds the feature → allowed map used by the router. */
export const buildSectionAccessMap = (
  input: SectionAccessInput
): Record<string, boolean> => {
  const map: Record<string, boolean> = {};
  for (const section of FEATURE_SECTIONS) {
    map[section] = isSectionAllowed(section, input);
  }
  return map;
};
