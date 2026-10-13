export interface ChatParticipant {
    id: number;
    name: string;
    email: string;
    role?: 'admin' | 'staff' | 'customer';
    role_label?: string;
    avatar_url?: string | null;
}

export interface ChatAttachment {
    url: string;
    name: string;
    type: 'image' | 'audio' | 'file';
    size: number;
}

export interface ChatMessage {
    id: number;
    conversation_id: number;
    sender: {
        id: number;
        name: string;
        role?: string;
    };
    body: string | null;
    attachment: ChatAttachment | null;
    is_read: boolean;
    read_at: string | null;
    created_at: string | null;
}

export interface Conversation {
    id: number;
    other_user: ChatParticipant | null;
    latest_message: ChatMessage | null;
    unread_count: number;
    last_message_at: string | null;
    created_at: string | null;
}

export interface PaginatedData<T> {
    data: T[];
    links?: unknown;
    meta?: {
        current_page: number;
        from: number | null;
        last_page: number;
        path: string;
        per_page: number;
        to: number | null;
        total: number;
    };
}
