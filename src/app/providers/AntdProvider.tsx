import { type ReactNode, useMemo, useLayoutEffect, useEffect, useRef } from 'react';
import { ConfigProvider, App } from 'antd';
import {
  buildAntdTheme,
  hexToRgb,
  adjustHex,
  getAccentContrastColor,
} from '@/theme/antdTheme';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import {
  selectAccentColor,
  selectDarkMode,
  selectDensity,
  setDarkMode,
} from '@/app/store/slices/settingsSlice';

const THEME_TRANSITION_MS = 420;

export const AntdProvider = ({ children }: { children: ReactNode }) => {
  const dispatch = useAppDispatch();
  const darkMode = useAppSelector(selectDarkMode);
  const accentColor = useAppSelector(selectAccentColor);
  const density = useAppSelector(selectDensity);

  const prevDarkModeRef = useRef<boolean>(darkMode);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const safeAccent = /^#[0-9A-Fa-f]{6}$/.test(accentColor || '') ? accentColor : '#60A5FA';

  const dynamicTheme = useMemo(
    () => buildAntdTheme(safeAccent, darkMode),
    [safeAccent, darkMode]
  );

  // Follow OS theme changes live until the user saves an explicit preference
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      try {
        if (!localStorage.getItem('aether_settings')) {
          dispatch(setDarkMode(e.matches));
        }
      } catch {
        // ignore storage errors
      }
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, [dispatch]);

  // Synchronize CSS design tokens & trigger smooth 380ms theme transition in the same paint frame
  useLayoutEffect(() => {
    const root = document.documentElement;
    const themeChanged = prevDarkModeRef.current !== darkMode;
    prevDarkModeRef.current = darkMode;

    if (themeChanged && !root.classList.contains('vt-active')) {
      root.classList.add('theme-transitioning');
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = setTimeout(() => {
        root.classList.remove('theme-transitioning');
        transitionTimerRef.current = null;
      }, THEME_TRANSITION_MS);
    }

    root.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    root.style.colorScheme = darkMode ? 'dark' : 'light';
    root.setAttribute('data-density', density || 'compact');

    const { r, g, b } = hexToRgb(safeAccent);
    const hoverHex = adjustHex(safeAccent, 8);
    const activeHex = adjustHex(safeAccent, -8);
    const contrastHex = getAccentContrastColor(safeAccent);
    const soft = `rgba(${r}, ${g}, ${b}, 0.12)`;
    const softHover = `rgba(${r}, ${g}, ${b}, 0.16)`;

    root.style.setProperty('--accent', safeAccent);
    root.style.setProperty('--accent-hover', hoverHex);
    root.style.setProperty('--accent-active', activeHex);
    root.style.setProperty('--accent-soft', soft);
    root.style.setProperty('--accent-soft-hover', softHover);
    root.style.setProperty('--accent-ring', soft);
    root.style.setProperty('--accent-contrast', contrastHex);

    root.style.setProperty('--primary', safeAccent);
    root.style.setProperty('--primary-hover', hoverHex);
    root.style.setProperty('--primary-soft', soft);
    root.style.setProperty('--primary-foreground', contrastHex);
    root.style.setProperty('--accent-strong', activeHex);
    root.style.setProperty('--accent-light', soft);
    root.style.setProperty('--info', safeAccent);
  }, [darkMode, safeAccent, density]);

  useEffect(
    () => () => {
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    },
    []
  );

  return (
    <ConfigProvider theme={dynamicTheme}>
      <App notification={{ stack: false }}>{children}</App>
    </ConfigProvider>
  );
};
