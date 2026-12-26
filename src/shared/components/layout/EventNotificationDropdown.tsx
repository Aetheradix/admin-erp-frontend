import { useState, useRef, useEffect, useMemo } from 'react';
import { Tooltip } from 'antd';
import {
  Bell,
  Calendar,
  Clock,
  MapPin,
  ChevronRight,
  CheckCheck,
  AlertCircle,
  ExternalLink,
  MessageSquare,
} from 'lucide-react';
// eslint-disable-next-line no-restricted-imports -- TRANSITIONAL: shared layout composes feature widgets until this composition moves into the app layer
import { useGetEventsQuery } from '@/features/operations';
// eslint-disable-next-line no-restricted-imports -- TRANSITIONAL: shared layout composes feature widgets until this composition moves into the app layer
import { useGetDMConversationsQuery } from '@/features/operations';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import type { ERPEvent } from '@/types/models';
import type { DMConversation } from '@/types/chat';
import { resolveImageUrl } from '@/utils/imageUrl';
// eslint-disable-next-line no-restricted-imports -- TRANSITIONAL: shared layout composes feature widgets until this composition moves into the app layer
import { formatLinkPreviewText } from '@/features/operations';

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

function formatTimeAgo(dateStr?: string): string {
  if (!dateStr) return '';
  const ts = new Date(dateStr).getTime();
  if (Number.isNaN(ts)) return '';
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function EventNotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'messages' | 'events'>('all');
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const myId = Number(user?.id || 0);

  const { data: events = [] } = useGetEventsQuery();
  const { data: conversations = [] } = useGetDMConversationsQuery(undefined, {
    skip: !myId,
    pollingInterval: 5000,
    skipPollingIfUnfocused: true,
  });

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadDMConversations = useMemo(
    () =>
      conversations
        .filter((c: DMConversation) => (c.unreadCount || 0) > 0)
        .slice()
        .sort((a, b) => {
          const tA = new Date(a.lastMessage?.createdAt || a.updatedAt).getTime();
          const tB = new Date(b.lastMessage?.createdAt || b.updatedAt).getTime();
          return tA - tB;
        }),
    [conversations]
  );

  const totalUnreadMessages = useMemo(
    () => unreadDMConversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [unreadDMConversations]
  );

  const hasMandatory = events.some((e: ERPEvent) => e.button_type === 'Mandatory');
  const hasAnyNotification = totalUnreadMessages > 0 || events.length > 0;

  const showMessages = activeTab === 'all' || activeTab === 'messages';
  const showEvents = activeTab === 'all' || activeTab === 'events';

  return (
    <div className="relative" ref={dropdownRef}>
      <Tooltip title="Notifications" mouseEnterDelay={0.3}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Notifications"
          className="erp-icon-btn relative">
          <Bell size={17} />
          {totalUnreadMessages > 0 ? (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold flex items-center justify-center ring-2 ring-background">
              {totalUnreadMessages > 99 ? '99+' : totalUnreadMessages}
            </span>
          ) : (
            hasAnyNotification && (
              <span
                className={`absolute top-2 right-2 w-2 h-2 rounded-full ring-2 ring-background ${
                  hasMandatory ? 'bg-warning' : 'bg-primary'
                }`}
              />
            )
          )}
        </button>
      </Tooltip>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-surface-elevated rounded-[12px] border border-border-subtle overflow-hidden z-50">
          {/* Header */}
          <div className="p-4 bg-surface-subtle border-b border-border-subtle">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Bell size={15} className="text-primary" />
                <h4 className="text-[13px] font-medium text-foreground m-0">
                  Notifications
                </h4>
                {totalUnreadMessages > 0 && (
                  <span className="px-2 py-0.5 rounded-[8px] bg-primary-soft text-primary text-[11px] font-medium">
                    {totalUnreadMessages} new {totalUnreadMessages === 1 ? 'msg' : 'msgs'}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate(activeTab === 'events' ? '/events' : '/channels');
                }}
                className="text-[10px] font-black text-primary hover:underline flex items-center gap-0.5 cursor-pointer">
                View All <ChevronRight size={10} />
              </button>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'messages', label: `Messages (${totalUnreadMessages})` },
                  { id: 'events', label: `Events (${events.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-surface-elevated text-muted hover:text-foreground border border-border-subtle'
                  }`}>
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-border-subtle/50">
            {/* Unread Direct Messages */}
            {showMessages && unreadDMConversations.length > 0 && (
              <div>
                {activeTab === 'all' && (
                  <div className="px-4 py-2 bg-surface-subtle/60 text-[10px] font-black uppercase tracking-wider text-muted flex items-center gap-1.5">
                    <MessageSquare size={11} className="text-primary" />
                    Unread Messages
                  </div>
                )}
                {unreadDMConversations.map((conv) => {
                  const sender =
                    conv.recipient ||
                    conv.participants.find((p) => p.id !== myId) ||
                    conv.participants[0];
                  const senderName = sender?.username || sender?.email || 'Team Member';
                  const avatarUrl = sender?.avatar ? resolveImageUrl(sender.avatar) : '';

                  return (
                    <div
                      key={`dm-${conv.id}`}
                      onClick={() => {
                        setIsOpen(false);
                        navigate(`/channels/${conv.id}`);
                      }}
                      className="p-3.5 bg-primary/5 hover:bg-primary/10 transition-colors cursor-pointer flex items-center gap-3 group">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={senderName}
                          className="w-9 h-9 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shrink-0">
                          {getInitials(senderName)}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-foreground truncate group-hover:text-primary transition-colors">
                            {senderName}
                          </span>
                          <span className="text-[10px] text-muted shrink-0">
                            {formatTimeAgo(conv.lastMessage?.createdAt || conv.updatedAt)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p className="text-[11px] text-muted truncate m-0">
                            {conv.lastMessage?.content
                              ? formatLinkPreviewText(conv.lastMessage.content)
                              : 'Sent you a message'}
                          </p>
                          <span className="px-1.5 py-0.5 min-w-[18px] text-center rounded-full bg-primary text-primary-foreground text-[10px] font-black shrink-0">
                            {conv.unreadCount}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {showMessages && activeTab === 'messages' && unreadDMConversations.length === 0 && (
              <div className="p-8 text-center text-muted flex flex-col items-center gap-2">
                <CheckCheck size={24} className="text-muted/60" />
                <p className="text-xs font-medium m-0">No unread messages</p>
              </div>
            )}

            {/* Company Events */}
            {showEvents && (
              <div>
                {activeTab === 'all' && events.length > 0 && (
                  <div className="px-4 py-2 bg-surface-subtle/60 text-[10px] font-black uppercase tracking-wider text-muted flex items-center gap-1.5">
                    <Calendar size={11} className="text-primary" />
                    Company Events ({events.length})
                  </div>
                )}
                {events.length > 0
                  ? events.slice(0, 5).map((event: ERPEvent) => {
                      const isMandatory = event.button_type === 'Mandatory';
                      const isExternal = event.button_type === 'View Details';

                      return (
                        <div
                          key={event.id}
                          onClick={() => {
                            setIsOpen(false);
                            navigate('/events');
                          }}
                          className={`p-4 transition-colors cursor-pointer flex gap-3 group ${
                            isMandatory
                              ? 'bg-amber-500/5 hover:bg-amber-500/10'
                              : 'hover:bg-surface-subtle/80'
                          }`}>
                          <div
                            className={`w-9 h-9 rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform ${
                              isMandatory
                                ? 'bg-amber-500/15 text-amber-600'
                                : isExternal
                                  ? 'bg-sky-500/15 text-sky-600'
                                  : 'bg-primary/10 text-primary'
                            }`}>
                            {isMandatory ? (
                              <AlertCircle size={16} />
                            ) : isExternal ? (
                              <ExternalLink size={15} />
                            ) : (
                              <Calendar size={16} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[9px] font-black text-primary uppercase tracking-wider bg-primary/10 px-2 py-0.5 rounded-md">
                                  {event.category || 'Event'}
                                </span>
                                {isMandatory && (
                                  <span className="text-[9px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-600 px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                                    ⚠️ Mandatory
                                  </span>
                                )}
                                {isExternal && (
                                  <span className="text-[9px] font-black uppercase tracking-wider bg-sky-500/15 text-sky-600 border border-sky-300 px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                                    Webinar / Link
                                  </span>
                                )}
                              </div>
                              {event.date && (
                                <span className="text-[10px] font-semibold text-muted">
                                  {new Date(event.date).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                  })}
                                </span>
                              )}
                            </div>
                            <h5 className="text-xs font-bold text-foreground truncate group-hover:text-primary transition-colors">
                              {event.title}
                            </h5>
                            <div className="flex items-center gap-3 mt-1 text-[10px] text-muted">
                              {event.time && (
                                <span className="flex items-center gap-1">
                                  <Clock size={10} /> {event.time}
                                </span>
                              )}
                              {event.location && (
                                <span className="flex items-center gap-1 truncate">
                                  <MapPin size={10} /> {event.location}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  : activeTab === 'events' && (
                      <div className="p-8 text-center text-muted flex flex-col items-center gap-2">
                        <CheckCheck size={24} className="text-muted/60" />
                        <p className="text-xs font-medium">No upcoming company events</p>
                      </div>
                    )}
              </div>
            )}

            {activeTab === 'all' && unreadDMConversations.length === 0 && events.length === 0 && (
              <div className="p-8 text-center text-muted flex flex-col items-center gap-2">
                <CheckCheck size={24} className="text-muted/60" />
                <p className="text-xs font-medium">All caught up! No new notifications</p>
              </div>
            )}
          </div>

          <div className="p-3 bg-surface-subtle border-t border-border-subtle flex items-center justify-around">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/channels');
              }}
              className="text-xs font-bold text-foreground hover:text-primary transition-colors cursor-pointer">
              Open Messages
            </button>
            <div className="h-3.5 w-px bg-border-subtle" />
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/events');
              }}
              className="text-xs font-bold text-foreground hover:text-primary transition-colors cursor-pointer">
              Open Event Planner
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
