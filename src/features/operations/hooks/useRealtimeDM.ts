import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppStore } from '@/app/store/hooks';
import { usePresenceContext } from '@/features/presence';
import { decryptChatMessage } from '@/utils/chatCrypto';
import {
  chatApiSlice,
  mapDMMessageAsync,
  markDMConversationReadInCache,
  patchDMMessageDeleteInCache,
  patchDMMessageEditInCache,
  upsertDMMessageInCache,
} from '../api/chatSlice';

interface DmMessageEventPayload {
  conversationId: number;
  message: Record<string, unknown>;
}

interface DmMessageUpdatedEventPayload {
  conversationId: number;
  message: {
    id: number | string;
    content?: string;
    edited_at?: string;
    editedAt?: string;
  };
}

interface DmMessageDeletedEventPayload {
  conversationId: number;
  messageId: number | string;
}

interface DmReadEventPayload {
  conversationId: number;
  userId: number;
}

interface DmConversationEventPayload {
  conversationId: number;
  isNew?: boolean;
}

export function useRealtimeDM(myId: number): void {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const { isConnected, subscribeSocketEvent } = usePresenceContext();
  const wasEverConnectedRef = useRef(false);
  const wasDisconnectedRef = useRef(false);

  // Sync missed messages once after recovering from a socket disconnect
  useEffect(() => {
    if (!myId) return;
    if (isConnected) {
      if (wasEverConnectedRef.current && wasDisconnectedRef.current) {
        wasDisconnectedRef.current = false;
        dispatch(
          chatApiSlice.util.invalidateTags([
            { type: 'DMConversations', id: 'LIST' },
            'DMMessages',
          ])
        );
      }
      wasEverConnectedRef.current = true;
    } else if (wasEverConnectedRef.current) {
      wasDisconnectedRef.current = true;
    }
  }, [dispatch, isConnected, myId]);

  useEffect(() => {
    if (!myId) return;

    const unsubMessage = subscribeSocketEvent<DmMessageEventPayload>(
      'dm:message',
      (payload) => {
        if (!payload?.message) return;
        void (async () => {
          const mapped = await mapDMMessageAsync(payload.message);
          upsertDMMessageInCache(dispatch, store.getState, mapped, {
            incrementUnread: mapped.senderId !== myId,
          });
        })();
      }
    );

    const unsubUpdated = subscribeSocketEvent<DmMessageUpdatedEventPayload>(
      'dm:message_updated',
      (payload) => {
        const convId = Number(payload?.conversationId);
        const rawMsg = payload?.message;
        const msgId = Number(rawMsg?.id);
        if (!convId || !msgId) return;

        void (async () => {
          const rawContent = String(rawMsg?.content ?? '');
          const dec = await decryptChatMessage(rawContent, convId);
          patchDMMessageEditInCache(dispatch, store.getState, convId, {
            id: msgId,
            content: dec.text,
            editedAt: String(rawMsg?.edited_at ?? rawMsg?.editedAt ?? new Date().toISOString()),
            isEncrypted: dec.isEncrypted,
            decryptionFailed: dec.decryptionFailed,
          });
        })();
      }
    );

    const unsubDeleted = subscribeSocketEvent<DmMessageDeletedEventPayload>(
      'dm:message_deleted',
      (payload) => {
        const convId = Number(payload?.conversationId);
        const msgId = Number(payload?.messageId);
        if (!convId || !msgId) return;
        patchDMMessageDeleteInCache(dispatch, store.getState, convId, msgId);
      }
    );

    const unsubRead = subscribeSocketEvent<DmReadEventPayload>('dm:read', (payload) => {
      const convId = Number(payload?.conversationId);
      if (convId && Number(payload?.userId) === myId) {
        markDMConversationReadInCache(dispatch, convId);
      }
    });

    const unsubConv = subscribeSocketEvent<DmConversationEventPayload>(
      'dm:conversation',
      (payload) => {
        if (payload?.isNew) {
          dispatch(chatApiSlice.util.invalidateTags([{ type: 'DMConversations', id: 'LIST' }]));
        }
      }
    );

    return () => {
      unsubMessage();
      unsubUpdated();
      unsubDeleted();
      unsubRead();
      unsubConv();
    };
  }, [dispatch, myId, store, subscribeSocketEvent]);
}

