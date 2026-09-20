import { ChatHeader } from './chat-header';
import { ChatMessages } from './chat-messages';
import { ChatInput } from './chat-input';
import { ChatMessage, ChatParticipant } from '@/types/chat';

interface ChatRoomProps {
    conversationId: number;
    messages: ChatMessage[];
    currentUserId: number;
    otherUser: ChatParticipant | null;
    className?: string;
}

export function ChatRoom({
    conversationId,
    messages,
    currentUserId,
    otherUser,
    className = '',
}: ChatRoomProps) {
    return (
        <div
            className={`flex h-full flex-col bg-slate-50/50 dark:bg-slate-950/40 ${className}`}
        >
            <ChatHeader participant={otherUser} />
            <ChatMessages
                messages={messages}
                currentUserId={currentUserId}
                otherUser={otherUser}
            />
            <ChatInput conversationId={conversationId} />
        </div>
    );
}
