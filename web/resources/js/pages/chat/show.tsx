import { useState, useEffect } from 'react';
import { Head, usePage } from '@inertiajs/react';
import { useEcho } from '@laravel/echo-react';
import { ConversationList } from './partials/conversation-list';
import { ChatRoom } from './partials/chat-room';
import {
    Conversation,
    ChatMessage,
    ChatParticipant,
    PaginatedData,
} from '@/types/chat';
import { User } from '@/types/auth';
import { useChatInbox } from '@/hooks/use-chat-inbox';
import { markChatRead } from '@/lib/chat-api';
import {
    applyInboxReceipt,
    receiptIncludes,
    ReadReceipt,
    receiveInboxMessage,
} from '@/lib/chat-inbox';

interface ChatShowProps {
    conversations: PaginatedData<Conversation>;
    conversation: { data: Conversation } | Conversation;
    messages: PaginatedData<ChatMessage> | { data: ChatMessage[] };
    users: ChatParticipant[];
}

export default function ChatShow({
    conversations,
    conversation: rawConversation,
    messages: rawMessages,
    users,
}: ChatShowProps) {
    const { auth } = usePage<{ auth: { user: User } }>().props;
    const currentUserId = auth.user.id;

    const activeConversation: Conversation =
        'data' in rawConversation ? rawConversation.data : rawConversation;

    // API returns newest-first; render oldest at top like mobile.
    const sortOldestFirst = (items: ChatMessage[]) =>
        [...items].sort((a, b) => a.id - b.id);

    const initialMessages: ChatMessage[] = sortOldestFirst(
        'data' in rawMessages
            ? rawMessages.data
            : (rawMessages as ChatMessage[]),
    );

    const [messagesList, setMessagesList] =
        useState<ChatMessage[]>(initialMessages);
    const {
        conversations: conversationList,
        setConversations: setConversationList,
    } = useChatInbox(conversations.data, currentUserId);

    // Sync when props change on navigation
    useEffect(() => {
        setMessagesList(
            sortOldestFirst(
                'data' in rawMessages
                    ? rawMessages.data
                    : (rawMessages as ChatMessage[]),
            ),
        );
    }, [rawMessages]);

    useEffect(() => {
        let cancelled = false;
        let pending = false;
        const acknowledge = async () => {
            if (document.hidden || pending) return;
            const unread = messagesList.filter(
                (message) =>
                    message.sender.id !== currentUserId && !message.is_read,
            );
            if (!unread.length) return;
            pending = true;
            const lastMessageId = Math.max(
                ...unread.map((message) => message.id),
            );
            try {
                const result = await markChatRead(
                    activeConversation.id,
                    lastMessageId,
                );
                if (cancelled) return;
                const receipt: ReadReceipt = {
                    conversation_id: activeConversation.id,
                    reader_id: currentUserId,
                    read_at: result.read_at,
                    last_message_id: lastMessageId,
                };
                setMessagesList((previous) =>
                    previous.map((message) =>
                        receiptIncludes(message, receipt)
                            ? {
                                  ...message,
                                  is_read: true,
                                  read_at: result.read_at,
                              }
                            : message,
                    ),
                );
                setConversationList((previous) =>
                    applyInboxReceipt(previous, receipt, currentUserId),
                );
            } catch {
                // Keep unread state intact; retry when the chat regains focus.
            } finally {
                pending = false;
            }
        };
        const timer = window.setTimeout(() => void acknowledge(), 150);
        const onFocus = () => void acknowledge();
        document.addEventListener('visibilitychange', onFocus);
        window.addEventListener('focus', onFocus);
        return () => {
            cancelled = true;
            window.clearTimeout(timer);
            document.removeEventListener('visibilitychange', onFocus);
            window.removeEventListener('focus', onFocus);
        };
    }, [
        activeConversation.id,
        currentUserId,
        messagesList,
        setConversationList,
    ]);

    // WebSocket: Real-time message events via @laravel/echo-react
    useEcho(
        `chat.${activeConversation.id}`,
        '.message.sent',
        (payload: { message: ChatMessage }) => {
            if (!payload?.message) return;

            setMessagesList((prev) => {
                if (prev.some((m) => m.id === payload.message.id)) {
                    return prev;
                }
                return [...prev, payload.message];
            });

            // Update latest message in the conversations list
            setConversationList((prev) =>
                receiveInboxMessage(prev, payload.message, currentUserId),
            );
        },
        [activeConversation.id, currentUserId],
    );

    // WebSocket: Read receipts
    useEcho(
        `chat.${activeConversation.id}`,
        '.messages.read',
        (payload: ReadReceipt) => {
            if (!payload?.read_at) return;

            setMessagesList((prev) =>
                prev.map((msg) => {
                    if (receiptIncludes(msg, payload)) {
                        return {
                            ...msg,
                            is_read: true,
                            read_at: payload.read_at,
                        };
                    }
                    return msg;
                }),
            );
        },
        [activeConversation.id, currentUserId],
    );

    // WebSocket: Message deletion
    useEcho(
        `chat.${activeConversation.id}`,
        '.message.deleted',
        (payload: { message_id: number }) => {
            if (!payload?.message_id) return;

            setMessagesList((prev) =>
                prev.filter((m) => m.id !== payload.message_id),
            );
        },
    );

    // Optimistic update for messages sent from this client.
    const appendMessage = (message: ChatMessage) => {
        setMessagesList((prev) => {
            if (prev.some((m) => m.id === message.id)) {
                return prev;
            }
            return [...prev, message];
        });

        setConversationList((prev) =>
            prev.map((c) => {
                if (c.id === activeConversation.id) {
                    return {
                        ...c,
                        latest_message: message,
                        last_message_at: message.created_at,
                    };
                }
                return c;
            }),
        );
    };

    const removeMessage = (messageId: number) => {
        setMessagesList((prev) => prev.filter((m) => m.id !== messageId));
    };

    return (
        <>
            <Head
                title={`Chat with ${activeConversation.other_user?.name || 'User'}`}
            />

            <div className="flex h-[calc(100dvh-3.5rem)] max-h-[calc(100dvh-3.5rem)] min-h-0 flex-1 overflow-hidden border-slate-100 bg-white shadow-xs md:h-screen md:max-h-screen md:border dark:border-slate-800 dark:bg-slate-900">
                {/* Left: Conversation List */}
                <div className="hidden h-full min-h-0 w-80 shrink-0 overflow-hidden md:block lg:w-96">
                    <ConversationList
                        conversations={conversationList}
                        activeConversationId={activeConversation.id}
                        users={users}
                    />
                </div>

                {/* Right: Active Chat Room */}
                <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                    <ChatRoom
                        key={activeConversation.id}
                        conversationId={activeConversation.id}
                        messages={messagesList}
                        currentUserId={currentUserId}
                        otherUser={activeConversation.other_user}
                        onMessageSent={appendMessage}
                        onMessageDeleted={removeMessage}
                    />
                </div>
            </div>
        </>
    );
}
