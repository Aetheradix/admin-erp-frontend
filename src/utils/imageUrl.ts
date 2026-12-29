import { API_URL } from '@/config/env';

/**
 * Normalizes any uploaded asset path (including legacy Hostinger URLs, `/uploads/...`,
 * `/api/uploads/...`, and `/api/upload/...`) to the canonical `/api/uploads/...` relative path.
 */
export const cleanUploadPath = (url?: string | null): string => {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  // Match any domain prefix pointing to /uploads/ or /api/uploads/ or /api/upload/
  const uploadMatch = trimmed.match(/^https?:\/\/[^/]+(?:\/api)?(\/uploads?\/.*)$/i);
  if (uploadMatch) {
    return `/api${uploadMatch[1].replace(/^\/upload\//i, '/uploads/')}`;
  }

  if (trimmed.startsWith('/api/uploads/')) {
    return trimmed;
  }

  if (trimmed.startsWith('/api/upload/')) {
    return `/api/uploads/${trimmed.slice('/api/upload/'.length)}`;
  }

  if (trimmed.startsWith('/uploads/')) {
    return `/api${trimmed}`;
  }

  if (trimmed.startsWith('uploads/')) {
    return `/api/${trimmed}`;
  }

  return trimmed;
};

/**
 * Resolves uploaded image and PDF URLs consistently through the backend `/api/uploads` route
 * (which works on localhost, Vite proxy, Hostinger/Nginx/Apache API proxies, Google Drive,
 * S3/R2 buckets, and SFTP).
 */
export const resolveImageUrl = (url?: string | null): string => {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  // Data URLs (base64) and Blob URLs load directly
  if (trimmed.startsWith('blob:') || trimmed.startsWith('data:')) return trimmed;

  const apiBase = (API_URL || '/api').replace(/\/$/, '');

  // Normalize gdrive:<id> identifiers
  if (trimmed.startsWith('gdrive:')) {
    const driveId = trimmed.slice('gdrive:'.length).split('/')[0].trim();
    if (/^[A-Za-z0-9_-]{10,128}$/.test(driveId)) {
      return `${apiBase}/uploads/gdrive/${driveId}`;
    }
  }

  // Normalize direct Google Drive share URLs and googleusercontent.com links into backend /api/uploads/gdrive/:id proxy
  const driveFileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{10,128})/i);
  if (driveFileMatch) {
    return `${apiBase}/uploads/gdrive/${driveFileMatch[1]}`;
  }
  const lh3Match = trimmed.match(/googleusercontent\.com\/d\/([A-Za-z0-9_-]{10,128})/i);
  if (lh3Match) {
    return `${apiBase}/uploads/gdrive/${lh3Match[1]}`;
  }
  if (trimmed.includes('drive.google.com')) {
    try {
      const parsed = new URL(trimmed);
      const qId = parsed.searchParams.get('id');
      if (qId && /^[A-Za-z0-9_-]{10,128}$/.test(qId)) {
        return `${apiBase}/uploads/gdrive/${qId}`;
      }
    } catch {
      // Ignore malformed URL
    }
  }

  // 1. Normalize local / remote origin upload paths to /api/uploads/...
  const cleaned = cleanUploadPath(trimmed);

  // 2. Prefix /api/uploads/... with active API origin (avoiding /api/api duplication)
  if (cleaned.startsWith('/api/uploads/')) {
    const suffix = cleaned.slice('/api'.length); // `/uploads/...`
    return `${apiBase}${suffix}`;
  }

  // 3. Regular external URLs (Cloudinary, Unsplash, CDN) remain as-is
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    return cleaned;
  }

  return cleaned;
};

/**
 * Downloads an uploaded image or PDF cleanly to the client machine.
 * Supports data URLs, blob URLs, backend `/api/uploads/...` paths, and remote URLs.
 */
export const downloadImageFile = async (
  url?: string | null,
  customFilename?: string
): Promise<void> => {
  if (!url) return;
  const resolved = resolveImageUrl(url);
  if (!resolved) return;

  const fallbackExt = /\.pdf($|\?|#)/i.test(resolved) ? 'pdf' : 'jpg';
  const fallbackName = `asset-${Date.now()}.${fallbackExt}`;
  const filename = customFilename || fallbackName;

  try {
    if (resolved.startsWith('data:') || resolved.startsWith('blob:')) {
      const a = document.createElement('a');
      a.href = resolved;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    const response = await fetch(resolved);
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(blobUrl);
  } catch (err) {
    console.warn('[downloadImageFile] Fallback to direct navigation', err);
    window.open(resolved, '_blank');
  }
};
