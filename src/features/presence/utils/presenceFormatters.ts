import type { PresenceStatusCode, UserPresence } from '@/types/presence';

export const PRESENCE_TIMINGS = {
  HEARTBEAT_INTERVAL_MS: 25_000,
  SNAPSHOT_REFRESH_MS: 15_000,
  AWAY_IDLE_TIMEOUT_MS: 120_000,
  ACTIVITY_THROTTLE_MS: 15_000,
  RELATIVE_TICK_MS: 30_000,
} as const;

export type PresenceBadgeKind = 'online' | 'away' | 'lunch' | 'tea' | 'break' | 'offline';

export interface FormattedPresenceDisplay {
  status: PresenceStatusCode;
  badgeKind: PresenceBadgeKind;
  dotColor: string;
  dotTailwind: string;
  textColor: string;
  primaryLabel: string;
  secondaryLabel: string;
  listLabel: string;
  headerLabel: string;
}

const getCalendarDayDiff = (targetDate: Date, nowDate: Date): number => {
  const startTarget = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
  const startNow = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
  return Math.round((startNow.getTime() - startTarget.getTime()) / 86_400_000);
};

/**
 * Formats an ISO timestamp relative to server-synchronized current time
 * using the user's current ERP/browser timezone.
 */
export const formatRelativeTimestamp = (
  isoTimestamp: string | null | undefined,
  nowMs: number = Date.now()
): string | null => {
  if (!isoTimestamp) return null;
  const parsedMs = Date.parse(isoTimestamp);
  if (!Number.isFinite(parsedMs)) return null;

  const diffSec = Math.max(0, Math.floor((nowMs - parsedMs) / 1000));
  if (diffSec < 60) {
    return 'just now';
  }

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return diffMin === 1 ? '1 minute ago' : `${diffMin} minutes ago`;
  }

  const targetDate = new Date(parsedMs);
  const nowDate = new Date(nowMs);
  const dayDiff = getCalendarDayDiff(targetDate, nowDate);

  if (dayDiff === 1) {
    return 'yesterday';
  }

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24 && dayDiff === 0) {
    return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
  }

  if (dayDiff > 1 && dayDiff < 7) {
    return `${dayDiff} days ago`;
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(targetDate);
};

export const formatPresenceDisplay = (
  presence: Partial<UserPresence> | null | undefined,
  fallbackIsOnline?: boolean,
  nowMs: number = Date.now()
): FormattedPresenceDisplay => {
  const status: PresenceStatusCode =
    presence?.status ?? (fallbackIsOnline ? 'ONLINE' : 'OFFLINE');

  if (status === 'ON_LUNCH_BREAK') {
    const label = presence?.status_label || 'On Lunch Break';
    return {
      status,
      badgeKind: 'lunch',
      dotColor: '#f97316',
      dotTailwind: 'bg-orange-500',
      textColor: '#ea580c',
      primaryLabel: label,
      secondaryLabel: 'Lunch Break',
      listLabel: label,
      headerLabel: label,
    };
  }

  if (status === 'ON_TEA_BREAK') {
    const label = presence?.status_label || 'On Tea Break';
    return {
      status,
      badgeKind: 'tea',
      dotColor: '#f59e0b',
      dotTailwind: 'bg-amber-500',
      textColor: '#d97706',
      primaryLabel: label,
      secondaryLabel: 'Tea Break',
      listLabel: label,
      headerLabel: label,
    };
  }

  if (status === 'ON_BREAK') {
    const breakName = presence?.break_type?.trim();
    const label =
      presence?.status_label ||
      (breakName
        ? /^on\s+/i.test(breakName)
          ? breakName
          : `On ${breakName}`
        : 'On Break');
    return {
      status,
      badgeKind: 'break',
      dotColor: '#f59e0b',
      dotTailwind: 'bg-amber-500',
      textColor: '#d97706',
      primaryLabel: label,
      secondaryLabel: breakName || 'Break',
      listLabel: label,
      headerLabel: label,
    };
  }

  if (status === 'ONLINE') {
    // ONLINE already means the server observed activity in the recent window.
    const activeText = 'Active now';
    return {
      status,
      badgeKind: 'online',
      dotColor: '#22c55e',
      dotTailwind: 'bg-emerald-500',
      textColor: '#16a34a',
      primaryLabel: 'Online',
      secondaryLabel: activeText,
      listLabel: 'Online · Active now',
      headerLabel: `Online · ${activeText}`,
    };
  }

  if (status === 'AWAY') {
    const relActive = formatRelativeTimestamp(presence?.last_active_at, nowMs);
    const activeText =
      !relActive || relActive === 'just now' ? '' : `Active ${relActive}`;
    return {
      status,
      badgeKind: 'away',
      dotColor: '#eab308',
      dotTailwind: 'bg-yellow-500',
      textColor: '#ca8a04',
      primaryLabel: 'Away',
      secondaryLabel: activeText,
      listLabel: activeText ? `Away · ${activeText}` : 'Away',
      headerLabel: activeText ? `Away · ${activeText}` : 'Away',
    };
  }

  // OFFLINE
  const relSeen = formatRelativeTimestamp(presence?.last_seen_at, nowMs);
  const lastSeenLabel = relSeen ? `Last seen ${relSeen}` : 'Offline';
  return {
    status: 'OFFLINE',
    badgeKind: 'offline',
    dotColor: '#94a3b8',
    dotTailwind: 'bg-slate-400',
    textColor: 'var(--text-muted, #64748b)',
    primaryLabel: 'Offline',
    secondaryLabel: lastSeenLabel,
    listLabel: relSeen ? `Offline · ${lastSeenLabel}` : 'Offline',
    headerLabel: relSeen ? `Offline · ${lastSeenLabel}` : 'Offline',
  };
};
