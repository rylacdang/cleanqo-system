import { useEffect, useState } from 'react';
import { useEcho } from '@laravel/echo-react';
import { ChatMessage, Conversation } from '@/types/chat';
import {
    applyInboxReceipt,
    receiveInboxMessage,
    ReadReceipt,
} from '@/lib/chat-inbox';

export function useChatInbox(initial: Conversation[], userId: number) {
    const [conversations, setConversations] = useState(initial);
    useEffect(() => setConversations(initial), [initial]);

    useEcho(
        `App.Models.User.${userId}`,
        '.message.sent',
        (payload: { message: ChatMessage }) => {
            if (payload?.message)
                setConversations((previous) =>
                    receiveInboxMessage(previous, payload.message, userId),
                );
        },
        [userId],
    );
    useEcho(
        `App.Models.User.${userId}`,
        '.messages.read',
        (receipt: ReadReceipt) => {
            if (receipt?.read_at)
                setConversations((previous) =>
                    applyInboxReceipt(previous, receipt, userId),
                );
        },
        [userId],
    );

    return { conversations, setConversations };
}
