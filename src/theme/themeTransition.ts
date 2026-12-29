import { flushSync } from 'react-dom';

type ViewTransitionDoc = Document & {
  startViewTransition?: (updateCallback: () => void) => {
    finished: Promise<void>;
    ready: Promise<void>;
    skipTransition?: () => void;
  };
};

let activeTransition: { skipTransition?: () => void } | null = null;

/**
 * Execute a theme state mutation using the browser's GPU-composited View Transitions API
 * when available, avoiding main-thread CSS wildcard recalculation lag.
 */
export function runThemeTransition(applyThemeUpdate: () => void): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    applyThemeUpdate();
    return;
  }

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const doc = document as ViewTransitionDoc;

  if (
    prefersReducedMotion ||
    typeof doc.startViewTransition !== 'function' ||
    document.visibilityState !== 'visible'
  ) {
    applyThemeUpdate();
    return;
  }

  try {
    activeTransition?.skipTransition?.();
  } catch {
    // ignore stale transition state
  }

  const root = document.documentElement;
  root.classList.add('vt-active');

  try {
    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        applyThemeUpdate();
      });
    });

    activeTransition = transition;
    transition.finished
      .catch(() => {})
      .finally(() => {
        root.classList.remove('vt-active');
        if (activeTransition === transition) {
          activeTransition = null;
        }
      });
  } catch {
    root.classList.remove('vt-active');
    activeTransition = null;
    applyThemeUpdate();
  }
}
