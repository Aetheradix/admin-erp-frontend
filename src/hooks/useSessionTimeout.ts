import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '@/app/store/hooks';
import { selectSettings } from '@/app/store/slices/settingsSlice';
import { useAuth } from '@/features/auth';
import { showToast } from '@/shared/components/ui/composed/Toast.utils';

// Timeout duration: 30 minutes in milliseconds
const TIMEOUT_MS = 30 * 60 * 1000;

export function useSessionTimeout() {
  const { sessionTimeoutEnabled } = useAppSelector(selectSettings);
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const logoutRef = useRef(logout);
  const userId = user?.id ?? null;

  useEffect(() => {
    logoutRef.current = logout;
  }, [logout]);

  useEffect(() => {
    // If feature disabled or user not logged in, clear any active timer
    if (!sessionTimeoutEnabled || !userId) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    const handleTimeout = async () => {
      localStorage.removeItem('aether_last_activity');
      showToast({
        severity: 'warn',
        summary: 'Session Expired',
        detail: 'You have been signed out due to 30 minutes of inactivity.',
      });
      try {
        await logoutRef.current();
      } catch {
        // Ignore API error on forced logout
      }
      navigate('/auth/login', { replace: true });
    };

    // ─── Stale-session check (only runs once per mount) ───────────────────
    const storedLastActivity = localStorage.getItem('aether_last_activity');
    if (storedLastActivity) {
      const parsedTs = Number(storedLastActivity);
      const elapsed = Date.now() - parsedTs;
      if (Number.isFinite(parsedTs) && elapsed >= TIMEOUT_MS) {
        void handleTimeout();
        return;
      }
    }
    // If no timestamp exists yet, skip the stale check entirely — the
    // activity timer will be initialized by resetTimer() below.

    const updateActivityTimestamp = () => {
      localStorage.setItem('aether_last_activity', String(Date.now()));
    };

    const resetTimer = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      updateActivityTimestamp();
      timerRef.current = setTimeout(handleTimeout, TIMEOUT_MS);
    };

    // Start initial timer & save timestamp
    resetTimer();

    // Event listeners to detect active user interactions
    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];

    let lastReset = Date.now();
    const onActivity = () => {
      const now = Date.now();
      // Throttle timer reset & timestamp write to at most once every 5 seconds
      if (now - lastReset > 5000) {
        lastReset = now;
        resetTimer();
      }
    };

    events.forEach((event) => {
      window.addEventListener(event, onActivity, { passive: true });
    });

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      events.forEach((event) => {
        window.removeEventListener(event, onActivity);
      });
    };
  }, [sessionTimeoutEnabled, userId, navigate]);
}
