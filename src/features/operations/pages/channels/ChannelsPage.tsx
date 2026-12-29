import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
  type CSSProperties,
  type ChangeEvent,
} from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare,
  Search,
  Send,
  Smile,
  Paperclip,
  Edit2,
  Trash2,
  Reply,
  X,
  Check,
  Copy,
  Plus,
  RefreshCw,
  ArrowDown,
  ArrowUpCircle,
  Bell,
  BellOff,
  Lock,
  ShieldCheck,
  KeyRound,
  FileText,
  ExternalLink,
} from 'lucide-react';
import { message as antMessage } from 'antd';
import { useAuth } from '@/features/auth';
import {
  useUploadImageMutation,
  useUploadFileMutation,
} from '@/app/store/api/uploadSlice';
import { isPdfAsset } from '@/utils/storageMode';
import { StorageDestinationSelector } from '@/shared/components/ui/composed/StorageDestinationSelector';
import {
  useGetDMUsersQuery,
  useGetDMConversationsQuery,
  useCreateDMConversationMutation,
  useGetDMMessagesQuery,
  useLazyGetDMMessagesQuery,
  useSendDMMessageMutation,
  useEditDMMessageMutation,
  useDeleteDMMessageMutation,
  useMarkDMReadMutation,
} from '../../api/chatSlice';
import type { ChatUser, DMConversationSidebarItem, DMMessage } from '@/types/chat';
import { ChatPresenceDot, ChatPresenceLabel, usePresenceContext } from '@/features/presence';
import {
  getBrowserNotificationPermission,
  isChatNotificationSoundEnabled,
  playChatNotificationChime,
  requestBrowserNotificationPermission,
  setChatNotificationSoundEnabled,
  type BrowserNotificationPermission,
} from '../../utils/chatBrowserNotifications';
import { resolveImageUrl } from '@/utils/imageUrl';
import {
  RichChatText,
  GoogleDocsLinkPopover,
} from '../../components/chat/chatLinkUtils';
import {
  processPastedTextForLinks,
  serializeMessageWithLinks,
  formatLinkPreviewText,
  type ComposerLinkItem,
  type LinkDisplayMode,
} from '../../components/chat/chatLinkHelpers';
import { ChatEmojiPicker } from '../../components/chat/ChatEmojiPicker';
import {
  clearConversationPassphrase,
  encryptChatMessage,
  getConversationKeyFingerprint,
  getConversationPassphrase,
  hasChatEncryptionSupport,
  hasCustomConversationPassphrase,
  setConversationPassphrase,
} from '@/utils/chatCrypto';

// ─── Helpers ────────────────────────────────────────────────────────────────

function getErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const record = err as { data?: { message?: string }; message?: string };
    if (record.data?.message) return record.data.message;
    if (record.message) return record.message;
  }
  return fallback;
}

function formatTime(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Today';
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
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

function timeAgo(dateStr?: string): string {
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

// ─── Sub-components ──────────────────────────────────────────────────────────

interface UserAvatarProps {
  name: string;
  avatar?: string | null;
  size?: number;
  color?: string;
  isOnline?: boolean;
  userId?: number;
}

function UserAvatar({ name, avatar, size = 40, color, isOnline, userId }: UserAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedAvatar = avatar && !imgFailed ? resolveImageUrl(avatar) : '';
  const firstCode = name.charCodeAt(0) || 65;
  const secondCode = name.charCodeAt(1) || 0;
  const hue = (firstCode * 37 + secondCode * 53) % 360;
  const bg = color || `hsl(${hue}, 55%, 48%)`;

  return (
    <div style={{ position: 'relative', flexShrink: 0, width: size, height: size }}>
      {resolvedAvatar ? (
        <img
          src={resolvedAvatar}
          alt={name}
          onError={() => setImgFailed(true)}
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      ) : (
        <div
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            background: bg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 700,
            fontSize: size * 0.36,
            letterSpacing: '-0.5px',
          }}>
          {getInitials(name)}
        </div>
      )}
      {userId ? (
        <ChatPresenceDot userId={userId} size={Math.round(size * 0.32)} />
      ) : isOnline !== undefined && (
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            width: size * 0.28,
            height: size * 0.28,
            borderRadius: '50%',
            background: isOnline ? 'var(--success)' : 'var(--text-muted)',
            border: '2px solid var(--bg-card)',
          }}
        />
      )}
    </div>
  );
}

// ─── DM Conversation List Item ────────────────────────────────────────────────

interface ConversationListItemProps {
  item: DMConversationSidebarItem;
  isActive: boolean;
  onClick: () => void;
}

function ConversationListItem({ item, isActive, onClick }: ConversationListItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 14px',
        borderRadius: 10,
        background: isActive ? 'color-mix(in srgb, var(--accent) 14%, transparent)' : 'transparent',
        border: 'none',
        cursor: 'pointer',
        textAlign: 'left',
        transition: 'background 0.15s',
      }}
      onMouseEnter={(e) => {
        if (!isActive) e.currentTarget.style.background = 'color-mix(in srgb, var(--text) 4%, transparent)';
      }}
      onMouseLeave={(e) => {
        if (!isActive) e.currentTarget.style.background = 'transparent';
      }}>
      <UserAvatar name={item.name} avatar={item.avatar} size={38} userId={item.userId} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
          }}>
          <span
            style={{
              fontSize: 14,
              fontWeight: item.unreadCount > 0 ? 600 : 500,
              color: isActive ? 'var(--accent)' : item.unreadCount > 0 ? 'var(--text)' : 'var(--text)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
            {item.name}
          </span>
          {item.lastActivity && (
            <span style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>
              {timeAgo(item.lastActivity)}
            </span>
          )}
        </div>
        <ChatPresenceLabel userId={item.userId} />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            marginTop: 2,
          }}>
          <span
            style={{
              fontSize: 12,
              color: item.unreadCount > 0 ? 'var(--text)' : 'var(--text-muted)',
              fontWeight: item.unreadCount > 0 ? 500 : 400,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
            {formatLinkPreviewText(item.lastMessage || '') || item.designation || 'Start a conversation'}
          </span>
          {item.unreadCount > 0 && (
            <span
              style={{
                background: 'var(--accent)',
                color: 'var(--accent-contrast)',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 700,
                padding: '1px 7px',
                minWidth: 18,
                textAlign: 'center',
                flexShrink: 0,
              }}>
              {item.unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

// ─── Message Bubble ──────────────────────────────────────────────────────────

interface MessageBubbleProps {
  msg: DMMessage;
  isMine: boolean;
  showAvatar: boolean;
  onReply: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function MessageBubble({ msg, isMine, showAvatar, onReply, onEdit, onDelete }: MessageBubbleProps) {
  const [showActions, setShowActions] = useState(false);
  const [copied, setCopied] = useState(false);
  const isPending = msg.id < 0;

  const handleCopy = () => {
    navigator.clipboard.writeText(msg.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.12 }}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
      style={{
        display: 'flex',
        flexDirection: isMine ? 'row-reverse' : 'row',
        gap: 8,
        padding: '3px 20px',
        position: 'relative',
        marginBottom: showAvatar ? 6 : 1,
        opacity: isPending ? 0.72 : 1,
      }}>
      {/* Avatar */}
      <div style={{ width: 36, flexShrink: 0, paddingTop: 2 }}>
        {showAvatar && !isMine && (
          <UserAvatar name={msg.senderName} avatar={msg.senderAvatar} size={34} />
        )}
      </div>

      {/* Content */}
      <div style={{ maxWidth: '65%', minWidth: 0 }}>
        {showAvatar && !isMine && (
          <div style={{ marginBottom: 3 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>
              {msg.senderName}
            </span>
          </div>
        )}

        {/* Reply reference */}
        {msg.replyToMessage && !msg.isDeleted && (
          <div
            style={{
              borderLeft: '3px solid var(--accent)',
              paddingLeft: 8,
              marginBottom: 4,
              opacity: 0.75,
              fontSize: 11,
              color: 'var(--text-muted)',
            }}>
            <strong>{msg.replyToMessage.senderName}:</strong>{' '}
            {formatLinkPreviewText(msg.replyToMessage.content).slice(0, 60)}
            {formatLinkPreviewText(msg.replyToMessage.content).length > 60 ? '…' : ''}
          </div>
        )}

        <div
          style={{
            background: msg.isDeleted
              ? 'color-mix(in srgb, var(--text) 3%, transparent)'
              : isMine
                ? 'linear-gradient(135deg, var(--accent), var(--accent))'
                : 'color-mix(in srgb, var(--text) 7%, transparent)',
            border: msg.isDeleted ? '1px dashed color-mix(in srgb, var(--text) 10%, transparent)' : 'none',
            borderRadius: isMine ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
            padding: '10px 14px',
            position: 'relative',
          }}>
          {msg.fileUrl && !msg.isDeleted && (msg.type === 'image' && !isPdfAsset(msg.fileUrl) ? (
            <a
              href={resolveImageUrl(msg.fileUrl)}
              target="_blank"
              rel="noreferrer"
              style={{ display: 'block', marginBottom: msg.content ? 8 : 0 }}>
              <img
                src={resolveImageUrl(msg.fileUrl)}
                alt="Attachment"
                style={{
                  maxWidth: 260,
                  maxHeight: 220,
                  borderRadius: 10,
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
            </a>
          ) : (
            <a
              href={resolveImageUrl(msg.fileUrl)}
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 10,
                background: isMine ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.06)',
                color: isMine ? 'var(--accent-contrast)' : 'var(--text)',
                textDecoration: 'none',
                fontSize: 13,
                fontWeight: 600,
                marginBottom: msg.content ? 6 : 0,
              }}>
              <FileText size={16} />
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {isPdfAsset(msg.fileUrl) ? 'PDF Document' : 'Attachment'}
              </span>
              <ExternalLink size={14} />
            </a>
          ))}
          <p
            style={{
              margin: 0,
              fontSize: 14,
              color: msg.isDeleted
                ? 'var(--text-muted)'
                : msg.decryptionFailed
                  ? 'var(--text-muted)'
                  : isMine
                    ? 'var(--accent-contrast)'
                    : 'var(--text)',
              fontStyle: msg.isDeleted || msg.decryptionFailed ? 'italic' : 'normal',
              lineHeight: 1.5,
              wordBreak: 'break-word',
              whiteSpace: 'pre-wrap',
            }}>
            {msg.isDeleted || msg.decryptionFailed ? (
              msg.content
            ) : (
              <RichChatText content={msg.content} isMine={isMine} />
            )}
          </p>
          <div
            style={{
              display: 'flex',
              justifyContent: isMine ? 'flex-end' : 'flex-start',
              alignItems: 'center',
              gap: 6,
              marginTop: 4,
            }}>
            {msg.isEncrypted && !msg.isDeleted && (
              <span
                title={
                  msg.decryptionFailed
                    ? 'Encrypted (passphrase mismatch)'
                    : 'End-to-end encrypted (AES-256-GCM)'
                }
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  color: msg.decryptionFailed
                    ? 'var(--warning)'
                    : isMine
                      ? 'color-mix(in srgb, var(--accent-contrast) 68%, transparent)'
                      : 'var(--accent)',
                }}>
                <Lock size={10} />
              </span>
            )}
            <span
              style={{
                fontSize: 10,
                color: msg.isDeleted ? 'var(--text-subtle)' : isMine ? 'color-mix(in srgb, var(--accent-contrast) 65%, transparent)' : 'var(--text-muted)',
              }}>
              {isPending ? 'Sending…' : formatTime(msg.createdAt)}
            </span>
            {msg.isEdited && !msg.isDeleted && (
              <span
                style={{
                  fontSize: 10,
                  color: isMine ? 'color-mix(in srgb, var(--accent-contrast) 55%, transparent)' : 'var(--text-muted)',
                  fontStyle: 'italic',
                }}>
                edited
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action bar */}
      <AnimatePresence>
        {showActions && !msg.isDeleted && !isPending && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.1 }}
            style={{
              position: 'absolute',
              [isMine ? 'left' : 'right']: '30%',
              top: -14,
              display: 'flex',
              gap: 1,
              background: 'var(--surface-elevated)',
              border: '1px solid color-mix(in srgb, var(--text) 10%, transparent)',
              borderRadius: 8,
              padding: '3px',
              zIndex: 10,
              boxShadow: '0 6px 20px rgba(0,0,0,0.4)',
            }}>
            <button type="button" title="Reply" onClick={onReply} style={actionBtnStyle}>
              <Reply size={13} />
            </button>
            {!msg.decryptionFailed && (
              <button type="button" title="Copy" onClick={handleCopy} style={actionBtnStyle}>
                {copied ? <Check size={13} color="var(--success)" /> : <Copy size={13} />}
              </button>
            )}
            {isMine && (
              <>
                {!msg.decryptionFailed && (
                  <button type="button" title="Edit" onClick={onEdit} style={actionBtnStyle}>
                    <Edit2 size={13} />
                  </button>
                )}
                <button
                  type="button"
                  title="Delete"
                  onClick={onDelete}
                  style={{ ...actionBtnStyle, color: 'var(--error)' }}>
                  <Trash2 size={13} />
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

const actionBtnStyle: CSSProperties = {
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  color: 'var(--text-muted)',
  padding: '4px 5px',
  borderRadius: 5,
  display: 'flex',
  alignItems: 'center',
  transition: 'color 0.15s',
};

// ─── New Conversation Modal ──────────────────────────────────────────────────

interface NewDMModalProps {
  onClose: () => void;
  onSelect: (user: ChatUser) => void;
  currentUserId: number;
}

function NewDMModal({ onClose, onSelect, currentUserId }: NewDMModalProps) {
  const [search, setSearch] = useState('');
  const { data: users = [], isLoading } = useGetDMUsersQuery();

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((u: ChatUser) => {
      const uid = Number(u.id);
      if (!uid || uid === currentUserId) return false;
      const displayName = (u.username || u.email || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const designation = (u.designation || '').toLowerCase();
      return (
        !query ||
        displayName.includes(query) ||
        email.includes(query) ||
        designation.includes(query)
      );
    });
  }, [users, currentUserId, search]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.65)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
      onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.92 }}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--bg-card)',
          border: '1px solid color-mix(in srgb, var(--text) 10%, transparent)',
          borderRadius: 20,
          padding: 24,
          width: '100%',
          maxWidth: 420,
          maxHeight: '70vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
        }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--text)' }}>
            New Direct Message
          </h2>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              padding: 4,
            }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ position: 'relative', marginBottom: 12 }}>
          <Search
            size={14}
            style={{
              position: 'absolute',
              left: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-subtle)',
            }}
          />
          <input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search people by name, email, or role…"
            style={{
              width: '100%',
              padding: '10px 12px 10px 34px',
              borderRadius: 10,
              background: 'color-mix(in srgb, var(--text) 5%, transparent)',
              border: '1px solid color-mix(in srgb, var(--text) 10%, transparent)',
              color: 'var(--text)',
              fontSize: 14,
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {isLoading ? (
            <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 13, marginTop: 24 }}>
              Loading users…
            </p>
          ) : filtered.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--text-subtle)', fontSize: 13, marginTop: 24 }}>
              No users found
            </p>
          ) : (
            filtered.map((u: ChatUser) => {
              const displayName = u.username || u.email || `User ${u.id}`;
              const avatar = u.avatar || null;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() =>
                    onSelect({
                      id: Number(u.id),
                      username: displayName,
                      email: u.email,
                      avatar,
                      designation: u.designation || null,
                    })
                  }
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'color-mix(in srgb, var(--accent) 10%, transparent)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}>
                  <UserAvatar name={displayName} avatar={avatar} size={36} userId={u.id} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 500,
                        color: 'var(--text)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                      {displayName}
                    </div>
                    <div
                        style={{
                          fontSize: 12,
                          color: 'var(--text-muted)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}>
                        <ChatPresenceLabel userId={u.id} />
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </motion.div>
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function ChannelsPage() {
  const { conversationId: conversationIdParam } = useParams<{ conversationId?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const myId = Number(user?.id || 0);
  const { isConnected: isSocketConnected } = usePresenceContext();

  const parsedParamId = conversationIdParam ? Number(conversationIdParam) : null;
  const initialConvId = parsedParamId && Number.isFinite(parsedParamId) ? parsedParamId : null;

  // State
  const [activeConversationId, setActiveConversationId] = useState<number | null>(initialConvId);
  const [selectedRecipient, setSelectedRecipient] = useState<ChatUser | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [editingMsgId, setEditingMsgId] = useState<number | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [replyTo, setReplyTo] = useState<DMMessage | null>(null);
  const [showNewDM, setShowNewDM] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [composerLinks, setComposerLinks] = useState<ComposerLinkItem[]>([]);
  const [activeComposerLinkId, setActiveComposerLinkId] = useState<string | null>(null);
  const [showEncryptionPanel, setShowEncryptionPanel] = useState(false);
  const [passphraseDraft, setPassphraseDraft] = useState('');
  const [keyFingerprint, setKeyFingerprint] = useState('');
  const [encryptionVersion, setEncryptionVersion] = useState(0);
  const [dmSearch, setDmSearch] = useState('');
  const [olderMessagesByConv, setOlderMessagesByConv] = useState<Record<number, DMMessage[]>>({});
  const [olderCursorByConv, setOlderCursorByConv] = useState<
    Record<number, { hasMore: boolean; nextCursor: number | null }>
  >({});
  const [optimisticMessages, setOptimisticMessages] = useState<Record<number, DMMessage[]>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesContentRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const prevScrollConvIdRef = useRef<number | null>(null);
  const isPrependingOlderRef = useRef(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [hasNewBelow, setHasNewBelow] = useState(false);
  const [notifPermission, setNotifPermission] = useState<BrowserNotificationPermission>(() =>
    getBrowserNotificationPermission()
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isChatNotificationSoundEnabled());
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emojiToggleRef = useRef<HTMLButtonElement>(null);

  const encryptionSupported = hasChatEncryptionSupport();
  const isCustomKeyActive = activeConversationId
    ? hasCustomConversationPassphrase(activeConversationId)
    : false;

  useEffect(() => {
    let active = true;
    if (!activeConversationId) return;
    void getConversationKeyFingerprint(activeConversationId).then((fp) => {
      if (active) setKeyFingerprint(fp);
    });
    return () => {
      active = false;
    };
  }, [activeConversationId, encryptionVersion]);

  // Sync URL param changes
  useEffect(() => {
    if (initialConvId && initialConvId !== activeConversationId) {
      setActiveConversationId(initialConvId);
    }
  }, [initialConvId, activeConversationId]);

  // RTK Query (real-time updates arrive via Socket.IO; only poll if socket is disconnected)
  const {
    data: apiConversations = [],
    isLoading: isLoadingConversations,
    refetch: refetchConversations,
  } = useGetDMConversationsQuery(undefined, {
    pollingInterval: isSocketConnected ? 0 : 15000,
    skipPollingIfUnfocused: true,
  });

  const {
    data: messagesPage,
    isLoading: isLoadingMessages,
    isFetching: isFetchingMessages,
    refetch: refetchMessages,
  } = useGetDMMessagesQuery(
    { conversationId: activeConversationId! },
    {
      skip: !activeConversationId,
      pollingInterval: isSocketConnected ? 0 : 15000,
      skipPollingIfUnfocused: true,
    }
  );

  const [fetchOlderMessages, { isFetching: isLoadingOlder }] = useLazyGetDMMessagesQuery();
  const [createDM, { isLoading: isCreatingDM }] = useCreateDMConversationMutation();
  const [sendDMMessage] = useSendDMMessageMutation();
  const [editDMMessage] = useEditDMMessageMutation();
  const [deleteDMMessage] = useDeleteDMMessageMutation();
  const [markDMRead] = useMarkDMReadMutation();
  const [uploadImage, { isLoading: isUploadingImage }] = useUploadImageMutation();
  const [uploadFile, { isLoading: isUploadingFile }] = useUploadFileMutation();
  const isUploadingMedia = isUploadingImage || isUploadingFile;

  // Build DM sidebar items from backend conversations
  const dmSidebarItems: DMConversationSidebarItem[] = useMemo(() => {
    return apiConversations.map((conv) => {
      const other =
        conv.recipient ||
        conv.participants.find((p) => p.id !== myId) ||
        conv.participants[0] ||
        null;
      return {
        userId: other?.id ?? 0,
        conversationId: conv.id,
        name: other?.username || other?.email || 'Unknown User',
        email: other?.email,
        avatar: other?.avatar ?? null,
        designation: other?.designation ?? null,
        isOnline: other?.isOnline,
        lastMessage: conv.lastMessage?.content,
        lastActivity: conv.lastMessage?.createdAt || conv.updatedAt,
        unreadCount: conv.unreadCount || 0,
      };
    });
  }, [apiConversations, myId]);

  // Resolve active recipient from sidebar conversations or explicit selection
  const activeSidebarItem = useMemo(
    () => dmSidebarItems.find((item) => item.conversationId === activeConversationId) || null,
    [dmSidebarItems, activeConversationId]
  );

  const activeRecipient: ChatUser | null = useMemo(() => {
    if (activeSidebarItem) {
      return {
        id: activeSidebarItem.userId,
        username: activeSidebarItem.name,
        email: activeSidebarItem.email,
        avatar: activeSidebarItem.avatar,
        designation: activeSidebarItem.designation,
        isOnline: activeSidebarItem.isOnline,
      };
    }
    if (selectedRecipient && activeConversationId) {
      return selectedRecipient;
    }
    return null;
  }, [activeSidebarItem, selectedRecipient, activeConversationId]);

  const filteredDMs = useMemo(() => {
    const q = dmSearch.trim().toLowerCase();
    if (!q) return dmSidebarItems;
    return dmSidebarItems.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        (u.designation || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
    );
  }, [dmSidebarItems, dmSearch]);

  // Merge older paginated messages + latest fetched page + pending optimistic messages
  const messages: DMMessage[] = useMemo(() => {
    if (!activeConversationId) return [];
    const older = olderMessagesByConv[activeConversationId] || [];
    const latest = messagesPage?.messages || [];
    const pending = optimisticMessages[activeConversationId] || [];

    const byId = new Map<number, DMMessage>();
    for (const m of older) byId.set(m.id, m);
    for (const m of latest) byId.set(m.id, m);
    const merged = Array.from(byId.values()).sort((a, b) => a.id - b.id);

    return [...merged, ...pending];
  }, [activeConversationId, olderMessagesByConv, messagesPage, optimisticMessages]);

  const paginationState = useMemo(() => {
    if (!activeConversationId) return { hasMore: false, nextCursor: null as number | null };
    if (olderCursorByConv[activeConversationId]) {
      return olderCursorByConv[activeConversationId];
    }
    return {
      hasMore: messagesPage?.hasMore ?? false,
      nextCursor: messagesPage?.nextCursor ?? null,
    };
  }, [activeConversationId, olderCursorByConv, messagesPage]);

  const scrollToLatest = useCallback((behavior: ScrollBehavior = 'auto') => {
    const el = messagesContainerRef.current;
    if (!el) return;
    isNearBottomRef.current = true;
    el.scrollTo({ top: el.scrollHeight, behavior });
    setShowScrollToBottom(false);
    setHasNewBelow(false);
  }, []);

  const handleMessagesScroll = useCallback(() => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 120;
    isNearBottomRef.current = nearBottom;
    setShowScrollToBottom(!nearBottom);
    if (nearBottom) {
      setHasNewBelow(false);
    }
  }, []);

  // Scroll cleanly to the latest message on conversation open/switch and when new messages arrive
  const lastMessage = messages.length > 0 ? messages[messages.length - 1] : null;
  const lastMessageId = lastMessage ? lastMessage.id : null;
  const lastMessageSenderId = lastMessage ? lastMessage.senderId : null;

  useLayoutEffect(() => {
    if (!activeConversationId) {
      prevScrollConvIdRef.current = null;
      return;
    }
    if (isLoadingMessages || lastMessageId === null) return;

    const isConversationSwitch = prevScrollConvIdRef.current !== activeConversationId;
    if (isConversationSwitch) {
      prevScrollConvIdRef.current = activeConversationId;
      isNearBottomRef.current = true;
      const frame = requestAnimationFrame(() => {
        scrollToLatest('auto');
      });
      return () => cancelAnimationFrame(frame);
    }

    if (isPrependingOlderRef.current) return;

    if (lastMessageSenderId === myId || isNearBottomRef.current) {
      const frame = requestAnimationFrame(() => {
        const el = messagesContainerRef.current;
        if (!el) return;
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
        isNearBottomRef.current = true;
      });
      return () => cancelAnimationFrame(frame);
    }

    const notifyFrame = requestAnimationFrame(() => {
      setHasNewBelow(true);
      setShowScrollToBottom(true);
    });
    return () => cancelAnimationFrame(notifyFrame);
  }, [activeConversationId, isLoadingMessages, lastMessageId, lastMessageSenderId, myId, scrollToLatest]);

  // Keep pinned to the latest message when images or media finish loading inside the thread
  useEffect(() => {
    const contentEl = messagesContentRef.current;
    if (!contentEl || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (isNearBottomRef.current && !isPrependingOlderRef.current) {
        const containerEl = messagesContainerRef.current;
        if (containerEl) {
          containerEl.scrollTop = containerEl.scrollHeight;
        }
      }
    });
    observer.observe(contentEl);
    return () => observer.disconnect();
  }, [activeConversationId, isLoadingMessages]);

  // Mark conversation as read when opened or when new unread messages arrive
  const activeUnreadCount = activeSidebarItem?.unreadCount ?? 0;
  useEffect(() => {
    if (activeConversationId && activeUnreadCount > 0) {
      markDMRead(activeConversationId)
        .unwrap()
        .catch((err) => {
          console.warn('Failed to mark DM as read:', err);
        });
    }
  }, [activeConversationId, activeUnreadCount, markDMRead]);

  const handleToggleBrowserNotifications = async () => {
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
        antMessage.success('Desktop browser notifications enabled!');
      } else if (next === 'denied') {
        antMessage.warning('Notifications were blocked in browser site settings.');
      }
      return;
    }
    if (current === 'denied') {
      antMessage.warning('Notifications are blocked — allow them in browser site settings.');
      return;
    }
    const nextSound = !soundEnabled;
    setSoundEnabled(nextSound);
    setChatNotificationSoundEnabled(nextSound);
    if (nextSound) playChatNotificationChime();
    antMessage.info(
      nextSound ? 'Chat notification sound enabled' : 'Chat sound muted (desktop popups stay on)'
    );
  };

  // Focus input when switching conversation
  useEffect(() => {
    setReplyTo(null);
    setEditingMsgId(null);
    setShowEmojiPicker(false);
    setShowEncryptionPanel(false);
    setComposerLinks([]);
    setActiveComposerLinkId(null);
    inputRef.current?.focus();
  }, [activeConversationId]);

  // ─── Handlers ──────────────────────────────────────────────────────────────

  const handleSelectUser = async (targetUser: ChatUser) => {
    if (isCreatingDM) return;
    const existing = dmSidebarItems.find((u) => u.userId === targetUser.id);
    if (existing) {
      setActiveConversationId(existing.conversationId);
      setSelectedRecipient(targetUser);
      setShowNewDM(false);
      navigate(`/channels/${existing.conversationId}`);
      return;
    }

    try {
      const result = await createDM({ targetUserId: targetUser.id }).unwrap();
      const convId = result.conversation.id;
      setActiveConversationId(convId);
      setSelectedRecipient(result.conversation.recipient || targetUser);
      setShowNewDM(false);
      navigate(`/channels/${convId}`);
    } catch (err: unknown) {
      antMessage.error(getErrorMessage(err, 'Failed to start conversation'));
    }
  };

  const handleSelectConversation = (item: DMConversationSidebarItem) => {
    setActiveConversationId(item.conversationId);
    setSelectedRecipient({
      id: item.userId,
      username: item.name,
      email: item.email,
      avatar: item.avatar,
      designation: item.designation,
      isOnline: item.isOnline,
    });
    navigate(`/channels/${item.conversationId}`);
    if (item.unreadCount > 0) {
      markDMRead(item.conversationId)
        .unwrap()
        .catch((err) => {
          console.warn('Failed to mark conversation read:', err);
        });
    }
  };

  const handleLoadOlder = async () => {
    if (!activeConversationId || !paginationState.nextCursor || isLoadingOlder) return;
    const container = messagesContainerRef.current;
    const prevScrollHeight = container ? container.scrollHeight : 0;
    isPrependingOlderRef.current = true;
    try {
      const res = await fetchOlderMessages({
        conversationId: activeConversationId,
        before: paginationState.nextCursor,
        limit: 50,
      }).unwrap();
      setOlderMessagesByConv((prev) => {
        const existing = prev[activeConversationId] || [];
        const map = new Map<number, DMMessage>();
        for (const m of res.messages) map.set(m.id, m);
        for (const m of existing) map.set(m.id, m);
        return {
          ...prev,
          [activeConversationId]: Array.from(map.values()).sort((a, b) => a.id - b.id),
        };
      });
      setOlderCursorByConv((prev) => ({
        ...prev,
        [activeConversationId]: {
          hasMore: res.hasMore,
          nextCursor: res.nextCursor,
        },
      }));
      requestAnimationFrame(() => {
        if (container) {
          container.scrollTop = container.scrollHeight - prevScrollHeight;
        }
        isPrependingOlderRef.current = false;
      });
    } catch (err: unknown) {
      isPrependingOlderRef.current = false;
      antMessage.error(getErrorMessage(err, 'Failed to load older messages'));
    }
  };

  const activeComposerLink = useMemo(
    () => composerLinks.find((l) => l.id === activeComposerLinkId) || null,
    [composerLinks, activeComposerLinkId]
  );

  const handleInputPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pastedText = e.clipboardData.getData('text');
    if (!pastedText) return;
    const input = e.currentTarget;
    const start = input.selectionStart ?? messageInput.length;
    const end = input.selectionEnd ?? messageInput.length;

    const result = processPastedTextForLinks(messageInput, pastedText, start, end);
    if (!result) return;

    e.preventDefault();
    setMessageInput(result.nextInputValue);
    setComposerLinks((prev) => [...prev, ...result.addedLinks]);
    setActiveComposerLinkId(result.addedLinks[result.addedLinks.length - 1].id);

    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.selectionStart = result.nextCursorPos;
        inputRef.current.selectionEnd = result.nextCursorPos;
      }
    });
  };

  const handleLinkLabelChange = (linkId: string, newLabel: string) => {
    setComposerLinks((prev) =>
      prev.map((item) => {
        if (item.id !== linkId) return item;
        const fallback = item.textInInput;
        const nextAnchor = item.mode === 'url' ? item.url : newLabel.trim() || fallback;
        if (item.mode !== 'url' && nextAnchor !== item.textInInput) {
          setMessageInput((txt) => txt.replace(item.textInInput, nextAnchor));
        }
        return {
          ...item,
          label: newLabel,
          textInInput: item.mode === 'url' ? item.textInInput : nextAnchor,
        };
      })
    );
  };

  const handleLinkModeChange = (linkId: string, newMode: LinkDisplayMode) => {
    setComposerLinks((prev) =>
      prev.map((item) => {
        if (item.id !== linkId) return item;
        const nextAnchor =
          newMode === 'url' ? item.url : item.label.trim() || item.textInInput || 'Link';
        if (nextAnchor !== item.textInInput) {
          setMessageInput((txt) => txt.replace(item.textInInput, nextAnchor));
        }
        return {
          ...item,
          mode: newMode,
          textInInput: nextAnchor,
        };
      })
    );
  };

  const handleRemoveLink = (linkId: string) => {
    const target = composerLinks.find((l) => l.id === linkId);
    if (target) {
      setMessageInput((txt) => txt.replace(target.textInInput, target.url));
    }
    setComposerLinks((prev) => prev.filter((l) => l.id !== linkId));
    if (activeComposerLinkId === linkId) {
      setActiveComposerLinkId(null);
    }
  };

  const handleSend = async () => {
    const rawTrimmed = messageInput.trim();
    if (!rawTrimmed || !activeConversationId) return;

    const prevLinks = composerLinks;
    const content = serializeMessageWithLinks(rawTrimmed, composerLinks);
    const tempId = -Date.now();
    const convId = activeConversationId;
    const currentReply = replyTo;

    const optimisticMsg: DMMessage = {
      id: tempId,
      conversationId: convId,
      senderId: myId,
      senderName: user?.username || 'You',
      senderAvatar: user?.image_url || null,
      senderDesignation: user?.designation || '',
      content,
      type: 'text',
      isDeleted: false,
      isEdited: false,
      isEncrypted: encryptionSupported,
      createdAt: new Date().toISOString(),
      replyToId: currentReply?.id ?? null,
      replyToMessage: currentReply
        ? {
            id: currentReply.id,
            content: currentReply.content,
            senderId: currentReply.senderId,
            senderName: currentReply.senderName,
          }
        : null,
    };

    setOptimisticMessages((prev) => ({
      ...prev,
      [convId]: [...(prev[convId] || []), optimisticMsg],
    }));
    setMessageInput('');
    setComposerLinks([]);
    setActiveComposerLinkId(null);
    setReplyTo(null);
    setShowEmojiPicker(false);

    try {
      const encryptedContent = await encryptChatMessage(content, convId);
      await sendDMMessage({
        conversationId: convId,
        content: encryptedContent,
        type: 'text',
        replyToId: currentReply?.id ?? null,
      }).unwrap();
    } catch (err: unknown) {
      setMessageInput(rawTrimmed);
      setComposerLinks(prevLinks);
      antMessage.error(getErrorMessage(err, 'Failed to send message'));
    } finally {
      setOptimisticMessages((prev) => ({
        ...prev,
        [convId]: (prev[convId] || []).filter((m) => m.id !== tempId),
      }));
    }
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeConversationId) return;

    const convId = activeConversationId;
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    try {
      let fileUrl: string | undefined;
      if (isPdf) {
        const uploaded = await uploadFile({
          file,
          category: 'chat',
          entityType: 'dm',
          entityId: convId,
        }).unwrap();
        fileUrl = uploaded.data?.url || uploaded.url;
      } else {
        const uploaded = await uploadImage({
          file,
          category: 'chat',
          entityType: 'dm',
          entityId: convId,
        }).unwrap();
        fileUrl = uploaded.data?.url;
      }

      if (!fileUrl) {
        antMessage.error('Upload succeeded but URL was missing');
        return;
      }

      const encryptedCaption = await encryptChatMessage(messageInput.trim() || file.name, convId);
      await sendDMMessage({
        conversationId: convId,
        content: encryptedCaption,
        type: isPdf ? 'file' : 'image',
        fileUrl,
        replyToId: replyTo?.id ?? null,
      }).unwrap();

      setMessageInput('');
      setReplyTo(null);
    } catch (err: unknown) {
      antMessage.error(getErrorMessage(err, 'Failed to send attachment'));
    }
  };

  const handleEdit = async (msgId: number) => {
    const content = editingContent.trim();
    if (!content || !activeConversationId) return;
    const convId = activeConversationId;
    setEditingMsgId(null);

    try {
      const encryptedContent = await encryptChatMessage(content, convId);
      await editDMMessage({ id: msgId, conversationId: convId, content: encryptedContent }).unwrap();
    } catch (err: unknown) {
      antMessage.error(getErrorMessage(err, 'Failed to edit message'));
    }
  };

  const insertEmojiAtCursor = (emoji: string) => {
    const input = inputRef.current;
    const start = input?.selectionStart ?? messageInput.length;
    const end = input?.selectionEnd ?? messageInput.length;
    const nextValue = `${messageInput.slice(0, start)}${emoji}${messageInput.slice(end)}`;
    setMessageInput(nextValue);
    requestAnimationFrame(() => {
      if (inputRef.current) {
        const nextPos = start + emoji.length;
        inputRef.current.focus();
        inputRef.current.setSelectionRange(nextPos, nextPos);
      }
    });
  };

  const handleSavePassphrase = () => {
    if (!activeConversationId) return;
    setConversationPassphrase(activeConversationId, passphraseDraft);
    setEncryptionVersion((v) => v + 1);
    setOlderMessagesByConv((prev) => {
      const next = { ...prev };
      delete next[activeConversationId];
      return next;
    });
    setShowEncryptionPanel(false);
    void refetchMessages();
    void refetchConversations();
    antMessage.success(
      passphraseDraft.trim()
        ? 'Custom encryption passphrase applied for this chat'
        : 'Restored default conversation encryption'
    );
  };

  const handleClearPassphrase = () => {
    if (!activeConversationId) return;
    clearConversationPassphrase(activeConversationId);
    setPassphraseDraft('');
    setEncryptionVersion((v) => v + 1);
    setOlderMessagesByConv((prev) => {
      const next = { ...prev };
      delete next[activeConversationId];
      return next;
    });
    setShowEncryptionPanel(false);
    void refetchMessages();
    void refetchConversations();
    antMessage.success('Restored default conversation encryption');
  };

  const handleDelete = async (msgId: number) => {
    if (!activeConversationId) return;
    const convId = activeConversationId;

    try {
      await deleteDMMessage({ id: msgId, conversationId: convId }).unwrap();
    } catch (err: unknown) {
      antMessage.error(getErrorMessage(err, 'Failed to delete message'));
    }
  };

  // Group messages by date
  const groupedMessages = useMemo(() => {
    const groups: { date: string; messages: DMMessage[] }[] = [];
    let currentDate = '';
    for (const msg of messages) {
      const dateStr = formatDate(msg.createdAt);
      if (dateStr !== currentDate) {
        currentDate = dateStr;
        groups.push({ date: dateStr, messages: [msg] });
      } else {
        groups[groups.length - 1].messages.push(msg);
      }
    }
    return groups;
  }, [messages]);

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div
      style={{
        display: 'flex',
        height: 'calc(100vh - 64px)',
        background: 'var(--bg-page)',
        overflow: 'hidden',
      }}>
      {/* ── LEFT SIDEBAR: Conversations ── */}
      <div
        style={{
          width: 300,
          flexShrink: 0,
          background: 'var(--bg-card)',
          borderRight: '1px solid color-mix(in srgb, var(--text) 6%, transparent)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}>
        {/* Header */}
        <div
          style={{ padding: '16px 16px 12px', borderBottom: '1px solid color-mix(in srgb, var(--text) 6%, transparent)' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
            }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <MessageSquare size={18} color="var(--accent)" />
              <span style={{ fontWeight: 700, fontSize: 16, color: 'var(--text)' }}>Messages</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {notifPermission !== 'unsupported' && (
                <button
                  type="button"
                  onClick={handleToggleBrowserNotifications}
                  title={
                    notifPermission === 'default'
                      ? 'Enable browser desktop notifications'
                      : notifPermission === 'denied'
                        ? 'Desktop notifications blocked in browser settings'
                        : soundEnabled
                          ? 'Desktop notifications active (sound on)'
                          : 'Desktop notifications active (sound muted)'
                  }
                  style={{
                    background:
                      notifPermission === 'default'
                        ? 'color-mix(in srgb, var(--accent) 12%, transparent)'
                        : 'color-mix(in srgb, var(--text) 6%, transparent)',
                    border: '1px solid color-mix(in srgb, var(--text) 10%, transparent)',
                    borderRadius: 8,
                    cursor: 'pointer',
                    color:
                      notifPermission === 'granted' && soundEnabled
                        ? '#10b981'
                        : notifPermission === 'default'
                          ? 'var(--accent)'
                          : 'var(--text-muted)',
                    padding: '6px 8px',
                    display: 'flex',
                    alignItems: 'center',
                  }}>
                  {notifPermission === 'denied' ||
                  (notifPermission === 'granted' && !soundEnabled) ? (
                    <BellOff size={14} />
                  ) : (
                    <Bell size={14} />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowNewDM(true)}
                title="New Message"
                style={{
                  background: 'color-mix(in srgb, var(--accent) 15%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)',
                  borderRadius: 8,
                  cursor: 'pointer',
                  color: 'var(--accent)',
                  padding: '6px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12,
                  fontWeight: 600,
                }}>
                <Plus size={14} />
                New
              </button>
            </div>
          </div>
          {notifPermission === 'default' && (
            <button
              type="button"
              onClick={handleToggleBrowserNotifications}
              style={{
                width: '100%',
                marginBottom: 10,
                padding: '7px 10px',
                borderRadius: 8,
                background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
                border: '1px solid color-mix(in srgb, var(--accent) 28%, transparent)',
                color: 'var(--accent)',
                fontSize: 12,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                cursor: 'pointer',
              }}>
              <Bell size={13} />
              <span>Enable desktop browser notifications</span>
            </button>
          )}
          {/* Search */}
          <div style={{ position: 'relative' }}>
            <Search
              size={13}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-subtle)',
              }}
            />
            <input
              value={dmSearch}
              onChange={(e) => setDmSearch(e.target.value)}
              placeholder="Search conversations…"
              style={{
                width: '100%',
                padding: '8px 10px 8px 30px',
                borderRadius: 8,
                background: 'color-mix(in srgb, var(--text) 5%, transparent)',
                border: '1px solid color-mix(in srgb, var(--text) 8%, transparent)',
                color: 'var(--text)',
                fontSize: 13,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
        </div>

        {/* Conversation list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '6px 6px' }}>
          {isLoadingConversations ? (
            <div
              style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)', fontSize: 13 }}>
              Loading conversations…
            </div>
          ) : filteredDMs.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '40px 16px',
                color: 'var(--text-subtle)',
              }}>
              <MessageSquare
                size={40}
                style={{ opacity: 0.3, marginBottom: 12, marginInline: 'auto' }}
              />
              <p style={{ fontSize: 14, margin: '0 0 4px' }}>
                {dmSearch ? 'No matching conversations' : 'No conversations yet'}
              </p>
              <p style={{ fontSize: 12, margin: 0 }}>Start a new message to chat 1-on-1</p>
            </div>
          ) : (
            filteredDMs.map((item) => (
              <ConversationListItem
                key={item.conversationId}
                item={item}
                isActive={item.conversationId === activeConversationId}
                onClick={() => handleSelectConversation(item)}
              />
            ))
          )}
        </div>
      </div>

      {/* ── MAIN CHAT AREA ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {!activeConversationId || !activeRecipient ? (
          /* Empty state */
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              color: 'var(--text-subtle)',
            }}>
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                background: 'color-mix(in srgb, var(--accent) 10%, transparent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <MessageSquare size={36} color="var(--accent)" style={{ opacity: 0.6 }} />
            </div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: 'var(--text-muted)' }}>
              Direct Messages
            </h3>
            <p
              style={{
                margin: 0,
                fontSize: 14,
                color: 'var(--text-subtle)',
                maxWidth: 320,
                textAlign: 'center',
              }}>
              Select a conversation from the left or start a new one-to-one chat.
            </p>
            <button
              type="button"
              onClick={() => setShowNewDM(true)}
              style={{
                marginTop: 8,
                padding: '10px 24px',
                borderRadius: 10,
                background: 'var(--accent)',
                color: 'var(--accent-contrast)',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}>
              <Plus size={16} />
              Start New Chat
            </button>
          </div>
        ) : (
          <>
            {/* Chat header */}
            <div
              style={{
                padding: '0 20px',
                height: 60,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '1px solid color-mix(in srgb, var(--text) 6%, transparent)',
                background: 'var(--bg-card)',
                flexShrink: 0,
              }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <UserAvatar
                  name={activeRecipient.username}
                  avatar={activeRecipient.avatar}
                  size={38}
                  userId={activeRecipient.id}
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>
                    {activeRecipient.username}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    <ChatPresenceLabel userId={activeRecipient.id} variant="header" />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
                <button
                  type="button"
                  title="Encryption settings & fingerprint"
                  onClick={() => {
                    if (!showEncryptionPanel && activeConversationId) {
                      setPassphraseDraft(getConversationPassphrase(activeConversationId));
                    }
                    setShowEncryptionPanel((prev) => !prev);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 10px',
                    borderRadius: 999,
                    cursor: 'pointer',
                    fontSize: 11,
                    fontWeight: 600,
                    background: isCustomKeyActive
                      ? 'color-mix(in srgb, var(--success) 14%, transparent)'
                      : encryptionSupported
                        ? 'color-mix(in srgb, var(--accent) 12%, transparent)'
                        : 'color-mix(in srgb, var(--warning) 14%, transparent)',
                    border: isCustomKeyActive
                      ? '1px solid color-mix(in srgb, var(--success) 35%, transparent)'
                      : encryptionSupported
                        ? '1px solid color-mix(in srgb, var(--accent) 30%, transparent)'
                        : '1px solid color-mix(in srgb, var(--warning) 35%, transparent)',
                    color: isCustomKeyActive
                      ? 'var(--success)'
                      : encryptionSupported
                        ? 'var(--accent)'
                        : 'var(--warning)',
                  }}>
                  {isCustomKeyActive ? <KeyRound size={12} /> : <ShieldCheck size={12} />}
                  <span>
                    {isCustomKeyActive
                      ? 'Custom E2EE'
                      : encryptionSupported
                        ? 'AES-256 Encrypted'
                        : 'HTTPS Required'}
                  </span>
                </button>

                {showEncryptionPanel && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 42,
                      right: 0,
                      width: 310,
                      zIndex: 30,
                      background: 'var(--bg-card)',
                      border: '1px solid color-mix(in srgb, var(--accent) 35%, transparent)',
                      borderRadius: 14,
                      padding: 14,
                      boxShadow: '0 16px 40px rgba(0,0,0,0.55)',
                    }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 8,
                      }}>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: 'var(--text)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                        }}>
                        <Lock size={13} color="var(--accent)" />
                        Chat Message Encryption
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowEncryptionPanel(false)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          padding: 2,
                        }}>
                        <X size={13} />
                      </button>
                    </div>
                    <p style={{ margin: '0 0 8px', fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.45 }}>
                      Messages are encrypted client-side with AES-256-GCM before leaving your browser.
                      Optionally set a shared secret passphrase with {activeRecipient.username}.
                    </p>
                    <div
                      style={{
                        fontSize: 10,
                        fontFamily: 'monospace',
                        color: 'var(--accent)',
                        background: 'color-mix(in srgb, var(--accent) 10%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--accent) 20%, transparent)',
                        borderRadius: 8,
                        padding: '5px 8px',
                        marginBottom: 10,
                      }}>
                      Key Fingerprint: {keyFingerprint || 'Deriving…'}
                    </div>
                    <input
                      type="password"
                      value={passphraseDraft}
                      onChange={(e) => setPassphraseDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSavePassphrase();
                        }
                      }}
                      placeholder="Optional shared secret passphrase…"
                      style={{
                        width: '100%',
                        boxSizing: 'border-box',
                        padding: '7px 10px',
                        borderRadius: 8,
                        background: 'color-mix(in srgb, var(--text) 6%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--text) 12%, transparent)',
                        color: 'var(--text)',
                        fontSize: 12,
                        outline: 'none',
                        marginBottom: 8,
                      }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                      {isCustomKeyActive && (
                        <button
                          type="button"
                          onClick={handleClearPassphrase}
                          style={{
                            background: 'color-mix(in srgb, var(--text) 6%, transparent)',
                            border: '1px solid color-mix(in srgb, var(--text) 12%, transparent)',
                            color: 'var(--text)',
                            borderRadius: 8,
                            padding: '5px 10px',
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}>
                          Use Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleSavePassphrase}
                        style={{
                          background: 'var(--accent)',
                          border: 'none',
                          color: 'var(--accent-contrast)',
                          borderRadius: 8,
                          padding: '5px 12px',
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}>
                        Apply Key
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  title="Refresh messages"
                  onClick={() => refetchMessages()}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                    padding: 8,
                    borderRadius: 8,
                    display: 'flex',
                  }}>
                  <RefreshCw size={16} className={isFetchingMessages ? 'animate-spin' : ''} />
                </button>
              </div>
            </div>

            {/* Messages area */}
            <div style={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', flexDirection: 'column' }}>
              <div
                ref={messagesContainerRef}
                onScroll={handleMessagesScroll}
                style={{ flex: 1, overflowY: 'auto', padding: '16px 0' }}>
                <div ref={messagesContentRef}>
              {paginationState.hasMore && (
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
                  <button
                    type="button"
                    onClick={handleLoadOlder}
                    disabled={isLoadingOlder}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 14px',
                      borderRadius: 999,
                      background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
                      border: '1px solid color-mix(in srgb, var(--accent) 25%, transparent)',
                      color: 'var(--accent)',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: isLoadingOlder ? 'wait' : 'pointer',
                    }}>
                    <ArrowUpCircle size={14} />
                    {isLoadingOlder ? 'Loading…' : 'Load older messages'}
                  </button>
                </div>
              )}

              {isLoadingMessages ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '60px 20px',
                    color: 'var(--text-muted)',
                    fontSize: 13,
                  }}>
                  Loading messages…
                </div>
              ) : messages.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '60px 20px',
                    color: 'var(--text-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                  }}>
                  <UserAvatar
                    name={activeRecipient.username}
                    avatar={activeRecipient.avatar}
                    size={64}
                  />
                  <h4 style={{ margin: '16px 0 4px', color: 'var(--text-muted)', fontWeight: 600 }}>
                    {activeRecipient.username}
                  </h4>
                  <p style={{ fontSize: 13, margin: 0 }}>
                    This is the beginning of your conversation. Say hello! 👋
                  </p>
                </div>
              ) : (
                groupedMessages.map(({ date, messages: msgs }) => (
                  <div key={date}>
                    {/* Date divider */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '12px 24px',
                      }}>
                      <div style={{ flex: 1, height: 1, background: 'color-mix(in srgb, var(--text) 6%, transparent)' }} />
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: 'var(--text-subtle)',
                          whiteSpace: 'nowrap',
                          background: 'var(--bg-page)',
                          padding: '2px 10px',
                          borderRadius: 10,
                        }}>
                        {date}
                      </span>
                      <div style={{ flex: 1, height: 1, background: 'color-mix(in srgb, var(--text) 6%, transparent)' }} />
                    </div>

                    {msgs.map((msg, idx) => {
                      const prevMsg = idx > 0 ? msgs[idx - 1] : null;
                      const showAvatar =
                        !prevMsg ||
                        prevMsg.senderId !== msg.senderId ||
                        new Date(msg.createdAt).getTime() - new Date(prevMsg.createdAt).getTime() >
                          5 * 60 * 1000;
                      const isMine = msg.senderId === myId;

                      if (editingMsgId === msg.id) {
                        return (
                          <div key={msg.id} style={{ padding: '4px 20px' }}>
                            <div
                              style={{
                                background: 'color-mix(in srgb, var(--accent) 8%, transparent)',
                                border: '1px solid color-mix(in srgb, var(--accent) 25%, transparent)',
                                borderRadius: 12,
                                padding: '10px 14px',
                                maxWidth: '65%',
                                marginLeft: isMine ? 'auto' : 50,
                              }}>
                              <input
                                autoFocus
                                value={editingContent}
                                onChange={(e) => setEditingContent(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleEdit(msg.id);
                                  if (e.key === 'Escape') setEditingMsgId(null);
                                }}
                                style={{
                                  width: '100%',
                                  background: 'transparent',
                                  border: 'none',
                                  color: 'var(--text)',
                                  fontSize: 14,
                                  outline: 'none',
                                }}
                              />
                              <div
                                style={{
                                  display: 'flex',
                                  gap: 8,
                                  marginTop: 8,
                                  fontSize: 12,
                                  color: 'var(--text-muted)',
                                }}>
                                <span>Enter to save · Esc to cancel</span>
                                <button
                                  type="button"
                                  onClick={() => setEditingMsgId(null)}
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: 'var(--error)',
                                    fontSize: 12,
                                  }}>
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEdit(msg.id)}
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: 'var(--accent)',
                                    fontSize: 12,
                                    fontWeight: 600,
                                  }}>
                                  Save
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <MessageBubble
                          key={msg.id}
                          msg={msg}
                          isMine={isMine}
                          showAvatar={showAvatar}
                          onReply={() => {
                            setReplyTo(msg);
                            inputRef.current?.focus();
                          }}
                          onEdit={() => {
                            setEditingMsgId(msg.id);
                            setEditingContent(msg.content);
                          }}
                          onDelete={() => handleDelete(msg.id)}
                        />
                      );
                    })}
                  </div>
                ))
              )}
                <div ref={messagesEndRef} />
                </div>
              </div>

              {showScrollToBottom && (
                <button
                  type="button"
                  onClick={() => scrollToLatest('smooth')}
                  title="Jump to latest chat"
                  style={{
                    position: 'absolute',
                    right: 22,
                    bottom: 16,
                    zIndex: 20,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '7px 13px',
                    borderRadius: 999,
                    background: 'var(--bg-card)',
                    color: 'var(--accent)',
                    border: '1px solid color-mix(in srgb, var(--accent) 35%, transparent)',
                    boxShadow: '0 6px 20px rgba(0, 0, 0, 0.14)',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}>
                  <ArrowDown size={14} />
                  <span>{hasNewBelow ? 'New messages' : 'Latest chat'}</span>
                </button>
              )}
            </div>

            {/* Input area */}
            <div
              style={{
                padding: '12px 20px 16px',
                background: 'var(--bg-card)',
                borderTop: '1px solid color-mix(in srgb, var(--text) 6%, transparent)',
                flexShrink: 0,
                position: 'relative',
              }}>
              {/* Reply preview */}
              <AnimatePresence>
                {replyTo && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      background: 'color-mix(in srgb, var(--accent) 8%, transparent)',
                      border: '1px solid color-mix(in srgb, var(--accent) 20%, transparent)',
                      borderRadius: 10,
                      padding: '8px 12px',
                      marginBottom: 10,
                    }}>
                    <Reply size={14} color="var(--accent)" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}>
                        Replying to {replyTo.senderName}
                      </span>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 12,
                          color: 'var(--text-muted)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}>
                        {formatLinkPreviewText(replyTo.content)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplyTo(null)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--text-muted)',
                      }}>
                      <X size={14} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Emoji Library Picker */}
              <AnimatePresence>
                {showEmojiPicker && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    style={{
                      position: 'absolute',
                      right: 20,
                      bottom: 72,
                      zIndex: 30,
                    }}>
                    <ChatEmojiPicker
                      colorScheme="dark"
                      toggleRef={emojiToggleRef}
                      onSelect={insertEmojiAtCursor}
                      onClose={() => setShowEmojiPicker(false)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf,application/pdf"
                style={{ display: 'none' }}
                onChange={handleImageUpload}
              />

              {/* Google Docs-style Link Appearance Popover */}
              {activeComposerLink && (
                <GoogleDocsLinkPopover
                  key={activeComposerLink.id}
                  activeLink={activeComposerLink}
                  onChangeLabel={(val) => handleLinkLabelChange(activeComposerLink.id, val)}
                  onChangeMode={(mode) => handleLinkModeChange(activeComposerLink.id, mode)}
                  onRemove={() => handleRemoveLink(activeComposerLink.id)}
                  onDone={() => {
                    setActiveComposerLinkId(null);
                    inputRef.current?.focus();
                  }}
                />
              )}

              {/* Quick chips to reopen link editor if popover was closed */}
              {!activeComposerLink &&
                composerLinks.some((l) => messageInput.includes(l.textInInput)) && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                    {composerLinks
                      .filter((l) => messageInput.includes(l.textInInput))
                      .map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => setActiveComposerLinkId(l.id)}
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '3px 9px',
                            borderRadius: 999,
                            background: 'color-mix(in srgb, var(--accent) 14%, transparent)',
                            border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)',
                            color: 'var(--accent)',
                            cursor: 'pointer',
                          }}>
                          🔗 {l.textInInput} ({l.mode}) · edit
                        </button>
                      ))}
                  </div>
                )}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  background: 'color-mix(in srgb, var(--text) 5%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--text) 10%, transparent)',
                  borderRadius: 14,
                  padding: '4px 8px 4px 16px',
                }}>
                <input
                  ref={inputRef}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onPaste={handleInputPaste}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={`Message ${activeRecipient.username}… (paste a URL to format as chip/link)`}
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text)',
                    fontSize: 14,
                    outline: 'none',
                    padding: '8px 0',
                  }}
                />
                <StorageDestinationSelector compact className="mr-1" />
                <button
                  type="button"
                  title="Attach image or PDF"
                  disabled={isUploadingMedia}
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: isUploadingMedia ? 'wait' : 'pointer',
                    color: isUploadingMedia ? 'var(--accent)' : 'var(--text-muted)',
                    padding: '6px',
                    display: 'flex',
                  }}>
                  <Paperclip size={18} />
                </button>
                <button
                  ref={emojiToggleRef}
                  type="button"
                  title="Emoji"
                  onClick={() => setShowEmojiPicker((prev) => !prev)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: showEmojiPicker ? 'var(--accent)' : 'var(--text-muted)',
                    padding: '6px',
                    display: 'flex',
                  }}>
                  <Smile size={18} />
                </button>
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!messageInput.trim()}
                  style={{
                    background: messageInput.trim() ? 'var(--accent)' : 'color-mix(in srgb, var(--accent) 20%, transparent)',
                    border: 'none',
                    borderRadius: 10,
                    cursor: messageInput.trim() ? 'pointer' : 'default',
                    color: 'var(--accent-contrast)',
                    padding: '8px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontWeight: 600,
                    fontSize: 13,
                    transition: 'all 0.15s',
                  }}>
                  <Send size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* New DM modal */}
      <AnimatePresence>
        {showNewDM && (
          <NewDMModal
            onClose={() => setShowNewDM(false)}
            onSelect={handleSelectUser}
            currentUserId={myId}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
