import { createContext, useContext } from 'react';
import type { UserPresence } from '@/types/presence';

export type SocketEventHandler<T = unknown> = (payload: T) => void;

export interface PresenceContextValue {
  presenceByUserId: Record<number, UserPresence>;
  serverNowMs: number;
  isConnected: boolean;
  sessionId: string;
  getUserPresence: (userId?: number | null, fallback?: UserPresence | null) => UserPresence | null;
  refreshPresence: () => Promise<void>;
  subscribeSocketEvent: <T = unknown>(
    event: string,
    handler: SocketEventHandler<T>
  ) => () => void;
  emitSocketEvent: (event: string, payload?: unknown) => void;
}

export const PresenceContext = createContext<PresenceContextValue>({
  presenceByUserId: {},
  serverNowMs: Date.now(),
  isConnected: false,
  sessionId: '',
  getUserPresence: (_uid, fallback = null) => fallback ?? null,
  refreshPresence: async () => {},
  subscribeSocketEvent: () => () => {},
  emitSocketEvent: () => {},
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
