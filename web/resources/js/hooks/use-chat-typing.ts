import { useCallback, useEffect, useRef, useState } from 'react';
import { useEcho } from '@laravel/echo-react';

interface TypingEvent {
    user_id: number;
    typing: boolean;
}

export function useChatTyping(
    conversationId: number,
    currentUserId: number,
    peerId?: number,
) {
    const [isTyping, setIsTyping] = useState(false);
    const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const expiryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastSent = useRef(0);
    const sending = useRef(false);
    const { channel } = useEcho(
        `chat.${conversationId}`,
        '.message.sent',
        () => {
            setIsTyping(false);
        },
    );

    const whisperTyping = useCallback(
        (typing: boolean) => {
            try {
                channel()?.whisper('typing', {
                    user_id: currentUserId,
                    typing,
                });
            } catch {
                // The channel may already be gone during navigation or reconnecting.
            }
        },
        [channel, currentUserId],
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
            if (idleTimer.current) clearTimeout(idleTimer.current);
            if (Date.now() - lastSent.current >= 1500) {
                whisperTyping(true);
                lastSent.current = Date.now();
                sending.current = true;
            }
            idleTimer.current = setTimeout(stopTyping, 2500);
        },
        [whisperTyping, stopTyping],
    );

    useEffect(() => {
        const chatChannel = channel();
        const receiveTyping = (event: TypingEvent) => {
            if (
                Number(event.user_id) !== peerId ||
                Number(event.user_id) === currentUserId
            )
                return;
            if (expiryTimer.current) clearTimeout(expiryTimer.current);
            setIsTyping(event.typing === true);
            if (event.typing === true)
                expiryTimer.current = setTimeout(
                    () => setIsTyping(false),
                    5000,
                );
        };
        chatChannel?.listenForWhisper('typing', receiveTyping);
        const handleVisibility = () => {
            if (document.hidden) stopTyping();
        };
        document.addEventListener('visibilitychange', handleVisibility);
        return () => {
            stopTyping();
            if (expiryTimer.current) clearTimeout(expiryTimer.current);
            chatChannel?.stopListeningForWhisper('typing', receiveTyping);
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, [channel, currentUserId, peerId, stopTyping]);

    return { isTyping, updateTyping, stopTyping };
}
