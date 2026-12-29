import { useUserPresence } from '../context/PresenceContext';
import { PresenceDot, PresenceStatusText } from './PresenceIndicator';

export function ChatPresenceDot({ userId, size = 11 }: { userId?: number | null; size?: number }) {
  const { presence } = useUserPresence(userId);
  if (!presence) return null;
  return (
    <span className="absolute bottom-0 right-0 flex">
      <PresenceDot presence={presence} size={size} />
    </span>
  );
}

export function ChatPresenceLabel({
  userId,
  variant = 'list',
}: {
  userId?: number | null;
  variant?: 'list' | 'header';
}) {
  const { presence, serverNowMs } = useUserPresence(userId);
  if (!presence) return <span className="text-xs text-muted">Presence unavailable</span>;
  return <PresenceStatusText presence={presence} serverNowMs={serverNowMs} variant={variant} />;
}
