import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { getEcho } from '@/utils/echo';

type ChatChannel = ReturnType<Awaited<ReturnType<typeof getEcho>>['private']>;
interface TypingEvent {
  user_id: number;
  typing: boolean;
}

export function useChatTyping(
  conversationId: number | null,
  currentUserId?: number,
  peerId?: number,
) {
  const [typingState, setTypingState] = useState<{
    conversationId: number | null;
    typing: boolean;
  } | null>(null);
  const isTyping = typingState?.conversationId === conversationId && typingState.typing;

  const setIsTyping = useCallback(
    (typing: boolean) => {
      setTypingState({ conversationId, typing });
    },
    [conversationId],
  );

  const channel = useRef<ChatChannel | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expiryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSent = useRef(0);
  const sending = useRef(false);

  const whisperTyping = useCallback(
    (typing: boolean) => {
      try {
        channel.current?.whisper('typing', { user_id: currentUserId, typing });
      } catch {
        // Typing signals must not interrupt composing during a reconnect.
      }
    },
    [currentUserId],
  );

  const stopTyping = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);

    if (sending.current) whisperTyping(false);

    sending.current = false;
    lastSent.current = 0;
  }, [whisperTyping]);

  const updateTyping = useCallback(
    (text: string) => {
      if (!text.trim()) return stopTyping();

      if (!channel.current || !currentUserId) return;

      if (idleTimer.current) clearTimeout(idleTimer.current);

      if (Date.now() - lastSent.current >= 1500) {
        whisperTyping(true);
        lastSent.current = Date.now();
        sending.current = true;
      }

      idleTimer.current = setTimeout(stopTyping, 2500);
    },
    [currentUserId, stopTyping, whisperTyping],
  );

  useEffect(() => {
    let mounted = true;
    let chatChannel: ChatChannel | null = null;

    const receiveTyping = (event: TypingEvent) => {
      if (Number(event.user_id) !== peerId || Number(event.user_id) === currentUserId) return;

      if (expiryTimer.current) clearTimeout(expiryTimer.current);

      setIsTyping(event.typing === true);

      if (event.typing === true) expiryTimer.current = setTimeout(() => setIsTyping(false), 5000);
    };

    const receiveMessage = () => setIsTyping(false);

    if (conversationId && currentUserId) {
      void getEcho()
        .then((echo) => {
          if (!mounted) return;

          chatChannel = echo.private(`chat.${conversationId}`);
          channel.current = chatChannel;
          chatChannel
            .listenForWhisper('typing', receiveTyping)
            .listen('.message.sent', receiveMessage);
        })
        .catch(() => undefined);
    }

    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        stopTyping();
        setIsTyping(false);
      }
    });

    return () => {
      mounted = false;
      stopTyping();

      if (expiryTimer.current) clearTimeout(expiryTimer.current);

      chatChannel?.stopListeningForWhisper('typing', receiveTyping);
      chatChannel?.stopListening('.message.sent', receiveMessage);
      channel.current = null;
      subscription.remove();
    };
  }, [conversationId, currentUserId, peerId, stopTyping, setIsTyping]);

  return { isTyping, updateTyping, stopTyping };
}
