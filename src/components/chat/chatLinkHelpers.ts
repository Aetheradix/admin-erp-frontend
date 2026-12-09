export type LinkDisplayMode = 'chip' | 'link' | 'url';

export interface ComposerLinkItem {
  id: string;
  url: string;
  label: string;
  /** The text currently representing this link inside the composer input */
  textInInput: string;
  mode: LinkDisplayMode;
}

const DOMAIN_SINGLE_WORD_MAP: Record<string, string> = {
  'docs.google.com': 'Docs',
  'sheets.google.com': 'Sheets',
  'slides.google.com': 'Slides',
  'drive.google.com': 'Drive',
  'meet.google.com': 'Meet',
  'calendar.google.com': 'Calendar',
  'mail.google.com': 'Gmail',
  'github.com': 'GitHub',
  'gitlab.com': 'GitLab',
  'bitbucket.org': 'Bitbucket',
  'figma.com': 'Figma',
  'notion.so': 'Notion',
  'notion.site': 'Notion',
  'youtube.com': 'YouTube',
  'youtu.be': 'YouTube',
  'linkedin.com': 'LinkedIn',
  'zoom.us': 'Zoom',
  'slack.com': 'Slack',
  'trello.com': 'Trello',
  'atlassian.net': 'Jira',
  'linear.app': 'Linear',
  'vercel.com': 'Vercel',
  'netlify.com': 'Netlify',
  'loom.com': 'Loom',
  'miro.com': 'Miro',
  'canva.com': 'Canva',
  'dropbox.com': 'Dropbox',
};

export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizePastedUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;

  const candidate = /^www\./i.test(trimmed) ? `https://${trimmed}` : trimmed;
  if (!/^https?:\/\//i.test(candidate)) return null;

  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getSmartLinkLabel(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');

    if (DOMAIN_SINGLE_WORD_MAP[host]) {
      return DOMAIN_SINGLE_WORD_MAP[host];
    }

    for (const [domain, label] of Object.entries(DOMAIN_SINGLE_WORD_MAP)) {
      if (host.endsWith(`.${domain}`)) {
        return label;
      }
    }

    // Use the main domain segment as a clean single capitalized word
    const parts = host.split('.').filter(Boolean);
    const base = parts.length >= 2 ? parts[parts.length - 2] : parts[0] || 'Link';
    const singleWord = base.replace(/[^a-zA-Z0-9]/g, '');
    if (!singleWord) return 'Link';
    return singleWord.charAt(0).toUpperCase() + singleWord.slice(1);
  } catch {
    return 'Link';
  }
}

/**
 * Matches URLs inside arbitrary pasted text (e.g. "See https://...").
 */
const URL_REGEX = /\b((?:https?:\/\/|www\.)[^\s<>()[\]{}"']+)/gi;

export interface PasteProcessResult {
  nextInputValue: string;
  nextCursorPos: number;
  addedLinks: ComposerLinkItem[];
}

export function processPastedTextForLinks(
  currentValue: string,
  pastedText: string,
  selectionStart: number,
  selectionEnd: number
): PasteProcessResult | null {
  const matches = Array.from(pastedText.matchAll(URL_REGEX));
  if (matches.length === 0) return null;

  let transformedPaste = '';
  let lastIndex = 0;
  const addedLinks: ComposerLinkItem[] = [];

  for (const match of matches) {
    const matchText = match[0];
    const startIdx = match.index ?? 0;

    // Strip trailing punctuation often copied with sentences
    const cleanedRaw = matchText.replace(/[.,!?;:]+$/, '');
    const trailingPunct = matchText.slice(cleanedRaw.length);
    const normalized = normalizePastedUrl(cleanedRaw);

    transformedPaste += pastedText.slice(lastIndex, startIdx);

    if (normalized) {
      const label = getSmartLinkLabel(normalized);
      transformedPaste += `${label}${trailingPunct}`;
      addedLinks.push({
        id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url: normalized,
        label,
        textInInput: label,
        mode: 'chip',
      });
    } else {
      transformedPaste += matchText;
    }

    lastIndex = startIdx + matchText.length;
  }

  transformedPaste += pastedText.slice(lastIndex);

  if (addedLinks.length === 0) return null;

  const before = currentValue.slice(0, selectionStart);
  const after = currentValue.slice(selectionEnd);
  const nextInputValue = `${before}${transformedPaste}${after}`;
  const nextCursorPos = before.length + transformedPaste.length;

  return {
    nextInputValue,
    nextCursorPos,
    addedLinks,
  };
}

/**
 * Replaces tracked composer display words with serialized link tokens before sending:
 * - chip -> [[Label]](https://...)
 * - link -> [Label](https://...)
 * - url  -> https://...
 */
export function serializeMessageWithLinks(
  text: string,
  links: ComposerLinkItem[]
): string {
  if (!links.length) return text;

  let output = text;
  // Use temporary placeholders so replacing one link cannot accidentally match inside an earlier URL
  const placeholders: Array<{ token: string; serialized: string }> = [];

  for (const item of links) {
    const anchor = item.textInInput;
    if (!anchor) continue;
    const idx = output.indexOf(anchor);
    if (idx === -1) continue;

    const cleanLabel = (item.label.trim() || getSmartLinkLabel(item.url)).replace(/[()[\]]/g, '');
    const serialized =
      item.mode === 'url'
        ? item.url
        : item.mode === 'link'
          ? `[${cleanLabel}](${item.url})`
          : `[[${cleanLabel}]](${item.url})`;

    const token = `\u0000LNK_${placeholders.length}\u0000`;
    placeholders.push({ token, serialized });
    output = `${output.slice(0, idx)}${token}${output.slice(idx + anchor.length)}`;
  }

  for (const { token, serialized } of placeholders) {
    output = output.replace(token, serialized);
  }

  return output;
}

/**
 * Formats serialized link tokens for plain-text previews (sidebar, notifications, reply quote).
 */
export function formatLinkPreviewText(content: string): string {
  if (!content) return '';
  return content
    .replace(/\[\[([^\]]+)\]\]\((https?:\/\/[^\s)]+)\)/gi, (_m, label: string) => label)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi, (_m, label: string) => label)
    .replace(/\b(https?:\/\/[^\s]+)/gi, (rawUrl: string) => getSmartLinkLabel(rawUrl));
}

