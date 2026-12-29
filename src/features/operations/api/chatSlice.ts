import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { apiSlice } from '@/app/store/api/apiSlice';
import { decryptChatMessage } from '@/utils/chatCrypto';
import type {
  Channel,
  ChannelMember,
  ChannelType,
  ChatMessage,
  ChatUser,
  CreateChannelPayload,
  CreateDMConversationPayload,
  CreateDMConversationResponse,
  DeleteDMMessagePayload,
  DMConversation,
  DMLastMessagePreview,
  DMMessage,
  DMMessagesPage,
  DMMessageType,
  EditDMMessagePayload,
  EditDMMessageResult,
  GetDMMessagesParams,
  MessageAttachment,
  MessageReaction,
  SendDMMessagePayload,
  SendMessagePayload,
} from '@/types/chat';

export type {
  Channel,
  ChannelMember,
  ChannelType,
  ChatMessage,
  ChatUser,
  CreateChannelPayload,
  CreateDMConversationPayload,
  CreateDMConversationResponse,
  DeleteDMMessagePayload,
  DMConversation,
  DMLastMessagePreview,
  DMMessage,
  DMMessagesPage,
  DMMessageType,
  EditDMMessagePayload,
  EditDMMessageResult,
  GetDMMessagesParams,
  MessageAttachment,
  MessageReaction,
  SendDMMessagePayload,
  SendMessagePayload,
};

// ─── Response Mappers (Backend snake_case -> Frontend camelCase) ─────────────

type RawRecord = Record<string, unknown>;

const toNumber = (val: unknown, fallback = 0): number => {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
};

const mapChatUser = (raw: RawRecord | null | undefined): ChatUser => ({
  id: toNumber(raw?.id ?? raw?.user_id),
  username: String(raw?.username ?? raw?.name ?? 'Unknown'),
  email: raw?.email ? String(raw.email) : undefined,
  avatar: raw?.avatar ? String(raw.avatar) : raw?.image_url ? String(raw.image_url) : null,
  designation: raw?.designation ? String(raw.designation) : null,
  isOnline: typeof raw?.isOnline === 'boolean' ? raw.isOnline : undefined,
});

const mapDMConversation = (raw: RawRecord): DMConversation => {
  const rawParticipants = Array.isArray(raw.participants) ? (raw.participants as RawRecord[]) : [];
  const rawRecipient =
    raw.recipient && typeof raw.recipient === 'object' ? (raw.recipient as RawRecord) : null;
  const rawLastMsg =
    raw.last_message && typeof raw.last_message === 'object'
      ? (raw.last_message as RawRecord)
      : raw.lastMessage && typeof raw.lastMessage === 'object'
        ? (raw.lastMessage as RawRecord)
        : null;

  return {
    id: toNumber(raw.id),
    type: 'dm',
    createdAt: String(raw.created_at ?? raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(
      raw.updated_at ?? raw.updatedAt ?? raw.created_at ?? new Date().toISOString()
    ),
    participants: rawParticipants.map((p) => mapChatUser(p)),
    recipient: rawRecipient ? mapChatUser(rawRecipient) : null,
    lastMessage: rawLastMsg
      ? {
          id: toNumber(rawLastMsg.id),
          content: String(rawLastMsg.content ?? ''),
          type: (rawLastMsg.type as DMMessageType) || 'text',
          senderId: toNumber(rawLastMsg.sender_id ?? rawLastMsg.senderId),
          createdAt: String(rawLastMsg.created_at ?? rawLastMsg.createdAt ?? ''),
        }
      : null,
    unreadCount: toNumber(raw.unread_count ?? raw.unreadCount, 0),
  };
};

const mapDMMessage = (raw: RawRecord): DMMessage => {
  const senderObj = raw.sender && typeof raw.sender === 'object' ? (raw.sender as RawRecord) : null;
  const replyObj =
    raw.reply_to && typeof raw.reply_to === 'object'
      ? (raw.reply_to as RawRecord)
      : raw.replyToMessage && typeof raw.replyToMessage === 'object'
        ? (raw.replyToMessage as RawRecord)
        : null;

  const editedAt = raw.edited_at ?? raw.editedAt ?? null;

  return {
    id: toNumber(raw.id),
    conversationId: toNumber(raw.conversation_id ?? raw.conversationId),
    senderId: toNumber(raw.sender_id ?? raw.senderId ?? senderObj?.id),
    senderName: String(senderObj?.username ?? raw.sender_username ?? raw.senderName ?? 'Unknown'),
    senderEmail: senderObj?.email ? String(senderObj.email) : undefined,
    senderAvatar: senderObj?.avatar
      ? String(senderObj.avatar)
      : raw.senderAvatar
        ? String(raw.senderAvatar)
        : null,
    senderDesignation: senderObj?.designation
      ? String(senderObj.designation)
      : raw.senderDesignation
        ? String(raw.senderDesignation)
        : undefined,
    content: String(raw.content ?? ''),
    type: (raw.type as DMMessageType) || 'text',
    fileUrl: raw.file_url ? String(raw.file_url) : raw.fileUrl ? String(raw.fileUrl) : null,
    isDeleted: Boolean(raw.is_deleted ?? raw.isDeleted),
    isEdited: Boolean(editedAt || raw.isEdited),
    editedAt: editedAt ? String(editedAt) : null,
    createdAt: String(raw.created_at ?? raw.createdAt ?? new Date().toISOString()),
    replyToId: replyObj
      ? toNumber(replyObj.id)
      : raw.reply_to_id
        ? toNumber(raw.reply_to_id)
        : null,
    replyToMessage: replyObj
      ? {
          id: toNumber(replyObj.id),
          content: String(replyObj.content ?? ''),
          senderId: toNumber(replyObj.sender_id ?? replyObj.senderId),
          senderName: String(replyObj.sender_username ?? replyObj.senderName ?? 'Unknown'),
        }
      : null,
  };
};

const mapDMConversationAsync = async (raw: RawRecord): Promise<DMConversation> => {
  const conv = mapDMConversation(raw);
  if (conv.lastMessage?.content) {
    const dec = await decryptChatMessage(conv.lastMessage.content, conv.id);
    conv.lastMessage = {
      ...conv.lastMessage,
      content: dec.text,
      isEncrypted: dec.isEncrypted,
      decryptionFailed: dec.decryptionFailed,
    };
  }
  return conv;
};

export const mapDMMessageAsync = async (raw: RawRecord): Promise<DMMessage> => {
  const msg = mapDMMessage(raw);
  if (!msg.isDeleted && msg.content) {
    const dec = await decryptChatMessage(msg.content, msg.conversationId);
    msg.content = dec.text;
    msg.isEncrypted = dec.isEncrypted;
    msg.decryptionFailed = dec.decryptionFailed;
  }
  if (msg.replyToMessage?.content) {
    const replyDec = await decryptChatMessage(msg.replyToMessage.content, msg.conversationId);
    msg.replyToMessage = {
      ...msg.replyToMessage,
      content: replyDec.text,
      isEncrypted: replyDec.isEncrypted,
      decryptionFailed: replyDec.decryptionFailed,
    };
  }
  return msg;
};

// ─── Slice ─────────────────────────────────────────────────────────────────────

export const chatApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // ─── Direct Messages (1-on-1) ────────────────────────────────────────────
    getDMUsers: builder.query<ChatUser[], void>({
      query: () => '/dm/users',
      transformResponse: (response: unknown): ChatUser[] => {
        const res = response as { users?: RawRecord[]; data?: RawRecord[] } | RawRecord[];
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.users)
            ? res.users
            : Array.isArray(res?.data)
              ? res.data
              : [];
        return list.map((u) => mapChatUser(u));
      },
      providesTags: ['User'],
    }),

    getDMConversations: builder.query<DMConversation[], void>({
      query: () => '/dm/conversations',
      transformResponse: async (response: unknown): Promise<DMConversation[]> => {
        const res = response as { conversations?: RawRecord[]; data?: RawRecord[] } | RawRecord[];
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.conversations)
            ? res.conversations
            : Array.isArray(res?.data)
              ? res.data
              : [];
        return Promise.all(list.map(mapDMConversationAsync));
      },
      providesTags: (result) =>
        result
          ? [
              ...result.map((c) => ({ type: 'DMConversations' as const, id: c.id })),
              { type: 'DMConversations', id: 'LIST' },
            ]
          : [{ type: 'DMConversations', id: 'LIST' }],
    }),

    createDMConversation: builder.mutation<
      CreateDMConversationResponse,
      CreateDMConversationPayload
    >({
      query: ({ targetUserId }) => ({
        url: '/dm/conversations',
        method: 'POST',
        body: { targetUserId },
      }),
      transformResponse: async (response: unknown): Promise<CreateDMConversationResponse> => {
        const res = response as { conversation?: RawRecord; isNew?: boolean };
        return {
          conversation: await mapDMConversationAsync((res?.conversation ?? res ?? {}) as RawRecord),
          isNew: Boolean(res?.isNew),
        };
      },
      invalidatesTags: [{ type: 'DMConversations', id: 'LIST' }],
    }),

    getDMMessages: builder.query<DMMessagesPage, GetDMMessagesParams>({
      query: ({ conversationId, before, limit = 50 }) => {
        const params = new URLSearchParams();
        params.set('limit', String(limit));
        if (before) params.set('before', String(before));
        return `/dm/conversations/${conversationId}/messages?${params.toString()}`;
      },
      transformResponse: async (response: unknown): Promise<DMMessagesPage> => {
        const res = response as {
          messages?: RawRecord[];
          hasMore?: boolean;
          nextCursor?: number | null;
        };
        const rawMessages = Array.isArray(res?.messages) ? res.messages : [];
        return {
          messages: await Promise.all(rawMessages.map(mapDMMessageAsync)),
          hasMore: Boolean(res?.hasMore),
          nextCursor: res?.nextCursor != null ? toNumber(res.nextCursor) : null,
        };
      },
      providesTags: (_r, _e, { conversationId }) => [{ type: 'DMMessages', id: conversationId }],
    }),

    sendDMMessage: builder.mutation<DMMessage, SendDMMessagePayload>({
      query: ({ conversationId, content, type = 'text', replyToId = null, fileUrl = null }) => ({
        url: `/dm/conversations/${conversationId}/messages`,
        method: 'POST',
        body: {
          content,
          type,
          reply_to_id: replyToId,
          file_url: fileUrl,
        },
      }),
      transformResponse: async (response: unknown): Promise<DMMessage> => {
        const res = response as { message?: RawRecord };
        return mapDMMessageAsync((res?.message ?? res ?? {}) as RawRecord);
      },
      async onQueryStarted(_arg, { dispatch, getState, queryFulfilled }) {
        try {
          const { data: msg } = await queryFulfilled;
          upsertDMMessageInCache(dispatch, getState, msg, { incrementUnread: false });
        } catch {
          // Handled by caller
        }
      },
    }),

    editDMMessage: builder.mutation<EditDMMessageResult, EditDMMessagePayload>({
      query: ({ id, conversationId, content }) => ({
        url: `/dm/conversations/${conversationId}/messages/${id}`,
        method: 'PATCH',
        body: { content },
      }),
      transformResponse: async (
        response: unknown,
        _meta,
        arg
      ): Promise<EditDMMessageResult> => {
        const res = response as { message?: RawRecord };
        const msg = res?.message;
        const rawContent = String(msg?.content ?? arg.content);
        const dec = await decryptChatMessage(rawContent, arg.conversationId);
        return {
          id: toNumber(msg?.id, arg.id),
          content: dec.text,
          editedAt: String(msg?.edited_at ?? new Date().toISOString()),
          isEncrypted: dec.isEncrypted,
          decryptionFailed: dec.decryptionFailed,
        };
      },
      async onQueryStarted(arg, { dispatch, getState, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          patchDMMessageEditInCache(dispatch, getState, arg.conversationId, data);
        } catch {
          // Handled by caller
        }
      },
    }),

    deleteDMMessage: builder.mutation<void, DeleteDMMessagePayload>({
      query: ({ id, conversationId }) => ({
        url: `/dm/conversations/${conversationId}/messages/${id}`,
        method: 'DELETE',
      }),
      async onQueryStarted(arg, { dispatch, getState, queryFulfilled }) {
        try {
          await queryFulfilled;
          patchDMMessageDeleteInCache(dispatch, getState, arg.conversationId, arg.id);
        } catch {
          // Handled by caller
        }
      },
    }),

    markDMRead: builder.mutation<void, number>({
      query: (conversationId) => ({
        url: `/dm/conversations/${conversationId}/read`,
        method: 'PATCH',
      }),
      async onQueryStarted(conversationId, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          markDMConversationReadInCache(dispatch, conversationId);
        } catch {
          // Handled by caller
        }
      },
    }),

    // ─── Legacy Channel Endpoints (kept for compatibility) ──────────────────
    getChannels: builder.query<Channel[], void>({
      query: () => '/channels/',
      providesTags: ['Channels'],
    }),
    getChannel: builder.query<Channel, number>({
      query: (id) => `/channels/${id}/`,
      providesTags: (_r, _e, id) => [{ type: 'Channels', id }],
    }),
    createChannel: builder.mutation<Channel, CreateChannelPayload>({
      query: (body) => ({ url: '/channels/', method: 'POST', body }),
      invalidatesTags: ['Channels'],
    }),
    updateChannel: builder.mutation<Channel, { id: number; data: Partial<CreateChannelPayload> }>({
      query: ({ id, data }) => ({ url: `/channels/${id}/`, method: 'PATCH', body: data }),
      invalidatesTags: ['Channels'],
    }),
    deleteChannel: builder.mutation<void, number>({
      query: (id) => ({ url: `/channels/${id}/`, method: 'DELETE' }),
      invalidatesTags: ['Channels'],
    }),
    addChannelMember: builder.mutation<void, { channelId: number; userId: number }>({
      query: ({ channelId, userId }) => ({
        url: `/channels/${channelId}/members/`,
        method: 'POST',
        body: { user_id: userId },
      }),
      invalidatesTags: ['Channels'],
    }),
    removeChannelMember: builder.mutation<void, { channelId: number; userId: number }>({
      query: ({ channelId, userId }) => ({
        url: `/channels/${channelId}/members/${userId}/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Channels'],
    }),
    getMessages: builder.query<ChatMessage[], { channelId: number; page?: number }>({
      query: ({ channelId, page = 1 }) => `/channels/${channelId}/messages/?page=${page}`,
      providesTags: (_r, _e, { channelId }) => [{ type: 'ChatMessages', id: channelId }],
    }),
    sendMessage: builder.mutation<ChatMessage, SendMessagePayload>({
      query: ({ channelId, content, replyTo }) => ({
        url: `/channels/${channelId}/messages/`,
        method: 'POST',
        body: { content, reply_to: replyTo },
      }),
      invalidatesTags: (_r, _e, { channelId }) => [
        { type: 'ChatMessages', id: channelId },
        'Channels',
      ],
    }),
    editMessage: builder.mutation<ChatMessage, { id: number; channelId: number; content: string }>({
      query: ({ id, channelId, content }) => ({
        url: `/channels/${channelId}/messages/${id}/`,
        method: 'PATCH',
        body: { content },
      }),
      invalidatesTags: (_r, _e, { channelId }) => [{ type: 'ChatMessages', id: channelId }],
    }),
    deleteMessage: builder.mutation<void, { id: number; channelId: number }>({
      query: ({ id, channelId }) => ({
        url: `/channels/${channelId}/messages/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, { channelId }) => [{ type: 'ChatMessages', id: channelId }],
    }),
    reactToMessage: builder.mutation<void, { messageId: number; channelId: number; emoji: string }>(
      {
        query: ({ messageId, channelId, emoji }) => ({
          url: `/channels/${channelId}/messages/${messageId}/react/`,
          method: 'POST',
          body: { emoji },
        }),
        invalidatesTags: (_r, _e, { channelId }) => [{ type: 'ChatMessages', id: channelId }],
      }
    ),
    pinMessage: builder.mutation<void, { messageId: number; channelId: number }>({
      query: ({ messageId, channelId }) => ({
        url: `/channels/${channelId}/messages/${messageId}/pin/`,
        method: 'POST',
      }),
      invalidatesTags: (_r, _e, { channelId }) => [{ type: 'ChatMessages', id: channelId }],
    }),
    markChannelRead: builder.mutation<void, number>({
      query: (channelId) => ({
        url: `/channels/${channelId}/mark-read/`,
        method: 'POST',
      }),
      invalidatesTags: ['Channels'],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetChannelsQuery,
  useGetChannelQuery,
  useCreateChannelMutation,
  useUpdateChannelMutation,
  useDeleteChannelMutation,
  useAddChannelMemberMutation,
  useRemoveChannelMemberMutation,
  useGetMessagesQuery,
  useSendMessageMutation,
  useEditMessageMutation,
  useDeleteMessageMutation,
  useReactToMessageMutation,
  usePinMessageMutation,
  useMarkChannelReadMutation,
  // DM hooks
  useGetDMUsersQuery,
  useGetDMConversationsQuery,
  useCreateDMConversationMutation,
  useGetDMMessagesQuery,
  useLazyGetDMMessagesQuery,
  useSendDMMessageMutation,
  useEditDMMessageMutation,
  useDeleteDMMessageMutation,
  useMarkDMReadMutation,
} = chatApiSlice;

// ─── Real-Time & Optimistic Cache Patch Helpers ───────────────────────────────

type RootStateLike = Parameters<typeof chatApiSlice.util.selectInvalidatedBy>[0];
type AppThunkDispatch = ThunkDispatch<RootStateLike, undefined, UnknownAction>;

function getCachedDMMessagesArgs(
  getState: () => RootStateLike,
  conversationId: number
): GetDMMessagesParams[] {
  const invalidated = chatApiSlice.util.selectInvalidatedBy(getState(), [
    { type: 'DMMessages', id: conversationId },
  ]);
  const argsList: GetDMMessagesParams[] = [];
  for (const entry of invalidated) {
    if (entry.endpointName === 'getDMMessages' && entry.originalArgs) {
      argsList.push(entry.originalArgs as GetDMMessagesParams);
    }
  }
  return argsList;
}

export function upsertDMMessageInCache(
  dispatch: AppThunkDispatch,
  getState: () => unknown,
  msg: DMMessage,
  options: { incrementUnread?: boolean } = {}
): void {
  const convId = msg.conversationId;
  if (!convId || !msg.id) return;

  const argsList = getCachedDMMessagesArgs(getState as () => RootStateLike, convId);
  for (const args of argsList) {
    dispatch(
      chatApiSlice.util.updateQueryData('getDMMessages', args, (draft) => {
        if (draft.messages.some((m) => m.id === msg.id)) return;
        draft.messages.push(msg);
        draft.messages.sort((a, b) => a.id - b.id);
      })
    );
  }

  let foundConv = false;
  dispatch(
    chatApiSlice.util.updateQueryData('getDMConversations', undefined, (draft) => {
      const idx = draft.findIndex((c) => c.id === convId);
      if (idx === -1) return;
      foundConv = true;
      const target = draft[idx];
      const alreadyApplied = target.lastMessage?.id === msg.id;
      if (!alreadyApplied) {
        target.lastMessage = {
          id: msg.id,
          content: msg.content,
          type: msg.type,
          senderId: msg.senderId,
          createdAt: msg.createdAt,
          isEncrypted: msg.isEncrypted,
          decryptionFailed: msg.decryptionFailed,
        };
        target.updatedAt = msg.createdAt;
        if (options.incrementUnread) {
          target.unreadCount = (target.unreadCount || 0) + 1;
        }
        draft.splice(idx, 1);
        draft.unshift(target);
      }
    })
  );

  if (!foundConv) {
    dispatch(chatApiSlice.util.invalidateTags([{ type: 'DMConversations', id: 'LIST' }]));
  }
}

export function patchDMMessageEditInCache(
  dispatch: AppThunkDispatch,
  getState: () => unknown,
  conversationId: number,
  edited: EditDMMessageResult
): void {
  const argsList = getCachedDMMessagesArgs(getState as () => RootStateLike, conversationId);
  for (const args of argsList) {
    dispatch(
      chatApiSlice.util.updateQueryData('getDMMessages', args, (draft) => {
        const msg = draft.messages.find((m) => m.id === edited.id);
        if (msg) {
          msg.content = edited.content;
          msg.isEdited = true;
          msg.editedAt = edited.editedAt;
          msg.isEncrypted = edited.isEncrypted;
          msg.decryptionFailed = edited.decryptionFailed;
        }
      })
    );
  }

  dispatch(
    chatApiSlice.util.updateQueryData('getDMConversations', undefined, (draft) => {
      const conv = draft.find((c) => c.id === conversationId);
      if (conv?.lastMessage && conv.lastMessage.id === edited.id) {
        conv.lastMessage.content = edited.content;
        conv.lastMessage.isEncrypted = edited.isEncrypted;
        conv.lastMessage.decryptionFailed = edited.decryptionFailed;
      }
    })
  );
}

export function patchDMMessageDeleteInCache(
  dispatch: AppThunkDispatch,
  getState: () => unknown,
  conversationId: number,
  messageId: number
): void {
  const argsList = getCachedDMMessagesArgs(getState as () => RootStateLike, conversationId);
  for (const args of argsList) {
    dispatch(
      chatApiSlice.util.updateQueryData('getDMMessages', args, (draft) => {
        const msg = draft.messages.find((m) => m.id === messageId);
        if (msg) {
          msg.isDeleted = true;
          msg.content = '[Message deleted]';
        }
      })
    );
  }

  dispatch(
    chatApiSlice.util.updateQueryData('getDMConversations', undefined, (draft) => {
      const conv = draft.find((c) => c.id === conversationId);
      if (conv?.lastMessage && conv.lastMessage.id === messageId) {
        conv.lastMessage.content = '[Message deleted]';
        conv.lastMessage.isEncrypted = false;
        conv.lastMessage.decryptionFailed = false;
      }
    })
  );
}

export function markDMConversationReadInCache(
  dispatch: AppThunkDispatch,
  conversationId: number
): void {
  dispatch(
    chatApiSlice.util.updateQueryData('getDMConversations', undefined, (draft) => {
      const conv = draft.find((c) => c.id === conversationId);
      if (conv) {
        conv.unreadCount = 0;
      }
    })
  );
}
