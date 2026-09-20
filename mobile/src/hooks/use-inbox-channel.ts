import { useEffect, useRef } from 'react';
import { getEcho } from '@/utils/echo';
import { useAuthStore } from '@/store/use-auth-store';
import { useChatStore } from '@/store/use-chat-store';
import { ChatMessage } from '@/types/chat';
import {
  releaseConversation,
  retainConversation,
} from '@/utils/chat-subscriptions';

const RELOAD_THROTTLE_MS = 2000;

/**
 * Keep the conversation list inbox live. Retains every known
 * conversation channel for preview updates and listens on the
 * recipient user channel for brand-new conversations.
 */
export function useInboxChannel(role: 'staff' | 'customer') {
  const userId = useAuthStore((s) => s.user?.id);
  const loadConversations = useChatStore((s) => s.loadConversations);
  const lastReloadRef = useRef(0);

  const idsKey = useChatStore((s) => s.conversations.map((c) => c.id).join(','));

  useEffect(() => {
    const ids = idsKey
      ? idsKey
          .split(',')
          .map(Number)
          .filter((id) => Number.isFinite(id))
      : [];

    ids.forEach((id) => {
      void retainConversation(id);
    });

    return () => {
      ids.forEach((id) => {
        void releaseConversation(id);
      });
    };
  }, [idsKey]);

  useEffect(() => {
    if (!userId) {
      return;
    }

    const channelName = `App.Models.User.${userId}`;
    let isMounted = true;
    let channelRef: any = null;

    getEcho()
      .then((echo) => {
        if (!isMounted) {
          return;
        }

        channelRef = echo.private(channelName);
        channelRef.listen('.message.sent', (payload: { message: ChatMessage }) => {
          const message = payload?.message;
          if (!message) {
            return;
          }

          const known = useChatStore
            .getState()
            .conversations.some((c) => c.id === message.conversation_id);

          if (known) {
            useChatStore.getState().receiveMessage(message);
            return;
          }

          const now = Date.now();
          if (now - lastReloadRef.current < RELOAD_THROTTLE_MS) {
            return;
          }
          lastReloadRef.current = now;
          void loadConversations(role).catch(() => undefined);
        });
      })
      .catch((err: unknown) => {
        console.warn('Failed to subscribe to inbox channel:', err);
      });

    return () => {
      isMounted = false;
      if (channelRef) {
        getEcho()
          .then((echo) => {
            echo.leave(channelName);
          })
          .catch(() => undefined);
      }
    };
  }, [userId, role, loadConversations]);
}
