const TAB_SESSION_STORAGE_KEY = 'erp_presence_tab_session_id';
let documentSessionId: string | null = null;

const generateSessionId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `tab_${crypto.randomUUID()}`;
  }
  return `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
};

export const getExistingTabSessionId = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(TAB_SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
};

/**
 * Returns a persistent per-tab session ID stored in sessionStorage.
 * Preserved across page refreshes (prevents offline/online flickering)
 * while isolating separate tabs and devices.
 */
export const getOrCreateTabSessionId = (): string => {
  if (typeof window === 'undefined') return generateSessionId();
  if (documentSessionId) return documentSessionId;
  try {
    const existing = window.sessionStorage.getItem(TAB_SESSION_STORAGE_KEY);
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    // A newly opened tab can inherit sessionStorage from its opener. Only reuse
    // the stored identifier on reload or history restoration.
    if (existing && existing.trim() && navigation?.type !== 'navigate') {
      documentSessionId = existing;
      return documentSessionId;
    }
    const created = generateSessionId();
    window.sessionStorage.setItem(TAB_SESSION_STORAGE_KEY, created);
    documentSessionId = created;
    return documentSessionId;
  } catch {
    documentSessionId = generateSessionId();
    return documentSessionId;
  }
};
