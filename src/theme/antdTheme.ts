import type { ThemeConfig } from 'antd';
import { theme } from 'antd';

/** Shared Aetheradix design tokens for every Ant Design surface. */
export function buildAntdTheme(accentColor: string, isDark: boolean): ThemeConfig {
  const hoverColor = darkenHex(accentColor, 12);
  const background = isDark ? '#111714' : '#f5f7f5';
  const surface = isDark ? '#19211d' : '#ffffff';
  const text = isDark ? '#e8eeea' : '#17231d';
  const secondaryText = isDark ? '#9baaa1' : '#65736a';
  const border = isDark ? '#2a3730' : '#e3e9e4';

  return {
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: accentColor,
      colorPrimaryHover: hoverColor,
      colorSuccess: '#18845b',
      colorWarning: '#b86b16',
      colorError: '#c44646',
      colorInfo: '#3276a8',
      colorLink: accentColor,
      colorLinkHover: hoverColor,
      colorBgBase: background,
      colorBgContainer: surface,
      colorBgLayout: background,
      colorText: text,
      colorTextSecondary: secondaryText,
      colorBorder: border,
      colorBorderSecondary: border,
      borderRadius: 6,
      borderRadiusLG: 8,
      controlHeight: 36,
      controlHeightSM: 28,
      controlHeightLG: 40,
      fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
      fontSize: 13,
      fontSizeSM: 12,
      fontSizeLG: 14,
      lineHeight: 1.45,
      motionDurationMid: '0.16s',
      motionDurationSlow: '0.2s',
    },
    components: {
      Button: {
        borderRadius: 6,
        fontWeight: 550,
        controlHeight: 36,
        controlHeightSM: 28,
        controlHeightLG: 40,
        primaryShadow: 'none',
      },
      Input: {
        borderRadius: 6,
        controlHeight: 36,
        controlHeightSM: 28,
        controlHeightLG: 40,
        paddingBlock: 6,
        paddingInline: 10,
      },
      Select: {
        borderRadius: 6,
        controlHeight: 36,
        controlHeightSM: 28,
        controlHeightLG: 40,
      },
      DatePicker: {
        borderRadius: 6,
        controlHeight: 36,
        controlHeightSM: 28,
        controlHeightLG: 40,
      },
      Table: {
        borderRadius: 7,
        headerBg: isDark ? '#1b2520' : '#f5f7f5',
        headerColor: secondaryText,
        headerSplitColor: 'transparent',
        rowHoverBg: isDark ? '#202b25' : '#f4f8f5',
        cellPaddingBlock: 9,
        cellPaddingInline: 12,
        cellPaddingBlockSM: 6,
        cellPaddingInlineSM: 8,
      },
      Modal: {
        borderRadiusLG: 10,
        paddingContentHorizontalLG: 24,
      },
      Drawer: {
        padding: 20,
      },
      Tag: {
        borderRadiusSM: 4,
      },
      Pagination: {
        borderRadius: 6,
        itemActiveBg: accentColor,
      },
      Tabs: {
        horizontalItemGutter: 22,
      },
    },
  };
}

function darkenHex(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.round(((num >> 16) & 0xff) * (1 - percent / 100)));
  const g = Math.max(0, Math.round(((num >> 8) & 0xff) * (1 - percent / 100)));
  const b = Math.max(0, Math.round((num & 0xff) * (1 - percent / 100)));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

export const antdTheme: ThemeConfig = buildAntdTheme('#176b53', false);
