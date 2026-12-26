import React from 'react';
import { Coffee, UtensilsCrossed } from 'lucide-react';
import type { UserPresence } from '@/types/presence';
import { formatPresenceDisplay } from '../utils/presenceFormatters';

interface PresenceDotProps {
  presence?: Partial<UserPresence> | null;
  fallbackIsOnline?: boolean;
  size?: number;
  className?: string;
}

/**
 * Circular status badge overlaid on avatars in Chat user lists and headers.
 */
export const PresenceDot: React.FC<PresenceDotProps> = ({
  presence,
  fallbackIsOnline,
  size = 10,
  className = '',
}) => {
  const display = formatPresenceDisplay(presence, fallbackIsOnline);

  return (
    <span
      title={display.headerLabel}
      aria-label={display.headerLabel}
      className={`inline-block rounded-full ${display.dotTailwind} ${className}`}
      style={{
        width: size,
        height: size,
        border: '2px solid var(--surface, #fff)',
        boxSizing: 'border-box',
      }}
    />
  );
};

interface PresenceStatusTextProps {
  presence?: Partial<UserPresence> | null;
  fallbackIsOnline?: boolean;
  serverNowMs?: number;
  variant?: 'list' | 'header';
  className?: string;
}

/**
 * WhatsApp-style status line showing dot/break icon and real-time label
 * (Online / Active now, Away, On Lunch Break, On Tea Break, Last seen ...).
 */
export const PresenceStatusText: React.FC<PresenceStatusTextProps> = ({
  presence,
  fallbackIsOnline,
  serverNowMs,
  variant = 'list',
  className = '',
}) => {
  const display = formatPresenceDisplay(presence, fallbackIsOnline, serverNowMs);
  const label = variant === 'header' ? display.headerLabel : display.listLabel;

  return (
    <span
      className={`inline-flex items-center gap-1.5 min-w-0 truncate ${className}`}
      style={{ color: display.textColor }}
      title={display.headerLabel}>
      {display.badgeKind === 'lunch' ? (
        <UtensilsCrossed size={11} className="shrink-0" />
      ) : display.badgeKind === 'tea' || display.badgeKind === 'break' ? (
        <Coffee size={11} className="shrink-0" />
      ) : (
        <span
          className={`inline-block rounded-full shrink-0 ${display.dotTailwind}`}
          style={{ width: 7, height: 7 }}
        />
      )}
      <span className="truncate">{label}</span>
    </span>
  );
};
