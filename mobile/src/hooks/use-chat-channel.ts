import { useEffect, useState } from 'react';
import { getEcho } from '@/utils/echo';
import { useChatStore } from '@/store/use-chat-store';
import { ChatMessage } from '@/types/chat';

export function useChatChannel(conversationId: number | null) {
  const [isConnected, setIsConnected] = useState(false);
  const receiveMessage = useChatStore((s) => s.receiveMessage);
  const markMessagesRead = useChatStore((s) => s.markMessagesRead);
  const removeDeletedMessage = useChatStore((s) => s.removeDeletedMessage);

  useEffect(() => {
    if (!conversationId) return;

    let isMounted = true;
    let channelRef: any = null;

    getEcho()
      .then((echo) => {
        if (!isMounted) return;

        const channel = echo.private(`chat.${conversationId}`);
        channelRef = channel;

        channel
          .subscribed(() => {
            if (isMounted) setIsConnected(true);
          })
          .error((err: unknown) => {
            console.warn('Channel subscription error:', err);
            if (isMounted) setIsConnected(false);
          })
          .listen('.message.sent', (payload: { message: ChatMessage }) => {
            if (payload?.message) {
              receiveMessage(payload.message);
            }
          })
          .listen('.messages.read', (payload: { reader_id: number; read_at: string }) => {
            if (payload?.read_at) {
              markMessagesRead(payload.reader_id, payload.read_at);
            }
          })
          .listen('.message.deleted', (payload: { message_id: number }) => {
            if (payload?.message_id) {
              removeDeletedMessage(payload.message_id);
            }
          });
      })
      .catch((err) => {
        console.warn('Failed to initialize Echo:', err);
        if (isMounted) setIsConnected(false);
      });

    return () => {
      isMounted = false;
      if (channelRef) {
        getEcho().then((echo) => {
          echo.leave(`chat.${conversationId}`);
        });
      }
    };
  }, [conversationId, receiveMessage, markMessagesRead, removeDeletedMessage]);

  return { isConnected };
}
