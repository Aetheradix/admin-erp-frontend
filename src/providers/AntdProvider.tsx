import { type ReactNode, useMemo, useEffect } from 'react';
import { ConfigProvider, App } from 'antd';
import { buildAntdTheme } from '@/theme/antdTheme';
import { useAppSelector } from '@/store/hooks';
import { selectAccentColor, selectDarkMode, selectDensity } from '@/store/slices/settingsSlice';

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export const AntdProvider = ({ children }: { children: ReactNode }) => {
  const darkMode = useAppSelector(selectDarkMode);
  const accentColor = useAppSelector(selectAccentColor);
  const density = useAppSelector(selectDensity);

  const dynamicTheme = useMemo(
    () => buildAntdTheme(accentColor, darkMode),
    [accentColor, darkMode]
  );

  // Global Theme & CSS Variable Initializer (applies across ALL routes including Auth pages)
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    root.setAttribute('data-density', density || 'compact');

    const { r, g, b } = hexToRgb(accentColor || '#176B53');
    const hoverR = Math.max(0, Math.round(r * 0.85));
    const hoverG = Math.max(0, Math.round(g * 0.85));
    const hoverB = Math.max(0, Math.round(b * 0.85));
    const hoverHex = `#${((hoverR << 16) | (hoverG << 8) | hoverB).toString(16).padStart(6, '0')}`;

    root.style.setProperty('--primary', accentColor || '#176B53');
    root.style.setProperty('--accent', accentColor || '#176B53');
    root.style.setProperty('--primary-hover', hoverHex);
    root.style.setProperty(
      '--primary-soft',
      darkMode ? `rgba(${r}, ${g}, ${b}, 0.15)` : `rgba(${r}, ${g}, ${b}, 0.08)`
    );
    root.style.setProperty('--primary-glow', `rgba(${r}, ${g}, ${b}, 0.25)`);
    root.style.setProperty(
      '--accent-light',
      darkMode ? `rgba(${r}, ${g}, ${b}, 0.18)` : `rgba(${r}, ${g}, ${b}, 0.1)`
    );
    root.style.setProperty('--info', accentColor || '#176B53');

    // Dynamic Theme Cursor & Selection Styling
    let styleEl = document.getElementById('dynamic-theme-accent') as HTMLStyleElement;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'dynamic-theme-accent';
      document.head.appendChild(styleEl);
    }

    const safeColor = /^#[0-9A-Fa-f]{3,8}$/.test(accentColor || '')
      ? (accentColor as string)
      : '#176B53';
    // Keep native pointer shapes; force styling only for the accent caret/selection.
    styleEl.textContent = `
      * { caret-color: ${safeColor}; }
      ::selection { background-color: ${safeColor}; color: #ffffff; }
    `;
  }, [darkMode, accentColor, density]);

  return (
    <ConfigProvider theme={dynamicTheme}>
      <App notification={{ stack: false }}>{children}</App>
    </ConfigProvider>
  );
};
