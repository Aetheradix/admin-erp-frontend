import { type ReactNode, useMemo, useEffect } from 'react';
import { ConfigProvider, App } from 'antd';
import {
  buildAntdTheme,
  hexToRgb,
  adjustHex,
  getAccentContrastColor,
} from '@/theme/antdTheme';
import { useAppSelector } from '@/store/hooks';
import { selectAccentColor, selectDarkMode, selectDensity } from '@/store/slices/settingsSlice';

export const AntdProvider = ({ children }: { children: ReactNode }) => {
  const darkMode = useAppSelector(selectDarkMode);
  const accentColor = useAppSelector(selectAccentColor);
  const density = useAppSelector(selectDensity);

  const safeAccent = /^#[0-9A-Fa-f]{6}$/.test(accentColor || '')
    ? (accentColor as string)
    : '#60A5FA';

  const dynamicTheme = useMemo(
    () => buildAntdTheme(safeAccent, darkMode),
    [safeAccent, darkMode]
  );

  // Synchronize CSS design tokens globally across dark/light + accent choice
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', darkMode ? 'dark' : 'light');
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

  return (
    <ConfigProvider theme={dynamicTheme}>
      <App notification={{ stack: false }}>{children}</App>
    </ConfigProvider>
  );
};
