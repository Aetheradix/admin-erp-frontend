import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildSectionAccessMap,
  isSectionAllowed,
  FEATURE_SECTIONS,
} from '../src/domain/permissions/sectionAccess.ts';

const baseInput = (overrides = {}) => ({
  isSuperadmin: false,
  visibleSections: {},
  roleDefinitions: [],
  assignedRoleNames: ['Employee'],
  ...overrides,
});

test('super admin can open every section, even hidden ones', () => {
  const map = buildSectionAccessMap(
    baseInput({ isSuperadmin: true, visibleSections: { Finance: false } })
  );
  for (const section of FEATURE_SECTIONS) {
    assert.equal(map[section], true, `${section} should be allowed for super admin`);
  }
});

test('a section hidden by config is denied regardless of grants', () => {
  const allowed = isSectionAllowed(
    'Finance',
    baseInput({
      visibleSections: { Finance: false },
      roleDefinitions: [{ name: 'Employee', permissions: { finance: true } }],
    })
  );
  assert.equal(allowed, false);
});

test('an explicit grant from any assigned role wins', () => {
  const allowed = isSectionAllowed(
    'Finance',
    baseInput({
      roleDefinitions: [
        { name: 'Employee', permissions: { finance: false } },
        { name: 'Manager', permissions: { finance: true } },
      ],
      assignedRoleNames: ['Employee', 'Manager'],
    })
  );
  assert.equal(allowed, true);
});

test('a unanimous denial blocks the section', () => {
  const allowed = isSectionAllowed(
    'Inventory',
    baseInput({
      roleDefinitions: [
        { name: 'Employee', permissions: { inventory: false } },
        { name: 'Manager', permissions: { inventory: false } },
      ],
      assignedRoleNames: ['Employee', 'Manager'],
    })
  );
  assert.equal(allowed, false);
});

test('sections without a permission key stay open when not hidden', () => {
  assert.equal(isSectionAllowed('Blogs', baseInput()), true);
});

test('sections with no matching role definition fall back to allowed', () => {
  const allowed = isSectionAllowed(
    'Finance',
    baseInput({ roleDefinitions: [{ name: 'SomeoneElse', permissions: { finance: false } }] })
  );
  assert.equal(allowed, true);
});

test('non-map permission payloads (arrays) yield no opinion', () => {
  const allowed = isSectionAllowed(
    'Finance',
    baseInput({
      roleDefinitions: [{ name: 'Employee', permissions: ['finance:view'] }],
      assignedRoleNames: ['Employee'],
    })
  );
  assert.equal(allowed, true);
});
