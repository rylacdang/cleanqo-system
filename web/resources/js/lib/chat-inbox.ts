import { ChatMessage, Conversation } from '@/types/chat';

export interface ReadReceipt {
    conversation_id: number;
    reader_id: number;
    read_at: string;
    last_message_id: number | null;
}

export function receiptIncludes(
    message: ChatMessage,
    receipt: ReadReceipt,
): boolean {
    return (
        message.conversation_id === receipt.conversation_id &&
        message.sender.id !== receipt.reader_id &&
        (receipt.last_message_id !== null
            ? message.id <= receipt.last_message_id
            : Boolean(
                  message.created_at && message.created_at <= receipt.read_at,
              ))
    );
}

export function receiveInboxMessage(
    conversations: Conversation[],
    message: ChatMessage,
    currentUserId: number,
): Conversation[] {
    const existing = conversations.find(
        (conversation) => conversation.id === message.conversation_id,
    );
    if (existing?.latest_message && existing.latest_message.id >= message.id)
        return conversations;
    const conversation: Conversation = {
        ...(existing ?? {
            id: message.conversation_id,
            other_user: {
                id: message.sender.id,
                name: message.sender.name,
                email: '',
            },
            created_at: message.created_at,
        }),
        latest_message: message,
        last_message_at: message.created_at,
        unread_count:
            (existing?.unread_count ?? 0) +
            (message.sender.id !== currentUserId && !message.is_read ? 1 : 0),
    };
    return [
        conversation,
        ...conversations.filter((item) => item.id !== conversation.id),
    ];
}

export function applyInboxReceipt(
    conversations: Conversation[],
    receipt: ReadReceipt,
    currentUserId: number,
): Conversation[] {
    return conversations.map((conversation) => {
        if (conversation.id !== receipt.conversation_id) return conversation;
        const latest = conversation.latest_message;
        const includesLatest = latest && receiptIncludes(latest, receipt);
        return {
            ...conversation,
            latest_message: includesLatest
                ? {
                      ...latest,
                      is_read: true,
                      read_at: latest.read_at || receipt.read_at,
                  }
                : latest,
            unread_count:
                receipt.reader_id === currentUserId &&
                (!latest ||
                    includesLatest ||
                    latest.sender.id === currentUserId)
                    ? 0
                    : conversation.unread_count,
        };
    });
}
