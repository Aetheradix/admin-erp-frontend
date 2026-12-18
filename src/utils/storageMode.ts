export type StorageModeTier = 'free' | 'paid';

const STORAGE_MODE_KEY = 'erp_preferred_storage_mode';

export function getPreferredStorageMode(): StorageModeTier | undefined {
  try {
    const val = localStorage.getItem(STORAGE_MODE_KEY);
    if (val === 'free' || val === 'paid') {
      return val;
    }
  } catch {
    // Ignore storage unavailability
  }
  return undefined;
}

export function setPreferredStorageMode(mode?: StorageModeTier | null): void {
  try {
    if (mode === 'free' || mode === 'paid') {
      localStorage.setItem(STORAGE_MODE_KEY, mode);
    } else {
      localStorage.removeItem(STORAGE_MODE_KEY);
    }
  } catch {
    // Ignore storage unavailability
  }
}

export function isPdfAsset(url?: string | null, mimetype?: string | null, filename?: string | null): boolean {
  if (mimetype && mimetype.toLowerCase().includes('pdf')) return true;
  if (url && /^data:application\/pdf\b/i.test(url.trim())) return true;
  const check = `${url || ''} ${filename || ''}`.toLowerCase();
  return /\.pdf($|\?|#|&|\/)/i.test(check);
}

