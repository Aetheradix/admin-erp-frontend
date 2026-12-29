import { lazy, type ComponentType } from 'react';

const CHUNK_RELOAD_STORAGE_KEY = 'aether_chunk_reload_at';
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

/**
 * Checks whether an error was caused by a failed dynamic JS/CSS chunk import
 * (typically when a client tab holds an older bundle after a new deployment).
 */
export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;

  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === 'string'
        ? error
        : String(error);

  return (
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes('Importing a module script failed') ||
    message.includes('error loading dynamically imported module') ||
    message.includes('Unable to preload CSS') ||
    message.includes('Loading chunk') ||
    message.includes('Loading CSS chunk') ||
    message.includes('ChunkLoadError')
  );
}

/**
 * Fetches a fresh copy of the root document (bypassing HTTP cache) before reloading
 * so the browser picks up the newest chunk manifest after a deployment.
 */
export async function reloadWithFreshDocument(): Promise<void> {
  try {
    await fetch('/index.html', { cache: 'reload' });
  } catch {
    // Ignore network failure and proceed with standard reload
  }
  window.location.reload();
}

/**
 * Reloads the page at most once within the cooldown window to recover from stale chunk URLs
 * without entering an infinite reload loop if the user is offline.
 * Returns true if a reload was triggered.
 */
export function attemptChunkRecoveryReload(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    const lastReloadRaw = window.sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY);
    const lastReloadAt = lastReloadRaw ? Number(lastReloadRaw) : 0;
    const now = Date.now();

    if (lastReloadAt && now - lastReloadAt < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }

    window.sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
  } catch {
    // Proceed even if sessionStorage is unavailable (e.g. strict privacy mode)
  }

  void reloadWithFreshDocument();
  return true;
}

/**
 * Drop-in replacement for React.lazy that retries a transient module fetch failure once
 * and triggers a single cache-busted page reload when chunk hashes go stale post-deploy.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      return await importer();
    } catch (firstError) {
      if (!isChunkLoadError(firstError)) {
        throw firstError;
      }

      // Retry once in case of a brief network hiccup before triggering a full reload
      try {
        return await importer();
      } catch (secondError) {
        if (isChunkLoadError(secondError) && attemptChunkRecoveryReload()) {
          // Keep Suspense pending while browser performs the reload
          return await new Promise<{ default: T }>(() => {});
        }
        throw secondError;
      }
    }
  });
}
