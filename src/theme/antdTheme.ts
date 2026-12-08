import type { ThemeConfig } from 'antd';
import { theme } from 'antd';

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = (hex || '#60a5fa').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 96, g: 165, b: 250 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function adjustHex(hex: string, percent: number): string {
  const { r, g, b } = hexToRgb(hex);
  const adjust = (channel: number) => {
    if (percent >= 0) {
      return Math.min(255, Math.round(channel + (255 - channel) * (percent / 100)));
    }
    return Math.max(0, Math.round(channel * (1 + percent / 100)));
  };
  return `#${[adjust(r), adjust(g), adjust(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
}

export function getAccentContrastColor(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.52 ? '#09192F' : '#FFFFFF';
}

/** Shared Aetheradix design tokens for every Ant Design surface. */
export function buildAntdTheme(accentColor: string, isDark: boolean): ThemeConfig {
  const safeAccent = /^#[0-9A-Fa-f]{6}$/.test(accentColor) ? accentColor : '#60A5FA';
  const hoverColor = adjustHex(safeAccent, 8);
  const activeColor = adjustHex(safeAccent, -8);
  const contrastText = getAccentContrastColor(safeAccent);
  const { r, g, b } = hexToRgb(safeAccent);
  const softAccent = `rgba(${r}, ${g}, ${b}, 0.12)`;

  const background = isDark ? '#0C0F14' : '#F6F8FA';
  const surface = isDark ? '#12161D' : '#FFFFFF';
  const hoverSurface = isDark ? '#171C25' : '#EDF1F5';
  const border = isDark ? '#1F2530' : '#E2E8F0';
  const toggleOff = isDark ? '#2A3140' : '#CBD5E1';
  const text = isDark ? '#E6E9EF' : '#0F172A';
  const secondaryText = isDark ? '#7D8696' : '#64748B';

  return {
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: safeAccent,
      colorPrimaryHover: hoverColor,
      colorPrimaryActive: activeColor,
      colorPrimaryBg: softAccent,
      colorPrimaryBgHover: `rgba(${r}, ${g}, ${b}, 0.16)`,
      colorTextLightSolid: contrastText,
      colorSuccess: isDark ? '#34D399' : '#059669',
      colorWarning: isDark ? '#FBBF24' : '#D97706',
      colorError: isDark ? '#F87171' : '#DC2626',
      colorInfo: safeAccent,
      colorLink: safeAccent,
      colorLinkHover: hoverColor,
      colorBgBase: background,
      colorBgContainer: surface,
      colorBgElevated: surface,
      colorBgLayout: background,
      colorText: text,
      colorTextSecondary: secondaryText,
      colorBorder: border,
      colorBorderSecondary: border,
      boxShadow: 'none',
      boxShadowSecondary: 'none',
      borderRadius: 10,
      borderRadiusSM: 8,
      borderRadiusLG: 12,
      controlHeight: 38,
      controlHeightSM: 32,
      controlHeightLG: 42,
      fontFamily: 'Inter, "Geist", "Segoe UI", system-ui, sans-serif',
      fontSize: 14,
      fontSizeSM: 13,
      fontSizeLG: 16,
      lineHeight: 1.5,
      motionDurationFast: '0.15s',
      motionDurationMid: '0.15s',
      motionDurationSlow: '0.15s',
    },
    components: {
      Button: {
        borderRadius: 10,
        fontWeight: 600,
        controlHeight: 38,
        controlHeightSM: 32,
        controlHeightLG: 42,
        primaryShadow: 'none',
        defaultShadow: 'none',
        dangerShadow: 'none',
        primaryColor: contrastText,
        defaultBg: surface,
        defaultColor: text,
        defaultBorderColor: border,
        defaultHoverBg: hoverSurface,
        defaultHoverColor: text,
        defaultHoverBorderColor: toggleOff,
        defaultActiveBg: border,
      },
      Input: {
        borderRadius: 10,
        controlHeight: 36,
        controlHeightSM: 32,
        controlHeightLG: 40,
        paddingBlock: 6,
        paddingInline: 12,
        colorBgContainer: surface,
        colorBorder: border,
        hoverBorderColor: toggleOff,
        activeBorderColor: safeAccent,
        activeShadow: `0 0 0 3px ${softAccent}`,
      },
      InputNumber: {
        borderRadius: 10,
        controlHeight: 36,
        colorBgContainer: surface,
        colorBorder: border,
        hoverBorderColor: toggleOff,
        activeBorderColor: safeAccent,
        activeShadow: `0 0 0 3px ${softAccent}`,
      },
      Select: {
        borderRadius: 10,
        controlHeight: 36,
        controlHeightSM: 32,
        controlHeightLG: 40,
        colorBgContainer: surface,
        colorBgElevated: surface,
        colorBorder: border,
        hoverBorderColor: toggleOff,
        optionSelectedBg: softAccent,
        optionSelectedColor: safeAccent,
        optionActiveBg: hoverSurface,
      },
      DatePicker: {
        borderRadius: 10,
        controlHeight: 36,
        controlHeightSM: 32,
        controlHeightLG: 40,
        colorBgContainer: surface,
        colorBgElevated: surface,
        colorBorder: border,
        hoverBorderColor: toggleOff,
        activeBorderColor: safeAccent,
        activeShadow: `0 0 0 3px ${softAccent}`,
      },
      Switch: {
        colorPrimary: safeAccent,
        colorPrimaryHover: hoverColor,
        colorTextQuaternary: toggleOff,
        colorTextTertiary: toggleOff,
        trackHeight: 22,
        trackMinWidth: 42,
        handleSize: 18,
      },
      Card: {
        borderRadiusLG: 12,
        paddingLG: 24,
        colorBgContainer: surface,
        colorBorderSecondary: border,
      },
      Table: {
        borderRadius: 12,
        colorBgContainer: surface,
        headerBg: hoverSurface,
        headerColor: secondaryText,
        headerSplitColor: 'transparent',
        rowHoverBg: hoverSurface,
        rowSelectedBg: softAccent,
        rowSelectedHoverBg: `rgba(${r}, ${g}, ${b}, 0.16)`,
        borderColor: border,
        cellPaddingBlock: 12,
        cellPaddingInline: 14,
        cellPaddingBlockSM: 9,
        cellPaddingInlineSM: 12,
      },
      Modal: {
        borderRadiusLG: 12,
        contentBg: surface,
        headerBg: surface,
        footerBg: surface,
        paddingContentHorizontalLG: 24,
      },
      Drawer: {
        colorBgElevated: surface,
        padding: 20,
      },
      Dropdown: {
        borderRadiusLG: 12,
        colorBgElevated: surface,
        controlItemBgHover: hoverSurface,
        controlItemBgActive: softAccent,
      },
      Tooltip: {
        borderRadius: 10,
        colorBgSpotlight: hoverSurface,
        colorTextLightSolid: text,
      },
      Tag: {
        borderRadiusSM: 8,
      },
      Pagination: {
        borderRadius: 10,
        itemActiveBg: safeAccent,
      },
      Tabs: {
        horizontalItemGutter: 24,
        itemColor: secondaryText,
        itemHoverColor: text,
        itemSelectedColor: safeAccent,
        inkBarColor: safeAccent,
      },
    },
  };
}

export const antdTheme: ThemeConfig = buildAntdTheme('#60A5FA', true);
