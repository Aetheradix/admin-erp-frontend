import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatPresenceDisplay,
  formatRelativeTimestamp,
} from '../src/features/presence/utils/presenceFormatters.ts';

const now = Date.parse('2026-12-18T12:00:00Z');

test('formats online and break status without losing the break name', () => {
  assert.equal(formatPresenceDisplay({ status: 'ONLINE', last_active_at: new Date(now).toISOString() }, false, now).headerLabel, 'Online · Active now');
  assert.equal(formatPresenceDisplay({ status: 'ON_LUNCH_BREAK', status_label: 'On Lunch Break' }, false, now).headerLabel, 'On Lunch Break');
  assert.equal(formatPresenceDisplay({ status: 'ON_BREAK', break_type: 'Medical Break' }, false, now).headerLabel, 'On Medical Break');
});

test('formats offline last seen and handles missing timestamps', () => {
  const lastSeen = new Date(now - 30 * 60_000).toISOString();
  assert.equal(formatPresenceDisplay({ status: 'OFFLINE', last_seen_at: lastSeen }, false, now).headerLabel, 'Offline · Last seen 30 minutes ago');
  assert.equal(formatRelativeTimestamp(null, now), null);
  assert.equal(formatRelativeTimestamp('invalid', now), null);
});
