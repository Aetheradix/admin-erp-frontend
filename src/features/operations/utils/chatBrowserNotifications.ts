import { resolveImageUrl } from '@/utils/imageUrl';
import { formatLinkPreviewText } from '../components/chat/chatLinkHelpers';

export type BrowserNotificationPermission = NotificationPermission | 'unsupported';

const SOUND_PREF_KEY = 'erp_chat_notification_sound';
let cachedBaseTitle: string | null = null;
let sharedAudioCtx: AudioContext | null = null;

export function isBrowserNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getBrowserNotificationPermission(): BrowserNotificationPermission {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function isChatNotificationSoundEnabled(): boolean {
  try {
    return localStorage.getItem(SOUND_PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setChatNotificationSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage unavailability
  }
}

export function playChatNotificationChime(): void {
  if (typeof window === 'undefined' || !isChatNotificationSoundEnabled()) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }

    const now = sharedAudioCtx.currentTime;
    const notes = [880, 1174.66]; // Crisp two-tone chime (A5 -> D6)
    notes.forEach((freq, idx) => {
      if (!sharedAudioCtx) return;
      const osc = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();
      const start = now + idx * 0.09;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(start);
      osc.stop(start + 0.17);
    });
  } catch {
    // Ignore blocked audio context before user interaction
  }
}

export interface ChatBrowserNotificationOptions {
  conversationId: number;
  messageId: number;
  senderName: string;
  senderAvatar?: string | null;
  content: string;
  type?: string;
  onClick?: () => void;
}

export function showChatBrowserNotification(opts: ChatBrowserNotificationOptions): void {
  if (!isBrowserNotificationSupported() || Notification.permission !== 'granted') return;

  const preview = opts.content
    ? formatLinkPreviewText(opts.content)
    : opts.type === 'image'
      ? 'Sent an image'
      : 'Sent an attachment';

  const iconUrl = opts.senderAvatar ? resolveImageUrl(opts.senderAvatar) : '/favicon.svg';

  try {
    const notification = new Notification(opts.senderName || 'New Message', {
      body: preview,
      icon: iconUrl || '/favicon.svg',
      badge: '/favicon.svg',
      tag: `aether-dm-${opts.conversationId}-${opts.messageId}`,
    });

    notification.onclick = () => {
      try {
        window.focus();
      } catch {
        // Ignore focus errors
      }
      notification.close();
      opts.onClick?.();
    };

    window.setTimeout(() => {
      notification.close();
    }, 6500);
  } catch {
    // Some embedded contexts restrict direct Notification construction
  }
}

export function updateDocumentTitleUnreadCount(unreadCount: number): void {
  if (typeof document === 'undefined') return;
  if (cachedBaseTitle === null) {
    cachedBaseTitle = document.title.replace(/^\(\d+\+?\)\s*/, '');
  }
  const cleanBase = cachedBaseTitle || 'Aetheradix ERP';
  document.title =
    unreadCount > 0 ? `(${unreadCount > 99 ? '99+' : unreadCount}) ${cleanBase}` : cleanBase;
}

