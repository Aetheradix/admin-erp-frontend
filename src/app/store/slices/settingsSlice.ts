import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '..';

// ΓöÇΓöÇ API Token type ΓöÇΓöÇ
export interface ApiToken {
  id: string;
  name: string;
  keyPreview: string; // last 8 chars only
  createdAt: string; // ISO string
}

// ΓöÇΓöÇ Settings state ΓöÇΓöÇ
export interface SettingsState {
  language: string;
  density: 'compact' | 'spacious';
  twoFactorEnabled: boolean;
  sessionTimeoutEnabled: boolean;
  pushNotifications: boolean;
  marketingDigest: boolean;
  darkMode: boolean;
  accentColor: string;
  autoArchive: boolean;
  apiTokens: ApiToken[];
  geminiApiKey: string;
}

const STORAGE_KEY = 'aether_settings';

export function getSystemPrefersDark(): boolean {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return true;
}

function applyDocumentTheme(isDark: boolean) {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  }
}

const DEFAULT_STATE: SettingsState = {
  language: 'English (US)',
  density: 'compact',
  twoFactorEnabled: true,
  sessionTimeoutEnabled: true,
  pushNotifications: true,
  marketingDigest: false,
  darkMode: true,
  accentColor: '#60A5FA',
  autoArchive: true,
  apiTokens: [],
  geminiApiKey: '',
};

const MIGRATED_LEGACY_ACCENTS = new Set(['#E8583A', '#176B53', '#4F6BED', '#34D399']);
const MIGRATION_FLAG_KEY = 'aether_soft_sky_v1';

function loadFromStorage(): SettingsState {
  const systemDark = getSystemPrefersDark();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.language === 'English') {
        parsed.language = 'English (US)';
      }
      const restored: SettingsState = {
        ...DEFAULT_STATE,
        darkMode: typeof parsed.darkMode === 'boolean' ? parsed.darkMode : systemDark,
        ...parsed,
      };
      if (!localStorage.getItem(MIGRATION_FLAG_KEY)) {
        if (!restored.accentColor || MIGRATED_LEGACY_ACCENTS.has(restored.accentColor.toUpperCase())) {
          restored.accentColor = DEFAULT_STATE.accentColor;
        }
        localStorage.setItem(MIGRATION_FLAG_KEY, '1');
        localStorage.setItem(STORAGE_KEY, JSON.stringify(restored));
      }
      applyDocumentTheme(restored.darkMode);
      return restored;
    }
  } catch {
    // corrupted – fall through to defaults
  }
  applyDocumentTheme(systemDark);
  return { ...DEFAULT_STATE, darkMode: systemDark };
}

function saveToStorage(state: SettingsState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full or unavailable ΓÇô swallow
  }
}

export const settingsSlice = createSlice({
  name: 'settings',
  initialState: loadFromStorage(),
  reducers: {
    setLanguage(state, action: PayloadAction<string>) {
      state.language = action.payload;
      saveToStorage(state);
    },
    setDensity(state, action: PayloadAction<'compact' | 'spacious'>) {
      state.density = action.payload;
      saveToStorage(state);
    },
    setTwoFactor(state, action: PayloadAction<boolean>) {
      state.twoFactorEnabled = action.payload;
      saveToStorage(state);
    },
    setSessionTimeout(state, action: PayloadAction<boolean>) {
      state.sessionTimeoutEnabled = action.payload;
      saveToStorage(state);
    },
    setPushNotifications(state, action: PayloadAction<boolean>) {
      state.pushNotifications = action.payload;
      saveToStorage(state);
    },
    setMarketingDigest(state, action: PayloadAction<boolean>) {
      state.marketingDigest = action.payload;
      saveToStorage(state);
    },
    setDarkMode(state, action: PayloadAction<boolean>) {
      state.darkMode = action.payload;
      saveToStorage(state);
    },
    setAccentColor(state, action: PayloadAction<string>) {
      state.accentColor = action.payload;
      saveToStorage(state);
    },
    setAutoArchive(state, action: PayloadAction<boolean>) {
      state.autoArchive = action.payload;
      saveToStorage(state);
    },
    setGeminiApiKey(state, action: PayloadAction<string>) {
      state.geminiApiKey = action.payload;
      saveToStorage(state);
    },
    addApiToken(state, action: PayloadAction<ApiToken>) {
      state.apiTokens.push(action.payload);
      saveToStorage(state);
    },
    removeApiToken(state, action: PayloadAction<string>) {
      state.apiTokens = state.apiTokens.filter((t) => t.id !== action.payload);
      saveToStorage(state);
    },
    resetAllSettings() {
      const reset = { ...DEFAULT_STATE, darkMode: getSystemPrefersDark() };
      saveToStorage(reset);
      return reset;
    },
  },
});

export const {
  setLanguage,
  setDensity,
  setTwoFactor,
  setSessionTimeout,
  setPushNotifications,
  setMarketingDigest,
  setDarkMode,
  setAccentColor,
  setAutoArchive,
  setGeminiApiKey,
  addApiToken,
  removeApiToken,
  resetAllSettings,
} = settingsSlice.actions;

// ΓöÇΓöÇ Selectors ΓöÇΓöÇ
export const selectSettings = (state: RootState) => state.settings;
export const selectDarkMode = (state: RootState) => state.settings.darkMode;
export const selectAccentColor = (state: RootState) => state.settings.accentColor;
export const selectDensity = (state: RootState) => state.settings.density;
export const selectGeminiApiKey = (state: RootState) => state.settings.geminiApiKey;

export default settingsSlice.reducer;
