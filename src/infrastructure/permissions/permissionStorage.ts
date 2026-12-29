import type { PagePermissionMap } from '@/domain/permissions/pageAccess';
import type { RoleLike } from '@/domain/permissions/rbac';

/**
 * INFRASTRUCTURE: persistence for access-control data.
 *
 * Owns every side effect involved in storing permissions: localStorage,
 * cross-tab broadcast, the dev-only server sync and window events.
 * The pure rules live in `@/domain/permissions`.
 */

export const PAGE_PERMISSIONS_STORAGE_KEY = 'erp_page_permissions';
export const ERP_CONFIG_CHANGED_EVENT = 'erp_config_changed';
export const ERP_BROADCAST_CHANNEL = 'erp_permissions_channel';
export const STORED_ROLES_STORAGE_KEY = 'erp_roles';
export const SECTION_CONFIG_STORAGE_KEY = 'erp_sections_config';

/** Section visibility toggles written by the sidebar access panel. */
export interface StoredSectionVisibility {
  visibleSections: Record<string, boolean>;
}

/** Read which feature sections are hidden (`{ visibleSections: {...} }`). */
export const getStoredSectionVisibility = (): Record<string, boolean> => {
  try {
    const raw = localStorage.getItem(SECTION_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredSectionVisibility;
      if (parsed && typeof parsed.visibleSections === 'object') {
        return parsed.visibleSections ?? {};
      }
    }
  } catch {
    // Corrupt config is ignored — default visibility applies.
  }
  return {};
};

/** Read the saved page → roles map. */
export const getStoredPagePermissions = (): PagePermissionMap => {
  try {
    const raw = localStorage.getItem(PAGE_PERMISSIONS_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as PagePermissionMap;
  } catch (err) {
    console.error('Failed to parse erp_page_permissions:', err);
  }
  return {};
};

/** Read the saved role definitions used when aggregating user permissions. */
export const getStoredRoleDefinitions = (): RoleLike[] => {  try {
    const raw = localStorage.getItem(STORED_ROLES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as RoleLike[];
    }
  } catch {
    // Corrupt stored roles are ignored — system defaults still apply.
  }
  return [];
};

/**
 * Persist page permissions, notify this tab, broadcast to other tabs and
 * (dev only) mirror them on the local sync endpoint.
 */
export const saveStoredPagePermissions = (permissions: PagePermissionMap): void => {
  try {
    localStorage.setItem(PAGE_PERMISSIONS_STORAGE_KEY, JSON.stringify(permissions));
    window.dispatchEvent(new Event(ERP_CONFIG_CHANGED_EVENT));
    broadcastConfigChanged();
    mirrorToDevServer(permissions);
  } catch (err) {
    console.error('Failed to save erp_page_permissions:', err);
  }
};

/** Pull permissions written by another window (dev only). */
export const syncRemotePermissions = async (): Promise<void> => {
  if (typeof fetch === 'undefined' || !import.meta.env.DEV) return;
  try {
    const res = await fetch('/__erp_permissions');
    if (!res.ok) return;
    const serverPerms = (await res.json()) as PagePermissionMap;
    if (!serverPerms || Object.keys(serverPerms).length === 0) return;

    const local = getStoredPagePermissions();
    if (JSON.stringify(serverPerms) !== JSON.stringify(local)) {
      localStorage.setItem(PAGE_PERMISSIONS_STORAGE_KEY, JSON.stringify(serverPerms));
      window.dispatchEvent(new Event(ERP_CONFIG_CHANGED_EVENT));
    }
  } catch {
    // The sync endpoint is optional in pure static builds.
  }
};

/**
 * Keep permissions in sync while the app runs (dev only).
 * Called explicitly from the provider composition root — no import side effects.
 */
export function startPermissionStorageSync(): void {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return;
  void syncRemotePermissions();
  window.addEventListener('focus', () => void syncRemotePermissions());
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncRemotePermissions();
  });
}

function broadcastConfigChanged(): void {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const channel = new BroadcastChannel(ERP_BROADCAST_CHANNEL);
    channel.postMessage({ type: ERP_CONFIG_CHANGED_EVENT, timestamp: Date.now() });
    channel.close();
  } catch {
    // BroadcastChannel fallback ignored
  }
}

function mirrorToDevServer(permissions: PagePermissionMap): void {
  if (typeof fetch === 'undefined' || !import.meta.env.DEV) return;
  fetch('/__erp_permissions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(permissions),
  }).catch(() => {
    // Server endpoint optional in pure static builds.
  });
}
