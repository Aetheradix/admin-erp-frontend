import { Suspense, useEffect, useRef, type RefObject } from 'react';
import { EmojiStyle, Theme, type EmojiClickData } from 'emoji-picker-react';
import { lazyWithRetry } from '@/utils/lazyWithRetry';

const LazyEmojiPicker = lazyWithRetry(() => import('emoji-picker-react'));

interface ChatEmojiPickerProps {
  onSelect: (emoji: string) => void;
  onClose?: () => void;
  toggleRef?: RefObject<HTMLButtonElement | null>;
  colorScheme?: 'dark' | 'light' | 'auto';
  compact?: boolean;
}

export function ChatEmojiPicker({
  onSelect,
  onClose,
  toggleRef,
  colorScheme = 'auto',
  compact = false,
}: ChatEmojiPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!onClose) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (toggleRef?.current && toggleRef.current.contains(target)) return;
      if (containerRef.current && !containerRef.current.contains(target)) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, [onClose, toggleRef]);

  const resolvedTheme =
    colorScheme === 'dark' ? Theme.DARK : colorScheme === 'light' ? Theme.LIGHT : Theme.AUTO;

  const width = compact ? 286 : 340;
  const height = compact ? 296 : 390;

  return (
    <div
      ref={containerRef}
      onClick={(e) => e.stopPropagation()}
      className="rounded-2xl overflow-hidden shadow-2xl border border-white/10">
      <Suspense
        fallback={
          <div
            style={{ width, height }}
            className="flex items-center justify-center bg-surface-elevated text-xs text-muted">
            Loading emojis…
          </div>
        }>
        <LazyEmojiPicker
          width={width}
          height={height}
          theme={resolvedTheme}
          emojiStyle={EmojiStyle.NATIVE}
          lazyLoadEmojis
          searchPlaceholder="Search emoji…"
          previewConfig={{ showPreview: false }}
          skinTonesDisabled={compact}
          onEmojiClick={(emojiData: EmojiClickData) => {
            if (emojiData?.emoji) {
              onSelect(emojiData.emoji);
            }
          }}
        />
      </Suspense>
    </div>
  );
}
