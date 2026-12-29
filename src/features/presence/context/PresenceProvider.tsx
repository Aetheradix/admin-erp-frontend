import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { API_BASE_URL, API_URL } from '@/config/env';
import type { UserPresence } from '@/types/presence';
import { getOrCreateTabSessionId } from '../utils/sessionStorage';
import { PRESENCE_TIMINGS } from '../utils/presenceFormatters';
import { PresenceContext, type PresenceContextValue, type SocketEventHandler } from './PresenceContext';

interface PresenceProviderProps {
  children: React.ReactNode;
}

const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem('token');
  } catch {
    return null;
  }
};

export const PresenceProvider: React.FC<PresenceProviderProps> = ({ children }) => {
  const [sessionId] = useState<string>(() => getOrCreateTabSessionId());
  const [presenceByUserId, setPresenceByUserId] = useState<Record<number, UserPresence>>({});
  const [isConnected, setIsConnected] = useState(false);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [tickNowMs, setTickNowMs] = useState(() => Date.now());

  const socketRef = useRef<Socket | null>(null);
  const socketListenersRef = useRef<Map<string, Set<SocketEventHandler>>>(new Map());
  const lastActivitySentMsRef = useRef<number>(0);
  const lastInteractionMsRef = useRef<number>(0);
  const isLocallyIdleRef = useRef<boolean>(false);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatLoopMsRef = useRef<number>(0);
  const closingSentRef = useRef<boolean>(false);
  const snapshotInFlightRef = useRef(false);
  const lastSnapshotMsRef = useRef(0);

  const syncClockOffset = useCallback((serverTimeIso?: string | null) => {
    if (!serverTimeIso) return;
    const serverMs = Date.parse(serverTimeIso);
    if (!Number.isFinite(serverMs)) return;
    setClockOffsetMs(serverMs - Date.now());
  }, []);

  const mergePresenceList = useCallback(
    (list: UserPresence[]) => {
      if (!Array.isArray(list) || list.length === 0) return;
      const sampleTime = list.find((p) => p?.server_time)?.server_time;
      if (sampleTime) syncClockOffset(sampleTime);

      setPresenceByUserId((prev) => {
        const next = { ...prev };
        for (const item of list) {
          if (item && typeof item.user_id === 'number') {
            const existing = next[item.user_id];
            if (!existing || Date.parse(item.server_time) >= Date.parse(existing.server_time)) {
              next[item.user_id] = item;
            }
          }
        }
        return next;
      });
    },
    [syncClockOffset]
  );

  const applySingleUpdate = useCallback(
    (item: UserPresence | null | undefined) => {
      if (!item || typeof item.user_id !== 'number') return;
      if (item.server_time) syncClockOffset(item.server_time);
      setPresenceByUserId((prev) => {
        const existing = prev[item.user_id];
        if (existing && Date.parse(existing.server_time) > Date.parse(item.server_time)) return prev;
        return { ...prev, [item.user_id]: item };
      });
    },
    [syncClockOffset]
  );

  const postPresenceHttp = useCallback(
    async (
      endpoint: string,
      payload: Record<string, unknown>,
      options: { keepalive?: boolean } = {}
    ): Promise<UserPresence | null> => {
      const token = getAuthToken();
      if (!token) return null;
      try {
        const res = await fetch(`${API_URL}/presence${endpoint}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ sessionId, ...payload }),
          keepalive: options.keepalive,
        });
        if (!res.ok) return null;
        const json = (await res.json()) as { success?: boolean; data?: UserPresence };
        if (json?.data) {
          applySingleUpdate(json.data);
          return json.data;
        }
      } catch {
        // Network disconnect handled automatically by heartbeat expiry & online recovery
      }
      return null;
    },
    [applySingleUpdate, sessionId]
  );

  const fetchPresenceSnapshot = useCallback(async () => {
    const token = getAuthToken();
    if (!token || snapshotInFlightRef.current) return;
    snapshotInFlightRef.current = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    try {
      const res = await fetch(`${API_URL}/presence/users`, {
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) return;
      const json = (await res.json()) as { success?: boolean; data?: UserPresence[] };
      if (Array.isArray(json?.data)) {
        lastSnapshotMsRef.current = Date.now();
        mergePresenceList(json.data);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      clearTimeout(timeout);
      snapshotInFlightRef.current = false;
    }
  }, [mergePresenceList]);

  const sendPresenceSignal = useCallback(
    (
      event: 'heartbeat' | 'activity' | 'visibility' | 'idle',
      payload: Record<string, unknown>
    ) => {
      const socket = socketRef.current;
      if (socket && socket.connected) {
        socket.emit(
          `presence:${event}`,
          { sessionId, ...payload },
          (ack?: { ok?: boolean; data?: UserPresence }) => {
            if (ack?.ok && ack.data) {
              applySingleUpdate(ack.data);
            }
          }
        );
        return;
      }
      const route = event === 'visibility' ? '/heartbeat' : `/${event}`;
      void postPresenceHttp(route, payload);
    },
    [applySingleUpdate, postPresenceHttp, sessionId]
  );

  useEffect(() => {
    const token = getAuthToken();
    if (!token) return;

    closingSentRef.current = false;
    lastInteractionMsRef.current = Date.now();
    heartbeatLoopMsRef.current = Date.now();

    const isVisibleNow = () =>
      typeof document === 'undefined' ? true : document.visibilityState === 'visible';

    const scheduleIdleTimeout = () => {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = setTimeout(() => {
        if (!getAuthToken()) return;
        const elapsed = Date.now() - lastInteractionMsRef.current;
        if (elapsed >= PRESENCE_TIMINGS.AWAY_IDLE_TIMEOUT_MS && !isLocallyIdleRef.current) {
          isLocallyIdleRef.current = true;
          sendPresenceSignal('idle', { isTabVisible: isVisibleNow() });
        }
      }, Math.max(0, PRESENCE_TIMINGS.AWAY_IDLE_TIMEOUT_MS - (Date.now() - lastInteractionMsRef.current)));
    };

    // Connect Socket.IO to existing backend origin (supports Vite proxy & production origins)
    const socket = io(API_BASE_URL || undefined, {
      auth: { token, sessionId },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      // Recover updates missed while the socket was disconnected.
      void fetchPresenceSnapshot();
      closingSentRef.current = false;
      const visible = isVisibleNow();
      const recentlyActive =
        Date.now() - lastInteractionMsRef.current < PRESENCE_TIMINGS.AWAY_IDLE_TIMEOUT_MS;
      isLocallyIdleRef.current = !visible || !recentlyActive;
      if (visible && recentlyActive) {
        scheduleIdleTimeout();
      }
      sendPresenceSignal('heartbeat', {
        isTabVisible: visible,
        hadActivity: false,
      });
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('presence:snapshot', (list: UserPresence[]) => {
      mergePresenceList(list);
    });

    socket.on('presence:update', (update: UserPresence) => {
      applySingleUpdate(update);
    });

    socket.onAny((eventName: string, payload: unknown) => {
      const listeners = socketListenersRef.current.get(eventName);
      if (!listeners || listeners.size === 0) return;
      listeners.forEach((handler) => {
        try {
          handler(payload);
        } catch {
          // Isolate per-listener errors
        }
      });
    });

    // Initial HTTP snapshot & registration so chat shows status even before WS upgrade completes
    const initialSync = setTimeout(() => {
      void fetchPresenceSnapshot();
      void postPresenceHttp('/heartbeat', {
        isTabVisible: isVisibleNow(),
        hadActivity: isVisibleNow(),
      });
    }, 0);
    scheduleIdleTimeout();

    const handleUserActivity = () => {
      const now = Date.now();
      lastInteractionMsRef.current = now;
      closingSentRef.current = false;

      if (!isVisibleNow()) return;

      const wasIdle = isLocallyIdleRef.current;
      isLocallyIdleRef.current = false;

      const sinceLastActivityPing = now - lastActivitySentMsRef.current;
      if (wasIdle || sinceLastActivityPing >= PRESENCE_TIMINGS.ACTIVITY_THROTTLE_MS) {
        lastActivitySentMsRef.current = now;
        sendPresenceSignal('activity', { isTabVisible: true });
      }
      scheduleIdleTimeout();
    };

    const handleVisibilityChange = () => {
      const visible = isVisibleNow();
      if (!visible) {
        isLocallyIdleRef.current = true;
        sendPresenceSignal('visibility', { isTabVisible: false, hadActivity: false });
        return;
      }

      void fetchPresenceSnapshot();
      const recentlyActive = Date.now() - lastInteractionMsRef.current < PRESENCE_TIMINGS.AWAY_IDLE_TIMEOUT_MS;
      isLocallyIdleRef.current = !recentlyActive;
      sendPresenceSignal('visibility', {
        isTabVisible: true,
        hadActivity: false,
      });
      scheduleIdleTimeout();
    };

    const handleNetworkOnline = () => {
      if (!getAuthToken()) return;
      if (socketRef.current && !socketRef.current.connected) {
        socketRef.current.connect();
      }
      const visible = isVisibleNow();
      void postPresenceHttp('/heartbeat', {
        isTabVisible: visible,
        hadActivity: false,
      });
      void fetchPresenceSnapshot();
    };

    const handlePageClosing = () => {
      if (closingSentRef.current) return;
      closingSentRef.current = true;
      void postPresenceHttp('/closing', {}, { keepalive: true });
    };

    const handleStorageSync = (event: StorageEvent) => {
      if (event.key === 'token' && !event.newValue) {
        socket.disconnect();
        setIsConnected(false);
      }
    };

    const activityEvents = [
      'mousemove',
      'keydown',
      'mousedown',
      'click',
      'scroll',
      'touchstart',
    ] as const;

    for (const evt of activityEvents) {
      window.addEventListener(evt, handleUserActivity, { passive: true });
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleNetworkOnline);
    window.addEventListener('pagehide', handlePageClosing);
    window.addEventListener('beforeunload', handlePageClosing);
    window.addEventListener('storage', handleStorageSync);

    // 25s heartbeat interval (also detects OS sleep / wake gaps)
    const heartbeatTimer = setInterval(() => {
      if (!getAuthToken()) return;
      const now = Date.now();
      const gap = now - heartbeatLoopMsRef.current;
      heartbeatLoopMsRef.current = now;

      const visible = isVisibleNow();
      const wokeFromSleep = gap > PRESENCE_TIMINGS.HEARTBEAT_INTERVAL_MS * 1.8;

      if (wokeFromSleep && visible) {
        // Require real post-wake activity or preserve accurate idle check
        const stillRecentlyActive =
          now - lastInteractionMsRef.current < PRESENCE_TIMINGS.AWAY_IDLE_TIMEOUT_MS;
        isLocallyIdleRef.current = !stillRecentlyActive;
      }

      sendPresenceSignal('heartbeat', {
        isTabVisible: visible,
        hadActivity: false,
      });
    }, PRESENCE_TIMINGS.HEARTBEAT_INTERVAL_MS);

    // Reconcile even when the socket reports connected. A missed broadcast,
    // proxy interruption or another backend instance must not leave chat stale.
    const snapshotTimer = setInterval(() => {
      const needsRefresh = !socket.connected || Date.now() - lastSnapshotMsRef.current >= 30_000;
      if (needsRefresh && isVisibleNow() && navigator.onLine) void fetchPresenceSnapshot();
    }, PRESENCE_TIMINGS.SNAPSHOT_REFRESH_MS);

    // Relative time re-render tick (Active Xm ago / Last seen Xm ago)
    const relativeTickTimer = setInterval(() => {
      setTickNowMs(Date.now());
    }, PRESENCE_TIMINGS.RELATIVE_TICK_MS);

    return () => {
      clearTimeout(initialSync);
      clearInterval(heartbeatTimer);
      clearInterval(snapshotTimer);
      clearInterval(relativeTickTimer);
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      for (const evt of activityEvents) {
        window.removeEventListener(evt, handleUserActivity);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleNetworkOnline);
      window.removeEventListener('pagehide', handlePageClosing);
      window.removeEventListener('beforeunload', handlePageClosing);
      window.removeEventListener('storage', handleStorageSync);
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [
    applySingleUpdate,
    fetchPresenceSnapshot,
    mergePresenceList,
    postPresenceHttp,
    sendPresenceSignal,
    sessionId,
  ]);

  const getUserPresence = useCallback(
    (userId?: number | null, fallback?: UserPresence | null): UserPresence | null => {
      if (!userId) return fallback ?? null;
      const live = presenceByUserId[userId];
      if (!live) return fallback ?? null;
      if (!fallback) return live;
      // Prefer whichever snapshot has the newer server_time
      const liveMs = Date.parse(live.server_time || '');
      const fallbackMs = Date.parse(fallback.server_time || '');
      if (Number.isFinite(fallbackMs) && (!Number.isFinite(liveMs) || fallbackMs > liveMs)) {
        return fallback;
      }
      return live;
    },
    [presenceByUserId]
  );

  const subscribeSocketEvent = useCallback(
    <T = unknown>(event: string, handler: SocketEventHandler<T>) => {
      const listenersMap = socketListenersRef.current;
      let set = listenersMap.get(event);
      if (!set) {
        set = new Set();
        listenersMap.set(event, set);
      }
      const wrapped = handler as SocketEventHandler;
      set.add(wrapped);
      return () => {
        const currentSet = listenersMap.get(event);
        if (!currentSet) return;
        currentSet.delete(wrapped);
        if (currentSet.size === 0) {
          listenersMap.delete(event);
        }
      };
    },
    []
  );

  const emitSocketEvent = useCallback((event: string, payload?: unknown) => {
    const socket = socketRef.current;
    if (socket && socket.connected) {
      socket.emit(event, payload);
    }
  }, []);

  const serverNowMs = useMemo(() => tickNowMs + clockOffsetMs, [tickNowMs, clockOffsetMs]);

  const contextValue = useMemo<PresenceContextValue>(
    () => ({
      presenceByUserId,
      serverNowMs,
      isConnected,
      sessionId,
      getUserPresence,
      refreshPresence: fetchPresenceSnapshot,
      subscribeSocketEvent,
      emitSocketEvent,
    }),
    [
      emitSocketEvent,
      fetchPresenceSnapshot,
      getUserPresence,
      isConnected,
      presenceByUserId,
      serverNowMs,
      sessionId,
      subscribeSocketEvent,
    ]
  );

  return <PresenceContext.Provider value={contextValue}>{children}</PresenceContext.Provider>;
};
