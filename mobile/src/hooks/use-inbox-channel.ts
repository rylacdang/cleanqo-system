import { useEffect } from 'react';
import { getEcho } from '@/utils/echo';
import { useAuthStore } from '@/store/use-auth-store';
import { useChatStore } from '@/store/use-chat-store';
import { ChatMessage } from '@/types/chat';
import { releaseConversation, retainConversation } from '@/utils/chat-subscriptions';

/**
 * Keep the conversation list inbox live. Retains every known
 * conversation channel for preview updates and listens on the
 * recipient user channel for brand-new conversations.
 */
export function useInboxChannel(role: 'staff' | 'customer') {
  const userId = useAuthStore((s) => s.user?.id);

  const idsKey = useChatStore((s) =>
    s.conversations
      .map((c) => c.id)
      .sort((a, b) => a - b)
      .join(','),
  );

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

          useChatStore.getState().receiveMessage(message);
        });
        channelRef.listen(
          '.messages.read',
          (payload: {
            conversation_id: number;
            reader_id: number;
            read_at: string;
            last_message_id: number | null;
          }) => {
            if (payload?.read_at)
              useChatStore
                .getState()
                .markMessagesRead(
                  payload.conversation_id,
                  payload.reader_id,
                  payload.read_at,
                  payload.last_message_id,
                );
          },
        );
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
  }, [userId, role]);
}
