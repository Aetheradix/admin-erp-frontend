import { createContext, useContext } from 'react';
import type { UserPresence } from '@/types/presence';

export interface PresenceContextValue {
  presenceByUserId: Record<number, UserPresence>;
  serverNowMs: number;
  isConnected: boolean;
  sessionId: string;
  getUserPresence: (userId?: number | null, fallback?: UserPresence | null) => UserPresence | null;
  refreshPresence: () => Promise<void>;
}

export const PresenceContext = createContext<PresenceContextValue>({
  presenceByUserId: {},
  serverNowMs: Date.now(),
  isConnected: false,
  sessionId: '',
  getUserPresence: (_uid, fallback = null) => fallback ?? null,
  refreshPresence: async () => {},
});

export const usePresenceContext = () => useContext(PresenceContext);

export const useUserPresence = (
  userId?: number | null,
  fallback?: UserPresence | null
): { presence: UserPresence | null; serverNowMs: number } => {
  const { getUserPresence, serverNowMs } = usePresenceContext();
  return {
    presence: getUserPresence(userId, fallback),
    serverNowMs,
  };
};
