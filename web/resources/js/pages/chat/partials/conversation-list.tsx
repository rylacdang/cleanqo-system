import { useState, useMemo } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { User } from '@/types/auth';
import { Search, Pin, Check, CheckCheck, MessageSquareOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Conversation, ChatParticipant } from '@/types/chat';
import { NewChatDialog } from './new-chat-dialog';

interface ConversationListProps {
    conversations: Conversation[];
    activeConversationId?: number;
    users?: ChatParticipant[];
    className?: string;
}

export function ConversationList({
    conversations,
    activeConversationId,
    users = [],
    className = '',
}: ConversationListProps) {
    const { auth } = usePage<{ auth: { user: User } }>().props;
    const [search, setSearch] = useState('');

    const formatTimestamp = (dateString?: string | null) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const now = new Date();

        const isToday =
            date.getDate() === now.getDate() &&
            date.getMonth() === now.getMonth() &&
            date.getFullYear() === now.getFullYear();

        if (isToday) {
            return date.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
            });
        }

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const isYesterday =
            date.getDate() === yesterday.getDate() &&
            date.getMonth() === yesterday.getMonth() &&
            date.getFullYear() === yesterday.getFullYear();

        if (isYesterday) {
            return 'Yesterday';
        }

        return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    };

    const totalUnreadCount = useMemo(() => {
        return conversations.reduce(
            (acc, conv) => acc + (conv.unread_count || 0),
            0,
        );
    }, [conversations]);

    const filteredConversations = useMemo(() => {
        if (!search.trim()) return conversations;
        const query = search.toLowerCase();
        return conversations.filter((conv) => {
            const nameMatch = conv.other_user?.name
                .toLowerCase()
                .includes(query);
            const msgMatch = conv.latest_message?.body
                ?.toLowerCase()
                .includes(query);
            return nameMatch || msgMatch;
        });
    }, [conversations, search]);

    // Group into unread/pinned and others
    const { pinned, other } = useMemo(() => {
        const pinnedList: Conversation[] = [];
        const otherList: Conversation[] = [];

        filteredConversations.forEach((conv) => {
            if (conv.unread_count > 0) {
                pinnedList.push(conv);
            } else {
                otherList.push(conv);
            }
        });

        return { pinned: pinnedList, other: otherList };
    }, [filteredConversations]);

    const renderConversationItem = (conv: Conversation) => {
        const isActive = conv.id === activeConversationId;
        const otherUser = conv.other_user;
        const initials = otherUser?.name
            ? otherUser.name
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()
            : 'U';

        const lastMsg = conv.latest_message;
        const snippet = lastMsg?.attachment
            ? lastMsg.attachment.type === 'image'
                ? '📷 Photo'
                : lastMsg.attachment.type === 'audio'
                  ? '🎤 Voice message'
                  : '📎 File: ' + lastMsg.attachment.name
            : lastMsg?.body || 'No messages yet';

        return (
            <Link
                key={conv.id}
                href={`/chat/${conv.id}`}
                preserveScroll
                preserveState
                className={`group flex items-start gap-2.5 rounded-xl p-2.5 outline-hidden transition-all sm:gap-3 sm:rounded-2xl sm:p-3.5 ${
                    isActive
                        ? 'bg-[#01B5E5]/10 text-slate-900 ring-1 ring-[#01B5E5]/30 dark:bg-[#01B5E5]/15 dark:text-white'
                        : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/60'
                }`}
            >
                {/* Avatar with Unread Dot */}
                <div className="relative shrink-0">
                    <div
                        className={`flex size-9.5 items-center justify-center rounded-full text-[11px] font-black shadow-2xs sm:size-11 sm:text-xs ${
                            isActive
                                ? 'bg-[#01B5E5] text-white'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                    >
                        {initials}
                    </div>
                    {conv.unread_count > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 flex size-2.5 sm:size-3">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                            <span className="relative inline-flex size-2.5 rounded-full bg-rose-500 sm:size-3" />
                        </span>
                    )}
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                        <span
                            className={`truncate text-xs font-bold ${
                                isActive
                                    ? 'text-slate-900 dark:text-white'
                                    : conv.unread_count > 0
                                      ? 'font-extrabold text-slate-900 dark:text-white'
                                      : 'text-slate-700 dark:text-slate-300'
                            }`}
                        >
                            {otherUser?.name || 'CleanQo User'}
                        </span>
                        <span className="shrink-0 text-[9.5px] font-medium text-slate-400 sm:text-[10px] dark:text-slate-500">
                            {formatTimestamp(
                                conv.last_message_at || conv.created_at,
                            )}
                        </span>
                    </div>

                    <div className="mt-0.5 flex items-center justify-between gap-1 sm:mt-1 sm:gap-1.5">
                        <p
                            className={`flex items-center gap-1 truncate text-[11px] sm:text-xs ${
                                conv.unread_count > 0
                                    ? 'font-bold text-slate-900 dark:text-white'
                                    : 'text-slate-400 dark:text-slate-400'
                            }`}
                        >
                            {lastMsg?.sender.id === auth.user.id && (
                                <span className="inline-flex shrink-0">
                                    {lastMsg.is_read ? (
                                        <CheckCheck className="size-3 text-[#01B5E5] sm:size-3.5" />
                                    ) : (
                                        <Check className="size-3 text-slate-400 sm:size-3.5" />
                                    )}
                                </span>
                            )}
                            <span className="truncate">
                                {lastMsg?.sender.id === auth.user.id
                                    ? 'You: '
                                    : ''}
                                {snippet}
                            </span>
                        </p>

                        {conv.unread_count > 0 && (
                            <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] font-black text-white shadow-2xs sm:text-[10px]">
                                {conv.unread_count}
                            </span>
                        )}
                    </div>
                </div>
            </Link>
        );
    };

    return (
        <div
            className={`flex h-full min-h-0 flex-col overflow-hidden border-r border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900/60 ${className}`}
        >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between p-3.5 pb-2.5 sm:p-4.5 sm:pb-3">
                <div className="flex items-center gap-2">
                    <h2 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl dark:text-white">
                        Messages
                    </h2>
                    {totalUnreadCount > 0 && (
                        <span className="flex size-5 items-center justify-center rounded-full bg-[#01B5E5] text-[9px] font-black text-white sm:size-5.5 sm:text-[10px]">
                            {totalUnreadCount}
                        </span>
                    )}
                </div>

                <NewChatDialog users={users} />
            </div>

            {/* Search Box */}
            <div className="shrink-0 px-3 pb-2.5 sm:px-4 sm:pb-3">
                <div className="relative">
                    <Search className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400 sm:left-3" />
                    <Input
                        type="text"
                        placeholder="Search Messages"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="h-8.5 rounded-xl border-slate-200/70 bg-slate-50 pl-8.5 text-xs focus-visible:ring-[#01B5E5]/30 sm:h-9.5 sm:pl-9 dark:border-slate-700/60 dark:bg-slate-800/60"
                    />
                </div>
            </div>

            {/* Conversation List */}
            <div className="min-h-0 flex-1 scrollbar-none space-y-3 overflow-y-auto px-2.5 py-1 sm:space-y-4 sm:px-3">
                {filteredConversations.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
                        <div className="flex size-11 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 sm:size-12 dark:bg-slate-800">
                            <MessageSquareOff className="size-4.5 sm:size-5" />
                        </div>
                        <p className="mt-3 text-xs font-semibold text-slate-600 dark:text-slate-400">
                            {search
                                ? 'No conversations matching your search'
                                : 'No messages yet'}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                            Click the + icon above to start chatting.
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Pinned / Unread section */}
                        {pinned.length > 0 && (
                            <div className="space-y-1">
                                <div className="flex items-center gap-1 px-2.5 py-1 text-[9px] font-extrabold tracking-wider text-slate-400 uppercase sm:gap-1.5 sm:px-3 sm:text-[10px] dark:text-slate-500">
                                    <Pin className="size-2.5 sm:size-3" />
                                    <span>Unread Messages</span>
                                </div>
                                {pinned.map(renderConversationItem)}
                            </div>
                        )}

                        {/* All Messages section */}
                        <div className="space-y-1">
                            <div className="px-2.5 py-1 text-[9px] font-extrabold tracking-wider text-slate-400 uppercase sm:px-3 sm:text-[10px] dark:text-slate-500">
                                {pinned.length > 0
                                    ? 'All Messages'
                                    : 'Recent Conversations'}
                            </div>
                            {(pinned.length > 0
                                ? other
                                : filteredConversations
                            ).map(renderConversationItem)}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
