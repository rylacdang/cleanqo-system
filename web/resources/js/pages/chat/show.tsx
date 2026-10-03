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
    const [conversationList, setConversationList] = useState<Conversation[]>(
        conversations?.data || [],
    );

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
        setConversationList(conversations?.data || []);
    }, [conversations]);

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
                prev.map((c) => {
                    if (c.id === activeConversation.id) {
                        return {
                            ...c,
                            latest_message: payload.message,
                            last_message_at: payload.message.created_at,
                        };
                    }
                    return c;
                }),
            );
        },
    );

    // WebSocket: Read receipts
    useEcho(
        `chat.${activeConversation.id}`,
        '.messages.read',
        (payload: { reader_id: number; read_at: string }) => {
            if (!payload?.read_at) return;

            setMessagesList((prev) =>
                prev.map((msg) => {
                    if (msg.sender.id === currentUserId) {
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
