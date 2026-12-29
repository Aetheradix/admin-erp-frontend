import { useState, type ReactNode } from 'react';
import { ExternalLink, Globe, Link2, Sparkles, Tag, Trash2, Check } from 'lucide-react';
import {
  isSafeHttpUrl,
  getSmartLinkLabel,
  type ComposerLinkItem,
  type LinkDisplayMode,
} from './chatLinkHelpers';

// ─── Rich Message Link Renderer ──────────────────────────────────────────────

const TOKEN_REGEX =
  /(\[\[[^\]]+\]\]\(https?:\/\/[^\s)]+\)|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>()[\]{}"']+)/gi;

interface RichChatTextProps {
  content: string;
  isMine?: boolean;
}

export function RichChatText({ content, isMine = false }: RichChatTextProps) {
  if (!content) return null;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;

  for (const match of content.matchAll(TOKEN_REGEX)) {
    const rawToken = match[0];
    const startIdx = match.index ?? 0;

    if (startIdx > lastIndex) {
      nodes.push(content.slice(lastIndex, startIdx));
    }

    // 1. Google Docs-style Chip: [[Label]](url)
    const chipMatch = rawToken.match(/^\[\[([^\]]+)\]\]\((https?:\/\/[^\s)]+)\)$/i);
    if (chipMatch && isSafeHttpUrl(chipMatch[2])) {
      const [, label, url] = chipMatch;
      nodes.push(
        <a
          key={`chip-${startIdx}`}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          title={url}
          onClick={(e) => e.stopPropagation()}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '2px 9px',
            margin: '0 2px',
            borderRadius: 999,
            fontSize: '0.88em',
            fontWeight: 600,
            textDecoration: 'none',
            verticalAlign: 'baseline',
            background: isMine ? 'rgba(255,255,255,0.22)' : 'var(--accent-soft)',
            color: isMine ? 'var(--accent-contrast)' : 'var(--accent)',
            border: isMine
              ? '1px solid rgba(255,255,255,0.34)'
              : '1px solid var(--accent-soft-hover)',
          }}>
          <Globe size={12} style={{ flexShrink: 0 }} />
          <span>{label}</span>
          <ExternalLink size={10} style={{ opacity: 0.75, flexShrink: 0 }} />
        </a>
      );
      lastIndex = startIdx + rawToken.length;
      continue;
    }

    // 2. Inline Custom Text Link: [Label](url)
    const linkMatch = rawToken.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/i);
    if (linkMatch && isSafeHttpUrl(linkMatch[2])) {
      const [, label, url] = linkMatch;
      nodes.push(
        <a
          key={`link-${startIdx}`}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          title={url}
          onClick={(e) => e.stopPropagation()}
          style={{
            color: isMine ? 'var(--accent-contrast)' : 'var(--accent)',
            textDecoration: 'underline',
            textUnderlineOffset: 3,
            fontWeight: 600,
          }}>
          {label}
        </a>
      );
      lastIndex = startIdx + rawToken.length;
      continue;
    }

    // 3. Raw URL pasted/typed directly without custom formatting -> smart single-word chip
    const cleanedUrl = rawToken.replace(/[.,!?;:]+$/, '');
    const trailingPunct = rawToken.slice(cleanedUrl.length);
    if (isSafeHttpUrl(cleanedUrl)) {
      const smartWord = getSmartLinkLabel(cleanedUrl);
      nodes.push(
        <span key={`auto-${startIdx}`}>
          <a
            href={cleanedUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={cleanedUrl}
            onClick={(e) => e.stopPropagation()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              margin: '0 2px',
              borderRadius: 999,
              fontSize: '0.88em',
              fontWeight: 600,
              textDecoration: 'none',
              background: isMine ? 'rgba(255,255,255,0.2)' : 'var(--accent-soft)',
              color: isMine ? 'var(--accent-contrast)' : 'var(--accent)',
              border: isMine
                ? '1px solid rgba(255,255,255,0.3)'
                : '1px solid var(--accent-soft-hover)',
            }}>
            <Link2 size={11} style={{ flexShrink: 0 }} />
            <span>{smartWord}</span>
          </a>
          {trailingPunct}
        </span>
      );
      lastIndex = startIdx + rawToken.length;
      continue;
    }

    nodes.push(rawToken);
    lastIndex = startIdx + rawToken.length;
  }

  if (lastIndex < content.length) {
    nodes.push(content.slice(lastIndex));
  }

  return <>{nodes}</>;
}

// ─── Google Docs-Style Link Appearance Popover ───────────────────────────────

interface GoogleDocsLinkPopoverProps {
  activeLink: ComposerLinkItem;
  compact?: boolean;
  onChangeLabel: (newLabel: string) => void;
  onChangeMode: (newMode: LinkDisplayMode) => void;
  onRemove: () => void;
  onDone: () => void;
}

export function GoogleDocsLinkPopover({
  activeLink,
  compact = false,
  onChangeLabel,
  onChangeMode,
  onRemove,
  onDone,
}: GoogleDocsLinkPopoverProps) {
  const [editingLabel, setEditingLabel] = useState(activeLink.label);

  const handleLabelInput = (val: string) => {
    setEditingLabel(val);
    onChangeLabel(val);
  };

  return (
    <div
      style={{
        background: 'var(--surface-elevated)',
        border: '1px solid var(--accent-soft-hover)',
        borderRadius: 12,
        padding: compact ? '8px 10px' : '10px 12px',
        marginBottom: 8,
        boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
      }}>
      {/* Top row: URL preview + Done / Remove */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          marginBottom: 8,
        }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            minWidth: 0,
            flex: 1,
          }}>
          <Sparkles size={13} color="var(--accent)" style={{ flexShrink: 0 }} />
          <span
            title={activeLink.url}
            style={{
              fontSize: 11,
              color: 'var(--text-muted)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
            {activeLink.url}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <button
            type="button"
            title="Remove link formatting"
            onClick={onRemove}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--error)',
              padding: 4,
              borderRadius: 6,
              display: 'flex',
            }}>
            <Trash2 size={13} />
          </button>
          <button
            type="button"
            onClick={onDone}
            style={{
              background: 'var(--accent-soft)',
              border: '1px solid var(--accent-soft-hover)',
              borderRadius: 6,
              cursor: 'pointer',
              color: 'var(--accent)',
              padding: '3px 8px',
              fontSize: 11,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}>
            <Check size={11} />
            Done
          </button>
        </div>
      </div>

      {/* Bottom row: Custom display text + Google Docs style appearance selector */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
        }}>
        {activeLink.mode !== 'url' && (
          <div style={{ position: 'relative', flex: 1, minWidth: 120 }}>
            <Tag
              size={12}
              style={{
                position: 'absolute',
                left: 8,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              value={editingLabel}
              onChange={(e) => handleLabelInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onDone();
                }
              }}
              placeholder="Display word (e.g. Docs)"
              style={{
                width: '100%',
                padding: '5px 8px 5px 26px',
                borderRadius: 8,
                background: 'var(--bg-hover)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
                fontSize: 12,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            background: 'var(--bg-hover)',
            padding: 3,
            borderRadius: 8,
            border: '1px solid var(--border)',
          }}>
          {(
            [
              { id: 'chip', label: 'Chip' },
              { id: 'link', label: 'Text Link' },
              { id: 'url', label: 'Full URL' },
            ] as const
          ).map((opt) => {
            const active = activeLink.mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeMode(opt.id)}
                style={{
                  border: 'none',
                  cursor: 'pointer',
                  padding: '4px 8px',
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 600,
                  background: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--accent-contrast)' : 'var(--text-muted)',
                  transition: 'all 0.15s',
                }}>
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

