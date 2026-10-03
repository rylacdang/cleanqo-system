import { ChatHeader } from './chat-header';
import { ChatMessages } from './chat-messages';
import { ChatInput } from './chat-input';
import { ChatMessage, ChatParticipant } from '@/types/chat';
import { useChatTyping } from '@/hooks/use-chat-typing';

interface ChatRoomProps {
    conversationId: number;
    messages: ChatMessage[];
    currentUserId: number;
    otherUser: ChatParticipant | null;
    onMessageSent?: (message: ChatMessage) => void;
    onMessageDeleted?: (messageId: number) => void;
    className?: string;
}

export function ChatRoom({
    conversationId,
    messages,
    currentUserId,
    otherUser,
    onMessageSent,
    onMessageDeleted,
    className = '',
}: ChatRoomProps) {
    const { isTyping, updateTyping, stopTyping } = useChatTyping(
        conversationId,
        currentUserId,
        otherUser?.id,
    );
    return (
        <div
            className={`flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-slate-50/50 dark:bg-slate-950/40 ${className}`}
        >
            <ChatHeader participant={otherUser} className="shrink-0" />
            <ChatMessages
                messages={messages}
                currentUserId={currentUserId}
                otherUser={otherUser}
                isTyping={isTyping}
                onMessageDeleted={onMessageDeleted}
            />
            <ChatInput
                conversationId={conversationId}
                onTypingChange={updateTyping}
                onStopTyping={stopTyping}
                onMessageSent={onMessageSent}
                className="shrink-0"
            />
        </div>
    );
}
