import { Head, usePage } from '@inertiajs/react';
import { User } from '@/types/auth';
import { useChatInbox } from '@/hooks/use-chat-inbox';
import { MessageSquareDashed } from 'lucide-react';
import { ConversationList } from './partials/conversation-list';
import { NewChatDialog } from './partials/new-chat-dialog';
import { Conversation, ChatParticipant, PaginatedData } from '@/types/chat';

interface ChatIndexProps {
    conversations: PaginatedData<Conversation>;
    users: ChatParticipant[];
}

export default function ChatIndex({ conversations, users }: ChatIndexProps) {
    const { auth } = usePage<{ auth: { user: User } }>().props;
    const { conversations: conversationList } = useChatInbox(
        conversations.data,
        auth.user.id,
    );

    return (
        <>
            <Head title="Messages" />

            <div className="flex h-[calc(100dvh-3.5rem)] max-h-[calc(100dvh-3.5rem)] min-h-0 flex-1 overflow-hidden border-slate-100 bg-white shadow-xs md:h-screen md:max-h-screen md:border dark:border-slate-800 dark:bg-slate-900">
                {/* Left: Conversation List */}
                <div className="h-full min-h-0 w-full shrink-0 overflow-hidden md:w-80 lg:w-96">
                    <ConversationList
                        conversations={conversationList}
                        users={users}
                    />
                </div>

                {/* Right: Empty Chat State */}
                <div className="hidden flex-1 flex-col items-center justify-center bg-slate-50/50 p-8 text-center md:flex dark:bg-slate-950/40">
                    <div className="flex size-18 items-center justify-center rounded-3xl bg-[#01B5E5]/10 text-[#01B5E5] shadow-xs">
                        <MessageSquareDashed className="size-8" />
                    </div>

                    <h3 className="mt-5 text-base font-bold text-slate-900 dark:text-white">
                        Your Messages
                    </h3>
                    <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        Select a conversation from the left to start chatting,
                        or send a new direct message to a customer or staff
                        member.
                    </p>

                    <div className="mt-5">
                        <NewChatDialog
                            users={users}
                            className="w-auto gap-2 bg-[#01B5E5] px-4 text-xs font-bold text-white hover:bg-[#01B5E5]/90"
                        />
                    </div>
                </div>
            </div>
        </>
    );
}
