import test from 'node:test';
import assert from 'node:assert/strict';

import {
  aggregateRolePermissions,
  extractUserRoles,
  isUserSuperadmin,
  matchesPermission,
} from '../src/domain/permissions/rbac.ts';
import { getUserRoles, normalizeRole } from '../src/domain/permissions/pageAccess.ts';
import { hasAdminRole, hasTaskAdminRole, isAdminRole } from '../src/domain/permissions/roles.ts';

test('matchesPermission accepts the super-admin wildcard', () => {
  assert.equal(matchesPermission(['*'], 'finance:manage'), true);
});

test('matchesPermission accepts exact and case-insensitive matches', () => {
  assert.equal(matchesPermission(['user:view'], 'user:view'), true);
  assert.equal(matchesPermission(['User:View'], 'user:view'), true);
});

test('matchesPermission resolves known aliases', () => {
  assert.equal(matchesPermission(['View Users'], 'user:view'), true);
});

test('matchesPermission matches fuzzily across formats', () => {
  assert.equal(matchesPermission(['view_users'], 'View Users'), true);
});

test('matchesPermission rejects unknown permissions', () => {
  assert.equal(matchesPermission(['user:view'], 'payroll:manage'), false);
  assert.equal(matchesPermission([], 'user:view'), false);
});

test('aggregateRolePermissions unions permissions across roles', () => {
  const permissions = aggregateRolePermissions(
    [
      { name: 'Employee', permissions: ['profile:view'] },
      { name: 'Manager', permissions: ['team:manage'] },
    ],
    []
  );
  assert.ok(permissions.includes('profile:view'));
  assert.ok(permissions.includes('team:manage'));
});

test('aggregateRolePermissions includes direct user permissions', () => {
  const permissions = aggregateRolePermissions(['Employee'], [], ['audit:view']);
  assert.ok(permissions.includes('audit:view'));
});

test('aggregateRolePermissions falls back to system role defaults', () => {
  const permissions = aggregateRolePermissions(['HrAdmin'], []);
  assert.ok(permissions.includes('user:create'));
});

test('aggregateRolePermissions expands aliases of supplied definitions', () => {
  const permissions = aggregateRolePermissions(
    ['Custom Role'],
    [{ name: 'Custom Role', permissions: ['user:view'] }]
  );
  assert.ok(permissions.includes('user:view'));
  assert.ok(permissions.includes('View Users'));
});

test('extractUserRoles keeps raw role names and de-duplicates', () => {
  const roles = extractUserRoles({
    role: 'HR Admin',
    roles: ['Finance', { id: 9, name: 'Manager' }, 'finance'],
  });
  const names = roles.map((r) => r.name);
  assert.deepEqual(names, ['Finance', 'Manager', 'HR Admin']);
});

test('extractUserRoles falls back to Employee', () => {
  assert.deepEqual(
    extractUserRoles({}).map((r) => r.name),
    ['Employee']
  );
});

test('isUserSuperadmin detects role and designation variants', () => {
  assert.equal(isUserSuperadmin({ role: 'Super Admin' }), true);
  assert.equal(isUserSuperadmin({ role: 'Employee', designation: 'SuperAdmin' }), true);
  assert.equal(isUserSuperadmin({ roles: [{ name: 'superadmin' }] }), true);
  assert.equal(isUserSuperadmin({ role: 'Employee' }), false);
});

test('normalizeRole maps legacy role spellings to canonical ids', () => {
  assert.equal(normalizeRole('super admin'), 'SuperAdmin');
  assert.equal(normalizeRole('HR'), 'HrAdmin');
  assert.equal(normalizeRole('finance'), 'FinanceAdmin');
  assert.equal(normalizeRole('Staff'), 'Employee');
});

test('getUserRoles normalises and de-duplicates assigned roles', () => {
  const roles = getUserRoles({ role: 'Staff', roles: ['HR', 'Staff'] });
  assert.deepEqual(roles, ['Employee', 'HrAdmin']);
});

test('isAdminRole recognises workspace admins and rejects others', () => {
  assert.equal(isAdminRole('Super Admin'), true);
  assert.equal(isAdminRole('hradmin'), true);
  assert.equal(isAdminRole('FinanceAdmin'), false);
  assert.equal(isAdminRole(null), false);
  assert.equal(hasAdminRole(['Employee', 'Admin']), true);
  assert.equal(hasAdminRole(['Employee']), false);
});

test('hasTaskAdminRole keeps collaboration roles in the task-admin set', () => {
  assert.equal(hasTaskAdminRole(['Manager']), true);
  assert.equal(hasTaskAdminRole(['Founder']), true);
  assert.equal(hasTaskAdminRole(['Employee']), false);
});
