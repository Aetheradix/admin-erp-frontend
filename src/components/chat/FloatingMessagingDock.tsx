import { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { App, message as antMessage } from 'antd';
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
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import {
  useGetDMConversationsQuery,
  useGetDMUsersQuery,
  useCreateDMConversationMutation,
  useGetDMMessagesQuery,
  useSendDMMessageMutation,
  useMarkDMReadMutation,
} from '@/store/api/chatSlice';
import type { ChatUser, DMConversation, DMMessage } from '@/types/chat';
import { resolveImageUrl } from '@/utils/imageUrl';

const QUICK_EMOJIS = ['👍', '❤️', '😂', '🔥', '👏', '🎉', '🤔', '✅'];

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
  showOnline?: boolean;
}

function DockAvatar({ name, avatar, size = 32, showOnline }: DockAvatarProps) {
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
      {showOnline && (
        <span
          className="absolute bottom-0 right-0 rounded-full bg-emerald-500 border-2 border-surface-elevated"
          style={{ width: Math.max(8, size * 0.28), height: Math.max(8, size * 0.28) }}
        />
      )}
    </div>
  );
}

function getConversationRecipient(conv: DMConversation, myId: number): ChatUser | null {
  return (
    conv.recipient ||
    conv.participants.find((p) => p.id !== myId) ||
    conv.participants[0] ||
    null
  );
}

export function FloatingMessagingDock() {
  const { user } = useAuth();
  const myId = Number(user?.id || 0);
  const location = useLocation();
  const navigate = useNavigate();
  const { notification } = App.useApp();

  const isOnMessagesPage = location.pathname.startsWith('/channels');

  // Dock UI State
  const [isListOpen, setIsListOpen] = useState(false);
  const [isNewChatMode, setIsNewChatMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openConvId, setOpenConvId] = useState<number | null>(null);
  const [openRecipient, setOpenRecipient] = useState<ChatUser | null>(null);
  const [isMiniMinimized, setIsMiniMinimized] = useState(false);

  // Mini Chat State
  const [draft, setDraft] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [optimisticByConv, setOptimisticByConv] = useState<Record<number, DMMessage[]>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Notification Watcher Refs
  const seenMsgIdRef = useRef<Map<number, number>>(new Map());
  const initializedSeenRef = useRef(false);

  // Queries
  const { data: conversations = [] } = useGetDMConversationsQuery(undefined, {
    skip: !myId,
    pollingInterval: 5000,
    skipPollingIfUnfocused: true,
  });

  const { data: dmUsers = [], isLoading: loadingUsers } = useGetDMUsersQuery(undefined, {
    skip: !myId || !isNewChatMode,
  });

  const { data: messagesPage, isLoading: loadingMessages } = useGetDMMessagesQuery(
    { conversationId: openConvId!, limit: 40 },
    {
      skip: !openConvId || isOnMessagesPage,
      pollingInterval: 4000,
      skipPollingIfUnfocused: true,
    }
  );

  const [createDM, { isLoading: isCreatingDM }] = useCreateDMConversationMutation();
  const [sendDMMessage] = useSendDMMessageMutation();
  const [markDMRead] = useMarkDMReadMutation();

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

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

  // Global Incoming Message Notification Toast Watcher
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
        const viewingInMiniDock =
          !isOnMessagesPage && openConvId === conv.id && !isMiniMinimized;

        if (isIncoming && !viewingOnFullPage && !viewingInMiniDock) {
          const sender = getConversationRecipient(conv, myId);
          const senderName = sender?.username || 'New Message';
          const previewText =
            lastMsg.content.length > 90
              ? `${lastMsg.content.slice(0, 90)}…`
              : lastMsg.content;

          notification.info({
            key: `dm-notify-${conv.id}`,
            message: `Message from ${senderName}`,
            description: previewText,
            placement: 'topRight',
            duration: 4.5,
            className: 'cursor-pointer rounded-xl shadow-2xl',
            onClick: () => {
              if (window.innerWidth >= 640 && !isOnMessagesPage) {
                setOpenConvId(conv.id);
                setOpenRecipient(sender);
                setIsMiniMinimized(false);
                setIsListOpen(true);
              } else {
                navigate(`/channels/${conv.id}`);
              }
            },
          });
        }
      }
    }
  }, [
    conversations,
    myId,
    location.pathname,
    isOnMessagesPage,
    openConvId,
    isMiniMinimized,
    notification,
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

  const lastMiniMsgId = miniMessages.length > 0 ? miniMessages[miniMessages.length - 1].id : null;
  useEffect(() => {
    if (openConvId && !isMiniMinimized && lastMiniMsgId !== null) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [openConvId, isMiniMinimized, lastMiniMsgId]);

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

  if (!myId || isOnMessagesPage) {
    return null;
  }

  const handleOpenConversation = (conv: DMConversation) => {
    const recipient = getConversationRecipient(conv, myId);
    setOpenConvId(conv.id);
    setOpenRecipient(recipient);
    setIsMiniMinimized(false);
    setIsNewChatMode(false);
    setShowEmojiPicker(false);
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

  const handleSendMiniMessage = async () => {
    const content = draft.trim();
    if (!content || !openConvId) return;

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
      createdAt: new Date().toISOString(),
    };

    setOptimisticByConv((prev) => ({
      ...prev,
      [convId]: [...(prev[convId] || []), optimisticMsg],
    }));
    setDraft('');
    setShowEmojiPicker(false);

    try {
      await sendDMMessage({
        conversationId: convId,
        content,
        type: 'text',
      }).unwrap();
    } catch (err: unknown) {
      setDraft(content);
      antMessage.error(getErrorMessage(err, 'Failed to send message'));
    } finally {
      setOptimisticByConv((prev) => ({
        ...prev,
        [convId]: (prev[convId] || []).filter((m) => m.id !== tempId),
      }));
    }
  };

  return (
    <div className="fixed bottom-0 right-24 z-40 hidden sm:flex items-end gap-3 pointer-events-none">
      {/* ── LEFT MINI CHAT WINDOW (LinkedIn active chat popup) ── */}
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
                showOnline={true}
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-foreground truncate">
                  {resolvedRecipient.username}
                </div>
                <div className="text-[10px] text-muted truncate">
                  {resolvedRecipient.designation || resolvedRecipient.email || 'Direct Message'}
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
              <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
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
                                ? 'bg-primary text-white rounded-br-xs'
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
                          <p className="m-0 whitespace-pre-wrap">{msg.content}</p>
                          <div
                            className={`text-[9px] mt-1 ${
                              isMine && !msg.isDeleted
                                ? 'text-white/75 text-right'
                                : 'text-muted'
                            }`}>
                            {isPending ? 'Sending…' : formatMsgTime(msg.createdAt)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Emoji Picker */}
              {showEmojiPicker && (
                <div className="absolute bottom-14 right-3 bg-surface-elevated border border-border-subtle rounded-xl shadow-xl p-1.5 flex gap-1 z-20">
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        setDraft((prev) => `${prev}${emoji}`);
                        setShowEmojiPicker(false);
                        inputRef.current?.focus();
                      }}
                      className="text-base px-1.5 py-0.5 rounded-md hover:bg-surface-subtle cursor-pointer">
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              {/* Composer */}
              <div className="p-2.5 border-t border-border-subtle bg-surface-subtle flex items-center gap-1.5">
                <input
                  ref={inputRef}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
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
                  className="p-2 rounded-xl bg-primary text-white disabled:opacity-40 hover:bg-primary-hover transition-colors cursor-pointer">
                  <Send size={13} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── RIGHT MESSAGING DOCK (LinkedIn Messaging Drawer) ── */}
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
              showOnline={true}
            />
            <span className="text-xs font-extrabold text-foreground tracking-tight">
              Messaging
            </span>
            {totalUnread > 0 && (
              <span className="px-1.5 py-0.5 min-w-[18px] text-center rounded-full bg-primary text-white text-[10px] font-black leading-none animate-pulse">
                {totalUnread > 99 ? '99+' : totalUnread}
              </span>
            )}
          </div>

          <div
            className="flex items-center gap-1 shrink-0"
            onClick={(e) => e.stopPropagation()}>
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
                      <DockAvatar name={u.username} avatar={u.avatar} size={34} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-foreground truncate">
                          {u.username}
                        </div>
                        <div className="text-[11px] text-muted truncate">
                          {u.designation || u.email || 'Team member'}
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
                    className="mt-1 px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors cursor-pointer">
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
                        showOnline={other?.isOnline}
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
                        <div className="flex items-center justify-between gap-1.5 mt-0.5">
                          <span
                            className={`text-[11px] truncate ${
                              conv.unreadCount > 0
                                ? 'font-semibold text-foreground'
                                : 'text-muted'
                            }`}>
                            {conv.lastMessage?.content ||
                              other?.designation ||
                              'Start a conversation'}
                          </span>
                          {conv.unreadCount > 0 && (
                            <span className="px-1.5 py-0.5 min-w-[18px] text-center rounded-full bg-primary text-white text-[10px] font-black leading-none shrink-0">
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
  );
}

