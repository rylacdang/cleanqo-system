import { useEffect, useState } from 'react';
import {
  releaseConversation,
  retainConversation,
} from '@/utils/chat-subscriptions';

export function useChatChannel(conversationId: number | null) {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!conversationId) {
      return;
    }

    let isMounted = true;

    retainConversation(conversationId)
      .then(() => {
        if (isMounted) {
          setIsConnected(true);
        }
      })
      .catch((err: unknown) => {
        console.warn('Failed to subscribe to conversation:', err);
        if (isMounted) {
          setIsConnected(false);
        }
      });

    return () => {
      isMounted = false;
      setIsConnected(false);
      void releaseConversation(conversationId);
    };
  }, [conversationId]);

  return { isConnected };
}
