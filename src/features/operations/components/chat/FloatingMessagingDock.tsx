import { useState, useRef, useEffect, useLayoutEffect, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { message as antMessage } from 'antd';
import {
  ChevronUp,
  ChevronDown,
  Maximize2,
  SquarePen,
  Search,
  Send,
  X,
  Minus,
  Smile,
  ArrowLeft,
  ArrowDown,
  Bell,
  BellOff,
  MessageSquare,
  Lock,
} from 'lucide-react';
import { useAuth } from '@/features/auth';
import {
  useGetDMConversationsQuery,
  useGetDMUsersQuery,
  useCreateDMConversationMutation,
  useGetDMMessagesQuery,
  useLazyGetDMMessagesQuery,
  useSendDMMessageMutation,
  useMarkDMReadMutation,
} from '../../api/chatSlice';
import type { ChatUser, DMConversation, DMMessage } from '@/types/chat';
import { resolveImageUrl } from '@/utils/imageUrl';
import {
  RichChatText,
  GoogleDocsLinkPopover,
} from './chatLinkUtils';
import {
  processPastedTextForLinks,
  serializeMessageWithLinks,
  formatLinkPreviewText,
  type ComposerLinkItem,
  type LinkDisplayMode,
} from './chatLinkHelpers';
import { ChatEmojiPicker } from './ChatEmojiPicker';
import { encryptChatMessage, hasChatEncryptionSupport } from '@/utils/chatCrypto';
import { ChatPresenceDot, ChatPresenceLabel, usePresenceContext } from '@/features/presence';
import { useRealtimeDM } from '../../hooks/useRealtimeDM';
import {
  getBrowserNotificationPermission,
  isChatNotificationSoundEnabled,
  playChatNotificationChime,
  requestBrowserNotificationPermission,
  setChatNotificationSoundEnabled,
  showChatBrowserNotification,
  updateDocumentTitleUnreadCount,
  type BrowserNotificationPermission,
} from '../../utils/chatBrowserNotifications';

const MAX_VISIBLE_NOTIFICATIONS = 4;
const INITIAL_DISMISS_MS = 7000;
const STAGGER_DISMISS_MS = 2000;

interface IncomingMessageToast {
  uid: string;
  conversationId: number;
  messageId: number;
  senderName: string;
  senderAvatar?: string | null;
  recipient: ChatUser | null;
  content: string;
  createdAt: string;
  expiresAt: number;
}

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'U';
  return cleaned
    .split(/\s+/)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function formatShortTime(dateStr?: string): string {
  if (!dateStr) return '';
  const ts = new Date(dateStr).getTime();
  if (Number.isNaN(ts)) return '';
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${days}d`;
}

function formatMsgTime(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const record = err as { data?: { message?: string }; message?: string };
    if (record.data?.message) return record.data.message;
    if (record.message) return record.message;
  }
  return fallback;
}

interface DockAvatarProps {
  name: string;
  avatar?: string | null;
  size?: number;
  userId?: number | null;
}

function DockAvatar({ name, avatar, size = 32, userId }: DockAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = avatar && !imgFailed ? resolveImageUrl(avatar) : '';
  const firstCode = name.charCodeAt(0) || 65;
  const secondCode = name.charCodeAt(1) || 0;
  const hue = (firstCode * 37 + secondCode * 53) % 360;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {src ? (
        <img
          src={src}
          alt={name}
          onError={() => setImgFailed(true)}
          className="rounded-full object-cover block w-full h-full"
        />
      ) : (
        <div
          className="rounded-full flex items-center justify-center text-white font-bold w-full h-full"
          style={{
            background: `hsl(${hue}, 55%, 48%)`,
            fontSize: Math.max(10, Math.round(size * 0.36)),
          }}>
          {getInitials(name)}
        </div>
      )}
      {userId ? <ChatPresenceDot userId={userId} size={Math.max(9, Math.round(size * 0.32))} /> : null}
    </div>
  );
}

function getConversationRecipient(conv: DMConversation, myId: number): ChatUser | null {
  return (
    conv.recipient || conv.participants.find((p) => p.id !== myId) || conv.participants[0] || null
  );
}

export function FloatingMessagingDock() {
  const { user } = useAuth();
  const myId = Number(user?.id || 0);
  const location = useLocation();
  const navigate = useNavigate();
  const { isConnected: isSocketConnected } = usePresenceContext();

  // Keep DM conversations & open thread synced over Socket.IO in real time
  useRealtimeDM(myId);

  const isOnMessagesPage = location.pathname.startsWith('/channels');

  // Dock UI State
  const [isListOpen, setIsListOpen] = useState(false);
  const [isNewChatMode, setIsNewChatMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openConvId, setOpenConvId] = useState<number | null>(null);
  const [openRecipient, setOpenRecipient] = useState<ChatUser | null>(null);
  const [isMiniMinimized, setIsMiniMinimized] = useState(false);

  // Incoming Notification Queue (listed downward, oldest removed first)
  const [incomingToasts, setIncomingToasts] = useState<IncomingMessageToast[]>([]);

  // Mini Chat State
  const [draft, setDraft] = useState('');
  const [dockLinks, setDockLinks] = useState<ComposerLinkItem[]>([]);
  const [activeDockLinkId, setActiveDockLinkId] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [optimisticByConv, setOptimisticByConv] = useState<Record<number, DMMessage[]>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const miniContainerRef = useRef<HTMLDivElement>(null);
  const miniContentRef = useRef<HTMLDivElement>(null);
  const isMiniNearBottomRef = useRef(true);
  const prevMiniScrollKeyRef = useRef<string | null>(null);
  const [showMiniScrollDown, setShowMiniScrollDown] = useState(false);
  const [notifPermission, setNotifPermission] = useState<BrowserNotificationPermission>(() =>
    getBrowserNotificationPermission()
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isChatNotificationSoundEnabled());
  const inputRef = useRef<HTMLInputElement>(null);
  const emojiToggleRef = useRef<HTMLButtonElement>(null);

  const visibleDockLinks = useMemo(
    () => dockLinks.filter((item) => draft.includes(item.textInInput)),
    [dockLinks, draft]
  );

  const activeDockLink = useMemo(
    () => visibleDockLinks.find((item) => item.id === activeDockLinkId) || null,
    [visibleDockLinks, activeDockLinkId]
  );

  // Notification Watcher Refs
  const seenMsgIdRef = useRef<Map<number, number>>(new Map());
  const initializedSeenRef = useRef(false);

  // Queries (Socket.IO handles real-time updates; fall back to 15s polling only if disconnected)
  const { data: conversations = [] } = useGetDMConversationsQuery(undefined, {
    skip: !myId,
    pollingInterval: isSocketConnected ? 0 : 15000,
    skipPollingIfUnfocused: true,
  });

  const { data: dmUsers = [], isLoading: loadingUsers } = useGetDMUsersQuery(undefined, {
    skip: !myId || !isNewChatMode,
  });

  const { data: messagesPage, isLoading: loadingMessages } = useGetDMMessagesQuery(
    { conversationId: openConvId!, limit: 40 },
    {
      skip: !openConvId || isOnMessagesPage,
      pollingInterval: isSocketConnected ? 0 : 15000,
      skipPollingIfUnfocused: true,
    }
  );

  const [fetchConvMessages] = useLazyGetDMMessagesQuery();
  const [createDM, { isLoading: isCreatingDM }] = useCreateDMConversationMutation();
  const [sendDMMessage] = useSendDMMessageMutation();
  const [markDMRead] = useMarkDMReadMutation();

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

  useEffect(() => {
    updateDocumentTitleUnreadCount(totalUnread);
  }, [totalUnread]);

  const handleToggleBrowserNotifications = useCallback(async () => {
    const current = getBrowserNotificationPermission();
    if (current === 'unsupported') {
      antMessage.info('Browser notifications are not supported in this browser.');
      return;
    }
    if (current === 'default') {
      const next = await requestBrowserNotificationPermission();
      setNotifPermission(next);
      if (next === 'granted') {
        setSoundEnabled(true);
        setChatNotificationSoundEnabled(true);
        playChatNotificationChime();
        antMessage.success('Desktop browser notifications enabled for chat.');
      } else if (next === 'denied') {
        antMessage.warning('Notifications were blocked in browser site settings.');
      }
      return;
    }
    if (current === 'denied') {
      antMessage.warning('Desktop notifications are blocked — allow them in browser site settings.');
      return;
    }
    const nextSound = !soundEnabled;
    setSoundEnabled(nextSound);
    setChatNotificationSoundEnabled(nextSound);
    if (nextSound) playChatNotificationChime();
    antMessage.info(
      nextSound ? 'Chat notification sound enabled' : 'Chat notification sound muted (popups stay active)'
    );
  }, [soundEnabled]);

  // Resolve open conversation & recipient
  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === openConvId) || null,
    [conversations, openConvId]
  );

  const resolvedRecipient = useMemo(() => {
    if (activeConversation) {
      return getConversationRecipient(activeConversation, myId) || openRecipient;
    }
    return openRecipient;
  }, [activeConversation, myId, openRecipient]);

  // Append incoming notifications with staggered FIFO expiration (oldest removed first)
  const enqueueToasts = useCallback((items: Omit<IncomingMessageToast, 'expiresAt'>[]) => {
    if (items.length === 0) return;
    const now = Date.now();
    setIncomingToasts((prev) => {
      const existingUids = new Set(prev.map((t) => t.uid));
      const fresh = items.filter((item) => !existingUids.has(item.uid));
      if (fresh.length === 0) return prev;

      let nextExpireAt =
        prev.length > 0
          ? Math.max(now + INITIAL_DISMISS_MS, prev[prev.length - 1].expiresAt + STAGGER_DISMISS_MS)
          : now + INITIAL_DISMISS_MS;

      const added: IncomingMessageToast[] = fresh.map((item, index) => {
        if (index > 0) {
          nextExpireAt += STAGGER_DISMISS_MS;
        }
        return {
          ...item,
          expiresAt: nextExpireAt,
        };
      });

      const combined = [...prev, ...added];
      // Keep only the latest MAX_VISIBLE_NOTIFICATIONS so oldest drop off the top first
      return combined.length > MAX_VISIBLE_NOTIFICATIONS
        ? combined.slice(combined.length - MAX_VISIBLE_NOTIFICATIONS)
        : combined;
    });
  }, []);

  // Auto-remove expired notifications sequentially (oldest at top gets removed first)
  useEffect(() => {
    if (incomingToasts.length === 0) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setIncomingToasts((prev) => {
        if (prev.length === 0) return prev;
        if (prev[0].expiresAt > now) return prev;
        return prev.filter((item) => item.expiresAt > now);
      });
    }, 300);
    return () => window.clearInterval(timer);
  }, [incomingToasts.length]);

  // Global Incoming Message Notification Watcher
  useEffect(() => {
    if (!myId || conversations.length === 0) return;

    if (!initializedSeenRef.current) {
      for (const conv of conversations) {
        if (conv.lastMessage?.id) {
          seenMsgIdRef.current.set(conv.id, conv.lastMessage.id);
        }
      }
      initializedSeenRef.current = true;
      return;
    }

    const newlyArrivedConvs: {
      conv: DMConversation;
      prevSeenId: number;
      showInAppToast: boolean;
      showBrowserPush: boolean;
    }[] = [];

    const isTabFocused =
      typeof document === 'undefined' ? true : !document.hidden && document.hasFocus();

    for (const conv of conversations) {
      const lastMsg = conv.lastMessage;
      if (!lastMsg || !lastMsg.id) continue;

      const prevSeenId = seenMsgIdRef.current.get(conv.id) ?? 0;
      if (lastMsg.id > prevSeenId) {
        seenMsgIdRef.current.set(conv.id, lastMsg.id);

        const isIncoming = lastMsg.senderId !== myId && conv.unreadCount > 0;
        const viewingOnFullPage =
          location.pathname === `/channels/${conv.id}` ||
          location.pathname.startsWith(`/channels/${conv.id}/`);
        const viewingInMiniDock = !isOnMessagesPage && openConvId === conv.id && !isMiniMinimized;
        const activelyFocusedOnThread = isTabFocused && (viewingOnFullPage || viewingInMiniDock);

        if (isIncoming && (!viewingOnFullPage && !viewingInMiniDock || !activelyFocusedOnThread)) {
          newlyArrivedConvs.push({
            conv,
            prevSeenId,
            showInAppToast: !viewingOnFullPage && !viewingInMiniDock,
            showBrowserPush: !activelyFocusedOnThread,
          });
        }
      }
    }

    if (newlyArrivedConvs.length === 0) return;

    let cancelled = false;

    const collectNewMessages = async () => {
      const toastBatch: Omit<IncomingMessageToast, 'expiresAt'>[] = [];
      const browserPushBatch: Array<{
        conversationId: number;
        messageId: number;
        senderName: string;
        senderAvatar?: string | null;
        recipient: ChatUser | null;
        content: string;
        type?: string;
        createdAt: string;
      }> = [];

      for (const { conv, prevSeenId, showInAppToast, showBrowserPush } of newlyArrivedConvs) {
        const sender = getConversationRecipient(conv, myId);
        const senderName = sender?.username || 'New Message';

        // If multiple messages arrived since last poll, fetch recent messages to list each one
        if (conv.unreadCount > 1 && prevSeenId > 0) {
          try {
            const page = await fetchConvMessages(
              { conversationId: conv.id, limit: Math.min(10, conv.unreadCount + 2) },
              false
            ).unwrap();
            const newMsgs = page.messages
              .filter((m) => m.id > prevSeenId && m.senderId !== myId && !m.isDeleted)
              .slice(-MAX_VISIBLE_NOTIFICATIONS);

            if (newMsgs.length > 0) {
              for (const m of newMsgs) {
                const entry = {
                  uid: `${conv.id}-${m.id}`,
                  conversationId: conv.id,
                  messageId: m.id,
                  senderName: m.senderName || senderName,
                  senderAvatar: m.senderAvatar ?? sender?.avatar,
                  recipient: sender,
                  content: m.content,
                  type: m.type,
                  createdAt: m.createdAt,
                };
                if (showInAppToast) toastBatch.push(entry);
                if (showBrowserPush) browserPushBatch.push(entry);
              }
              continue;
            }
          } catch {
            // Fall back to conversation lastMessage preview below
          }
        }

        if (conv.lastMessage) {
          const entry = {
            uid: `${conv.id}-${conv.lastMessage.id}`,
            conversationId: conv.id,
            messageId: conv.lastMessage.id,
            senderName,
            senderAvatar: sender?.avatar,
            recipient: sender,
            content: conv.lastMessage.content,
            type: conv.lastMessage.type,
            createdAt: conv.lastMessage.createdAt,
          };
          if (showInAppToast) toastBatch.push(entry);
          if (showBrowserPush) browserPushBatch.push(entry);
        }
      }

      if (!cancelled && toastBatch.length > 0) {
        // Chronological order so oldest appear at the top and latest appear at the bottom
        toastBatch.sort((a, b) => {
          const timeDiff =
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          return timeDiff !== 0 ? timeDiff : a.messageId - b.messageId;
        });
        enqueueToasts(toastBatch);
      }

      if (!cancelled && browserPushBatch.length > 0) {
        playChatNotificationChime();
        for (const item of browserPushBatch) {
          showChatBrowserNotification({
            conversationId: item.conversationId,
            messageId: item.messageId,
            senderName: item.senderName,
            senderAvatar: item.senderAvatar,
            content: item.content,
            type: item.type,
            onClick: () => {
              setIncomingToasts((prev) =>
                prev.filter((t) => t.conversationId !== item.conversationId)
              );
              if (window.innerWidth >= 640 && !location.pathname.startsWith('/channels')) {
                setOpenConvId(item.conversationId);
                setOpenRecipient(item.recipient);
                setIsMiniMinimized(false);
                setIsListOpen(true);
              } else {
                navigate(`/channels/${item.conversationId}`);
              }
            },
          });
        }
      }
    };

    void collectNewMessages();

    return () => {
      cancelled = true;
    };
  }, [
    conversations,
    myId,
    location.pathname,
    isOnMessagesPage,
    openConvId,
    isMiniMinimized,
    fetchConvMessages,
    enqueueToasts,
    navigate,
  ]);

  // Mark open mini chat as read when viewed
  const openUnreadCount = activeConversation?.unreadCount ?? 0;
  useEffect(() => {
    if (!isOnMessagesPage && openConvId && !isMiniMinimized && openUnreadCount > 0) {
      markDMRead(openConvId)
        .unwrap()
        .catch((err) => {
          console.warn('Failed to mark DM read from dock:', err);
        });
    }
  }, [isOnMessagesPage, openConvId, isMiniMinimized, openUnreadCount, markDMRead]);

  // Merged messages for mini chat window
  const miniMessages = useMemo(() => {
    if (!openConvId) return [];
    const fetched = messagesPage?.messages || [];
    const pending = optimisticByConv[openConvId] || [];
    return [...fetched, ...pending];
  }, [openConvId, messagesPage, optimisticByConv]);

  const scrollMiniToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const el = miniContainerRef.current;
    if (!el) return;
    isMiniNearBottomRef.current = true;
    el.scrollTo({ top: el.scrollHeight, behavior });
    setShowMiniScrollDown(false);
  }, []);

  const handleMiniScroll = useCallback(() => {
    const el = miniContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 80;
    isMiniNearBottomRef.current = nearBottom;
    setShowMiniScrollDown(!nearBottom);
  }, []);

  const lastMiniMsg = miniMessages.length > 0 ? miniMessages[miniMessages.length - 1] : null;
  const lastMiniMsgId = lastMiniMsg ? lastMiniMsg.id : null;
  const lastMiniSenderId = lastMiniMsg ? lastMiniMsg.senderId : null;

  useLayoutEffect(() => {
    if (!openConvId || isMiniMinimized) {
      prevMiniScrollKeyRef.current = null;
      return;
    }
    if (loadingMessages || lastMiniMsgId === null) return;

    const currentKey = `${openConvId}-open`;
    const isOpening = prevMiniScrollKeyRef.current !== currentKey;
    if (isOpening) {
      prevMiniScrollKeyRef.current = currentKey;
      isMiniNearBottomRef.current = true;
      const frame = requestAnimationFrame(() => {
        scrollMiniToBottom('auto');
      });
      return () => cancelAnimationFrame(frame);
    }

    if (lastMiniSenderId === myId || isMiniNearBottomRef.current) {
      const frame = requestAnimationFrame(() => {
        const el = miniContainerRef.current;
        if (!el) return;
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
        isMiniNearBottomRef.current = true;
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [openConvId, isMiniMinimized, loadingMessages, lastMiniMsgId, lastMiniSenderId, myId, scrollMiniToBottom]);

  useEffect(() => {
    const contentEl = miniContentRef.current;
    if (!contentEl || typeof ResizeObserver === 'undefined' || isMiniMinimized) return;
    const observer = new ResizeObserver(() => {
      if (isMiniNearBottomRef.current) {
        const el = miniContainerRef.current;
        if (el) el.scrollTop = el.scrollHeight;
      }
    });
    observer.observe(contentEl);
    return () => observer.disconnect();
  }, [openConvId, isMiniMinimized, loadingMessages]);

  useEffect(() => {
    if (openConvId && !isMiniMinimized) {
      inputRef.current?.focus();
    }
  }, [openConvId, isMiniMinimized]);

  // Filtered lists
  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations.filter((conv) => {
      if (!q) return true;
      const other = getConversationRecipient(conv, myId);
      const name = (other?.username || other?.email || '').toLowerCase();
      const snippet = (conv.lastMessage?.content || '').toLowerCase();
      return name.includes(q) || snippet.includes(q);
    });
  }, [conversations, myId, searchQuery]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dmUsers.filter((u) => {
      if (!u.id || u.id === myId) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.designation || '').toLowerCase().includes(q)
      );
    });
  }, [dmUsers, myId, searchQuery]);

  if (!myId) {
    return null;
  }

  const handleOpenFromToast = (toast: IncomingMessageToast) => {
    setIncomingToasts((prev) => prev.filter((t) => t.conversationId !== toast.conversationId));
    setDockLinks([]);
    setActiveDockLinkId(null);
    if (window.innerWidth >= 640 && !isOnMessagesPage) {
      setOpenConvId(toast.conversationId);
      setOpenRecipient(toast.recipient);
      setIsMiniMinimized(false);
      setIsListOpen(true);
    } else {
      navigate(`/channels/${toast.conversationId}`);
    }
  };

  const handleOpenConversation = (conv: DMConversation) => {
    const recipient = getConversationRecipient(conv, myId);
    setOpenConvId(conv.id);
    setOpenRecipient(recipient);
    setDockLinks([]);
    setActiveDockLinkId(null);
    setIsMiniMinimized(false);
    setIsNewChatMode(false);
    setShowEmojiPicker(false);
    setIncomingToasts((prev) => prev.filter((t) => t.conversationId !== conv.id));
  };

  const handleStartChatWithUser = async (targetUser: ChatUser) => {
    if (isCreatingDM) return;
    const existing = conversations.find((c) => {
      const rec = getConversationRecipient(c, myId);
      return rec?.id === targetUser.id;
    });
    if (existing) {
      handleOpenConversation(existing);
      setSearchQuery('');
      return;
    }

    try {
      const res = await createDM({ targetUserId: targetUser.id }).unwrap();
      setOpenConvId(res.conversation.id);
      setOpenRecipient(res.conversation.recipient || targetUser);
      setIsMiniMinimized(false);
      setIsNewChatMode(false);
      setSearchQuery('');
    } catch (err: unknown) {
      antMessage.error(getErrorMessage(err, 'Failed to start conversation'));
    }
  };

  const handleDockPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData?.getData('text');
    if (!pasted) return;
    const target = e.currentTarget;
    const selectionStart = target.selectionStart ?? draft.length;
    const selectionEnd = target.selectionEnd ?? draft.length;
    const processed = processPastedTextForLinks(draft, pasted, selectionStart, selectionEnd);
    if (!processed) return;

    e.preventDefault();
    setDraft(processed.nextInputValue);
    setDockLinks((prev) => [
      ...prev.filter((item) => processed.nextInputValue.includes(item.textInInput)),
      ...processed.addedLinks,
    ]);
    const latestAdded = processed.addedLinks[processed.addedLinks.length - 1];
    if (latestAdded) {
      setActiveDockLinkId(latestAdded.id);
    }
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(processed.nextCursorPos, processed.nextCursorPos);
      }
    });
  };

  const handleDockLinkLabelChange = (newLabel: string) => {
    if (!activeDockLinkId) return;
    setDockLinks((prev) =>
      prev.map((item) => (item.id === activeDockLinkId ? { ...item, label: newLabel } : item))
    );
  };

  const handleDockLinkModeChange = (newMode: LinkDisplayMode) => {
    if (!activeDockLinkId) return;
    setDockLinks((prev) =>
      prev.map((item) => (item.id === activeDockLinkId ? { ...item, mode: newMode } : item))
    );
  };

  const handleDockRemoveLink = () => {
    if (!activeDockLinkId) return;
    const target = dockLinks.find((item) => item.id === activeDockLinkId);
    if (target) {
      setDraft((prev) => prev.replace(target.textInInput, '').replace(/\s{2,}/g, ' ').trim());
    }
    setDockLinks((prev) => prev.filter((item) => item.id !== activeDockLinkId));
    setActiveDockLinkId(null);
  };

  const handleInsertDockEmoji = (emoji: string) => {
    const input = inputRef.current;
    const start = input?.selectionStart ?? draft.length;
    const end = input?.selectionEnd ?? draft.length;
    const nextValue = `${draft.slice(0, start)}${emoji}${draft.slice(end)}`;
    setDraft(nextValue);
    requestAnimationFrame(() => {
      if (inputRef.current) {
        const nextPos = start + emoji.length;
        inputRef.current.focus();
        inputRef.current.setSelectionRange(nextPos, nextPos);
      }
    });
  };

  const handleSendMiniMessage = async () => {
    const rawContent = draft.trim();
    if (!rawContent || !openConvId) return;

    const prevDraft = draft;
    const prevLinks = dockLinks;
    const content = serializeMessageWithLinks(rawContent, dockLinks);

    const convId = openConvId;
    const tempId = -Date.now();
    const optimisticMsg: DMMessage = {
      id: tempId,
      conversationId: convId,
      senderId: myId,
      senderName: user?.username || 'You',
      senderAvatar: user?.image_url || null,
      content,
      type: 'text',
      isDeleted: false,
      isEdited: false,
      isEncrypted: hasChatEncryptionSupport(),
      createdAt: new Date().toISOString(),
    };

    setOptimisticByConv((prev) => ({
      ...prev,
      [convId]: [...(prev[convId] || []), optimisticMsg],
    }));
    setDraft('');
    setDockLinks([]);
    setActiveDockLinkId(null);
    setShowEmojiPicker(false);

    try {
      const encryptedContent = await encryptChatMessage(content, convId);
      await sendDMMessage({
        conversationId: convId,
        content: encryptedContent,
        type: 'text',
      }).unwrap();
    } catch (err: unknown) {
      setDraft(prevDraft);
      setDockLinks(prevLinks);
      antMessage.error(getErrorMessage(err, 'Failed to send message'));
    } finally {
      setOptimisticByConv((prev) => ({
        ...prev,
        [convId]: (prev[convId] || []).filter((m) => m.id !== tempId),
      }));
    }
  };

  return (
    <>
      {/* ── NON-STACKING VERTICAL FIFO INCOMING MESSAGE NOTIFICATIONS ── */}
      {incomingToasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-5 right-5 z-50 w-80 sm:w-96 flex flex-col gap-2.5 pointer-events-none">
          <AnimatePresence initial={false}>
            {incomingToasts.map((toast) => (
              <motion.div
                key={toast.uid}
                layout
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.94 }}
                transition={{ duration: 0.22 }}
                onClick={() => handleOpenFromToast(toast)}
                className="pointer-events-auto w-full rounded-2xl bg-surface-elevated border border-border-subtle shadow-2xl p-3.5 flex items-start gap-3 cursor-pointer hover:border-primary/40 transition-colors">
                <DockAvatar
                  name={toast.senderName}
                  avatar={toast.senderAvatar}
                  size={36}
                  userId={toast.recipient?.id}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs font-extrabold text-foreground truncate">
                        {toast.senderName}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-primary/15 text-primary shrink-0">
                        New
                      </span>
                    </div>
                    <span className="text-[10px] text-muted shrink-0">
                      {formatShortTime(toast.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-1 mb-0 line-clamp-2 break-words">
                    {formatLinkPreviewText(toast.content)}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIncomingToasts((prev) => prev.filter((item) => item.uid !== toast.uid));
                  }}
                  className="p-1 rounded-lg text-muted hover:text-foreground hover:bg-surface-subtle transition-colors shrink-0 cursor-pointer">
                  <X size={13} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* ── LINKEDIN-STYLE SIDE MESSAGING DOCK (hidden when on /channels) ── */}
      {!isOnMessagesPage && (
        <div className="fixed bottom-0 right-24 z-40 hidden sm:flex items-end gap-3 pointer-events-none">
          {/* LEFT MINI CHAT WINDOW */}
          {openConvId && resolvedRecipient && (
            <div className="w-[330px] pointer-events-auto rounded-t-2xl bg-surface-elevated border border-b-0 border-border-subtle shadow-2xl overflow-hidden flex flex-col">
              {/* Chat Header */}
              <div
                onClick={() => setIsMiniMinimized((prev) => !prev)}
                className="h-12 px-3 flex items-center justify-between bg-surface-subtle border-b border-border-subtle cursor-pointer select-none">
                <div className="flex items-center gap-2.5 min-w-0">
                  <DockAvatar
                    name={resolvedRecipient.username}
                    avatar={resolvedRecipient.avatar}
                    size={30}
                    userId={resolvedRecipient.id}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-foreground truncate flex items-center gap-1">
                      <span className="truncate">{resolvedRecipient.username}</span>
                      {hasChatEncryptionSupport() && (
                        <span title="AES-256-GCM Encrypted" className="text-primary shrink-0">
                          <Lock size={10} />
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-muted truncate">
                      <ChatPresenceLabel userId={resolvedRecipient.id} variant="header" />
                    </div>
                  </div>
                </div>

                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    title="Open in full view"
                    onClick={() => navigate(`/channels/${openConvId}`)}
                    className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-background/70 transition-colors cursor-pointer">
                    <Maximize2 size={13} />
                  </button>
                  <button
                    type="button"
                    title={isMiniMinimized ? 'Restore chat' : 'Minimize chat'}
                    onClick={() => setIsMiniMinimized((prev) => !prev)}
                    className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-background/70 transition-colors cursor-pointer">
                    {isMiniMinimized ? <ChevronUp size={14} /> : <Minus size={14} />}
                  </button>
                  <button
                    type="button"
                    title="Close chat"
                    onClick={() => {
                      setOpenConvId(null);
                      setOpenRecipient(null);
                      setShowEmojiPicker(false);
                    }}
                    className="p-1.5 rounded-lg text-muted hover:text-error hover:bg-background/70 transition-colors cursor-pointer">
                    <X size={14} />
                  </button>
                </div>
              </div>

              {/* Chat Body */}
              {!isMiniMinimized && (
                <div className="h-[368px] flex flex-col bg-surface-elevated relative">
                  <div
                    ref={miniContainerRef}
                    onScroll={handleMiniScroll}
                    className="flex-1 overflow-y-auto px-3 py-3">
                    <div ref={miniContentRef} className="space-y-2">
                    {loadingMessages ? (
                      <div className="h-full flex items-center justify-center text-xs text-muted">
                        Loading messages…
                      </div>
                    ) : miniMessages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center px-4">
                        <DockAvatar
                          name={resolvedRecipient.username}
                          avatar={resolvedRecipient.avatar}
                          size={44}
                        />
                        <p className="text-xs font-bold text-foreground mt-2 mb-0.5">
                          {resolvedRecipient.username}
                        </p>
                        <p className="text-[11px] text-muted">Say hello to start chatting!</p>
                      </div>
                    ) : (
                      miniMessages.map((msg) => {
                        const isMine = msg.senderId === myId;
                        const isPending = msg.id < 0;
                        return (
                          <div
                            key={msg.id}
                            className={`flex ${isMine ? 'justify-end' : 'justify-start'} ${
                              isPending ? 'opacity-70' : ''
                            }`}>
                            <div
                              className={`max-w-[78%] rounded-2xl px-3 py-2 text-xs leading-relaxed break-words ${
                                msg.isDeleted
                                  ? 'bg-surface-subtle text-muted italic border border-dashed border-border-subtle'
                                  : isMine
                                    ? 'bg-primary text-primary-foreground rounded-br-xs'
                                    : 'bg-surface-subtle text-foreground border border-border-subtle rounded-bl-xs'
                              }`}>
                              {msg.type === 'image' && msg.fileUrl && !msg.isDeleted && (
                                <a
                                  href={resolveImageUrl(msg.fileUrl)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="block mb-1.5">
                                  <img
                                    src={resolveImageUrl(msg.fileUrl)}
                                    alt="Attachment"
                                    className="max-h-36 rounded-lg object-cover"
                                  />
                                </a>
                              )}
                              {msg.isDeleted || msg.decryptionFailed ? (
                                <p className="m-0 whitespace-pre-wrap italic">{msg.content}</p>
                              ) : (
                                <RichChatText content={msg.content} isMine={isMine} />
                              )}
                              <div
                                className={`text-[9px] mt-1 flex items-center gap-1 ${
                                  isMine && !msg.isDeleted
                                    ? 'text-primary-foreground/75 justify-end'
                                    : 'text-muted'
                                }`}>
                                {msg.isEncrypted && !msg.isDeleted && (
                                  <Lock size={8} className="shrink-0 opacity-80" />
                                )}
                                <span>{isPending ? 'Sending…' : formatMsgTime(msg.createdAt)}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                    </div>
                  </div>

                  {showMiniScrollDown && (
                    <button
                      type="button"
                      onClick={() => scrollMiniToBottom('smooth')}
                      title="Scroll to latest message"
                      className="absolute right-3 bottom-14 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-elevated border border-primary/30 text-primary text-[11px] font-bold shadow-lg hover:bg-primary/10 transition-colors cursor-pointer">
                      <ArrowDown size={12} />
                      <span>Latest</span>
                    </button>
                  )}

                  {/* Emoji Library Picker */}
                  {showEmojiPicker && (
                    <div className="absolute bottom-14 right-2 z-30">
                      <ChatEmojiPicker
                        compact
                        colorScheme="auto"
                        toggleRef={emojiToggleRef}
                        onSelect={handleInsertDockEmoji}
                        onClose={() => setShowEmojiPicker(false)}
                      />
                    </div>
                  )}

                  {/* Google Docs-style Link Customization Popover */}
                  {activeDockLink ? (
                    <div className="px-2.5 pt-2 pb-1 bg-surface-subtle border-t border-border-subtle">
                      <GoogleDocsLinkPopover
                        key={activeDockLink.id}
                        activeLink={activeDockLink}
                        compact
                        onChangeLabel={handleDockLinkLabelChange}
                        onChangeMode={handleDockLinkModeChange}
                        onRemove={handleDockRemoveLink}
                        onDone={() => setActiveDockLinkId(null)}
                      />
                    </div>
                  ) : visibleDockLinks.length > 0 ? (
                    <div className="px-2.5 py-1.5 bg-surface-subtle border-t border-border-subtle flex flex-wrap items-center gap-1">
                      <span className="text-[10px] font-semibold text-muted">Links:</span>
                      {visibleDockLinks.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveDockLinkId(item.id)}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-semibold hover:bg-primary/20 transition-colors cursor-pointer"
                          title={`Customize "${item.label || item.textInInput}" (${item.url})`}>
                          <span className="max-w-[90px] truncate">
                            {item.mode === 'url' ? item.url : item.label || item.textInInput}
                          </span>
                          <span className="text-[9px] uppercase opacity-75">· {item.mode}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {/* Composer */}
                  <div className="p-2.5 border-t border-border-subtle bg-surface-subtle flex items-center gap-1.5">
                    <input
                      ref={inputRef}
                      value={draft}
                      onChange={(e) => {
                        const nextValue = e.target.value;
                        setDraft(nextValue);
                        setDockLinks((prev) =>
                          prev.filter((item) => nextValue.includes(item.textInInput))
                        );
                      }}
                      onPaste={handleDockPaste}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMiniMessage();
                        }
                      }}
                      placeholder={`Message ${resolvedRecipient.username}…`}
                      className="flex-1 bg-surface-elevated border border-border-subtle rounded-xl px-3 py-1.5 text-xs text-foreground placeholder:text-muted outline-none focus:border-primary"
                    />
                    <button
                      ref={emojiToggleRef}
                      type="button"
                      title="Emoji"
                      onClick={() => setShowEmojiPicker((prev) => !prev)}
                      className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-surface-elevated transition-colors cursor-pointer">
                      <Smile size={15} />
                    </button>
                    <button
                      type="button"
                      title="Send"
                      disabled={!draft.trim()}
                      onClick={handleSendMiniMessage}
                      className="p-2 rounded-xl bg-primary text-primary-foreground disabled:opacity-40 hover:bg-primary-hover transition-colors cursor-pointer">
                      <Send size={13} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* RIGHT MESSAGING DOCK */}
          <div className="w-[292px] pointer-events-auto rounded-t-2xl bg-surface-elevated border border-b-0 border-border-subtle shadow-2xl overflow-hidden flex flex-col">
            {/* Dock Header Bar */}
            <div
              onClick={() => setIsListOpen((prev) => !prev)}
              className="h-12 px-3.5 flex items-center justify-between bg-surface-elevated border-b border-border-subtle cursor-pointer select-none hover:bg-surface-subtle/60 transition-colors">
              <div className="flex items-center gap-2.5 min-w-0">
                <DockAvatar
                  name={user?.username || 'You'}
                  avatar={user?.image_url || null}
                  size={28}
                  userId={myId}
                />
                <span className="text-xs font-extrabold text-foreground tracking-tight">
                  Messaging
                </span>
                {totalUnread > 0 && (
                  <span className="px-1.5 py-0.5 min-w-[18px] text-center rounded-full bg-primary text-primary-foreground text-[10px] font-black leading-none animate-pulse">
                    {totalUnread > 99 ? '99+' : totalUnread}
                  </span>
                )}
              </div>

              <div
                className="flex items-center gap-1 shrink-0"
                onClick={(e) => e.stopPropagation()}>
                {notifPermission !== 'unsupported' && (
                  <button
                    type="button"
                    title={
                      notifPermission === 'default'
                        ? 'Enable browser desktop notifications'
                        : notifPermission === 'denied'
                          ? 'Desktop notifications blocked in browser settings'
                          : soundEnabled
                            ? 'Desktop notifications active (sound on)'
                            : 'Desktop notifications active (sound muted)'
                    }
                    onClick={handleToggleBrowserNotifications}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer relative ${
                      notifPermission === 'default'
                        ? 'text-primary bg-primary/10 hover:bg-primary/20'
                        : notifPermission === 'granted' && soundEnabled
                          ? 'text-emerald-600 hover:bg-surface-subtle'
                          : 'text-muted hover:text-foreground hover:bg-surface-subtle'
                    }`}>
                    {notifPermission === 'denied' || (notifPermission === 'granted' && !soundEnabled) ? (
                      <BellOff size={13} />
                    ) : (
                      <Bell size={13} />
                    )}
                    {notifPermission === 'default' && (
                      <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  title="New message"
                  onClick={() => {
                    setIsListOpen(true);
                    setIsNewChatMode((prev) => !prev);
                    setSearchQuery('');
                  }}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isNewChatMode
                      ? 'bg-primary/15 text-primary'
                      : 'text-muted hover:text-foreground hover:bg-surface-subtle'
                  }`}>
                  <SquarePen size={14} />
                </button>
                <button
                  type="button"
                  title="Open Messages page"
                  onClick={() => navigate('/channels')}
                  className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-surface-subtle transition-colors cursor-pointer">
                  <Maximize2 size={13} />
                </button>
                <button
                  type="button"
                  title={isListOpen ? 'Collapse messaging' : 'Expand messaging'}
                  onClick={() => setIsListOpen((prev) => !prev)}
                  className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-surface-subtle transition-colors cursor-pointer">
                  {isListOpen ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
                </button>
              </div>
            </div>

            {/* Expanded Conversations / New Chat Drawer */}
            {isListOpen && (
              <div className="h-[380px] flex flex-col bg-surface-elevated">
                {/* Search & Mode Bar */}
                <div className="p-2.5 border-b border-border-subtle flex items-center gap-2">
                  {isNewChatMode && (
                    <button
                      type="button"
                      title="Back to conversations"
                      onClick={() => {
                        setIsNewChatMode(false);
                        setSearchQuery('');
                      }}
                      className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-surface-subtle cursor-pointer shrink-0">
                      <ArrowLeft size={14} />
                    </button>
                  )}
                  <div className="relative flex-1">
                    <Search
                      size={13}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
                    />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={isNewChatMode ? 'Search people…' : 'Search messages…'}
                      className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-surface-subtle border border-border-subtle text-foreground placeholder:text-muted outline-none focus:border-primary"
                    />
                  </div>
                </div>

                {/* List */}
                <div className="flex-1 overflow-y-auto divide-y divide-border-subtle/50">
                  {isNewChatMode ? (
                    loadingUsers ? (
                      <div className="p-6 text-center text-xs text-muted">Loading teammates…</div>
                    ) : filteredUsers.length === 0 ? (
                      <div className="p-6 text-center text-xs text-muted">No users found</div>
                    ) : (
                      filteredUsers.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handleStartChatWithUser(u)}
                          className="w-full px-3 py-2.5 flex items-center gap-2.5 text-left hover:bg-surface-subtle transition-colors cursor-pointer">
                          <DockAvatar name={u.username} avatar={u.avatar} size={34} userId={u.id} />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-foreground truncate">
                              {u.username}
                            </div>
                            <div className="text-[11px] text-muted truncate">
                              <ChatPresenceLabel userId={u.id} />
                            </div>
                          </div>
                        </button>
                      ))
                    )
                  ) : filteredConversations.length === 0 ? (
                    <div className="p-8 text-center flex flex-col items-center gap-2">
                      <MessageSquare size={26} className="text-muted/40" />
                      <p className="text-xs font-semibold text-foreground m-0">No messages yet</p>
                      <button
                        type="button"
                        onClick={() => setIsNewChatMode(true)}
                        className="mt-1 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary-hover transition-colors cursor-pointer">
                        Start a Chat
                      </button>
                    </div>
                  ) : (
                    filteredConversations.map((conv) => {
                      const other = getConversationRecipient(conv, myId);
                      const displayName = other?.username || other?.email || 'Unknown User';
                      const isActive = conv.id === openConvId;

                      return (
                        <button
                          key={conv.id}
                          type="button"
                          onClick={() => handleOpenConversation(conv)}
                          className={`w-full px-3 py-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                            isActive ? 'bg-primary/10' : 'hover:bg-surface-subtle'
                          }`}>
                          <DockAvatar
                            name={displayName}
                            avatar={other?.avatar}
                            size={36}
                            userId={other?.id}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`text-xs truncate ${
                                  conv.unreadCount > 0
                                    ? 'font-extrabold text-foreground'
                                    : 'font-semibold text-foreground'
                                }`}>
                                {displayName}
                              </span>
                              <span className="text-[10px] text-muted shrink-0">
                                {formatShortTime(conv.lastMessage?.createdAt || conv.updatedAt)}
                              </span>
                            </div>
                            <ChatPresenceLabel userId={other?.id} />
                            <div className="flex items-center justify-between gap-1.5 mt-0.5">
                              <span
                                className={`text-[11px] truncate ${
                                  conv.unreadCount > 0
                                    ? 'font-semibold text-foreground'
                                    : 'text-muted'
                                }`}>
                                {(conv.lastMessage?.content
                                  ? formatLinkPreviewText(conv.lastMessage.content)
                                  : null) ||
                                  other?.designation ||
                                  'Start a conversation'}
                              </span>
                              {conv.unreadCount > 0 && (
                                <span className="px-1.5 py-0.5 min-w-[18px] text-center rounded-full bg-primary text-primary-foreground text-[10px] font-black leading-none shrink-0">
                                  {conv.unreadCount}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
