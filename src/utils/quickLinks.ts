import {
  Globe,
  Palette,
  Code2,
  FileText,
  MessageSquare,
  FolderKanban,
  BarChart3,
  Video,
  Cloud,
  Bookmark,
  Link2,
  Megaphone,
  Shield,
  type LucideIcon,
} from 'lucide-react';

export const QUICK_LINK_ICON_MAP: Record<string, { label: string; icon: LucideIcon }> = {
  globe: { label: 'Website', icon: Globe },
  palette: { label: 'Design', icon: Palette },
  code: { label: 'Code / Repo', icon: Code2 },
  docs: { label: 'Document', icon: FileText },
  chat: { label: 'Communication', icon: MessageSquare },
  board: { label: 'Board / Tasks', icon: FolderKanban },
  analytics: { label: 'Analytics', icon: BarChart3 },
  video: { label: 'Meeting / Video', icon: Video },
  cloud: { label: 'Cloud / Drive', icon: Cloud },
  marketing: { label: 'Marketing', icon: Megaphone },
  security: { label: 'Security / Auth', icon: Shield },
  bookmark: { label: 'Bookmark', icon: Bookmark },
  link: { label: 'Link', icon: Link2 },
};

export const DEFAULT_QUICK_LINK_CATEGORIES = [
  'Design',
  'Development',
  'Documentation',
  'Marketing',
  'Communication',
  'Analytics',
  'Operations',
  'Other',
];

const CATEGORY_COLORS: Record<string, string> = {
  design: 'purple',
  development: 'blue',
  documentation: 'cyan',
  marketing: 'magenta',
  communication: 'green',
  analytics: 'gold',
  operations: 'orange',
  other: 'default',
};

export function getQuickLinkCategoryColor(category?: string): string {
  const key = String(category || 'other').trim().toLowerCase();
  if (CATEGORY_COLORS[key]) return CATEGORY_COLORS[key];
  const palette = ['geekblue', 'volcano', 'lime', 'gold', 'cyan', 'purple'];
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return palette[hash % palette.length];
}

export function deriveFaviconUrlFromUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname.toLowerCase())}&sz=64`;
  } catch {
    return null;
  }
}

export function normalizeQuickLinkUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (!host || !host.includes('.') || host.startsWith('.') || host.endsWith('.')) return null;
    const cleanPath = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '');
    const portPart = parsed.port ? `:${parsed.port}` : '';
    return `${parsed.protocol}//${host}${portPart}${cleanPath}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

export function formatShortQuickLinkUrl(rawUrl?: string | null): { domain: string; display: string } {
  if (!rawUrl) return { domain: '', display: '' };
  try {
    const parsed = new URL(rawUrl);
    const domain = parsed.hostname.replace(/^www\./i, '');
    const pathAndQuery = `${parsed.pathname === '/' ? '' : parsed.pathname}${parsed.search}`;
    const combined = `${domain}${pathAndQuery}`;
    const display = combined.length > 46 ? `${combined.slice(0, 43)}...` : combined;
    return { domain, display };
  } catch {
    return { domain: rawUrl, display: rawUrl.length > 46 ? `${rawUrl.slice(0, 43)}...` : rawUrl };
  }
}
