export type ChannelType = 'public' | 'private' | 'direct' | 'project';

export type DMMessageType = 'text' | 'file' | 'image' | 'system';

export interface ChatUser {
  id: number;
  username: string;
  email?: string;
  avatar?: string | null;
  designation?: string | null;
  isOnline?: boolean;
}

export interface DMReplyReference {
  id: number;
  content: string;
  senderId: number;
  senderName: string;
  isEncrypted?: boolean;
  decryptionFailed?: boolean;
}

export interface DMMessage {
  id: number;
  conversationId: number;
  senderId: number;
  senderName: string;
  senderEmail?: string;
  senderAvatar?: string | null;
  senderDesignation?: string;
  content: string;
  type: DMMessageType;
  fileUrl?: string | null;
  isDeleted: boolean;
  isEdited: boolean;
  isEncrypted?: boolean;
  decryptionFailed?: boolean;
  editedAt?: string | null;
  createdAt: string;
  replyToId?: number | null;
  replyToMessage?: DMReplyReference | null;
}

export interface DMLastMessagePreview {
  id: number;
  content: string;
  type: DMMessageType;
  senderId: number;
  createdAt: string;
  isEncrypted?: boolean;
  decryptionFailed?: boolean;
}

export interface DMConversation {
  id: number;
  type: 'dm';
  createdAt: string;
  updatedAt: string;
  participants: ChatUser[];
  recipient: ChatUser | null;
  lastMessage: DMLastMessagePreview | null;
  unreadCount: number;
}

export interface DMMessagesPage {
  messages: DMMessage[];
  hasMore: boolean;
  nextCursor: number | null;
}

export interface DMConversationSidebarItem {
  userId: number;
  conversationId: number;
  name: string;
  email?: string;
  avatar?: string | null;
  designation?: string | null;
  isOnline?: boolean;
  lastMessage?: string;
  lastActivity?: string;
  unreadCount: number;
}

export interface CreateDMConversationPayload {
  targetUserId: number;
}

export interface CreateDMConversationResponse {
  conversation: DMConversation;
  isNew: boolean;
}

export interface GetDMMessagesParams {
  conversationId: number;
  before?: number | null;
  limit?: number;
}

export interface SendDMMessagePayload {
  conversationId: number;
  content: string;
  type?: DMMessageType;
  replyToId?: number | null;
  fileUrl?: string | null;
}

export interface EditDMMessagePayload {
  id: number;
  conversationId: number;
  content: string;
}

export interface EditDMMessageResult {
  id: number;
  content: string;
  editedAt: string;
  isEncrypted?: boolean;
  decryptionFailed?: boolean;
}

export interface DeleteDMMessagePayload {
  id: number;
  conversationId: number;
}

// ─── Legacy Channel Types (kept for backwards compatibility) ─────────────────

export interface ChannelMember {
  id: number;
  name: string;
  avatar?: string;
  role?: string;
  isOnline?: boolean;
  designation?: string;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  users: number[];
}

export interface MessageAttachment {
  id: number;
  name: string;
  url: string;
  size: number;
  type: string;
  mimeType: string;
}

export interface ChatMessage {
  id: number;
  channelId: number;
  senderId: number;
  senderName: string;
  senderAvatar?: string;
  senderDesignation?: string;
  content: string;
  type: DMMessageType;
  attachments?: MessageAttachment[];
  reactions?: MessageReaction[];
  replyTo?: number;
  replyToMessage?: ChatMessage;
  isEdited?: boolean;
  isPinned?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Channel {
  id: number;
  name: string;
  description?: string;
  type: ChannelType;
  icon?: string;
  color?: string;
  members: ChannelMember[];
  memberCount: number;
  lastMessage?: ChatMessage;
  lastActivity?: string;
  unreadCount?: number;
  createdBy?: number;
  createdAt: string;
  isPinned?: boolean;
  projectId?: number;
}

export interface CreateChannelPayload {
  name: string;
  description?: string;
  type: ChannelType;
  memberIds: number[];
  icon?: string;
  color?: string;
  projectId?: number;
}

export interface SendMessagePayload {
  channelId: number;
  content: string;
  replyTo?: number;
}
