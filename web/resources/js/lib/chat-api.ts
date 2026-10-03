import type { ChatMessage, Conversation } from '@/types/chat';
import { destroyMessage, sendMessage, store, read } from '@/routes/chat';

interface ChatApiEnvelope<T> {
    success: boolean;
    message: string;
    data: T;
}

/**
 * Read the XSRF token Laravel sets on web responses so fetch
 * requests pass CSRF verification without a meta tag.
 */
function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);

    return match ? decodeURIComponent(match[1]) : '';
}

async function request<T>(url: string, init: RequestInit): Promise<T> {
    const response = await fetch(url, {
        credentials: 'same-origin',
        ...init,
        headers: {
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-XSRF-TOKEN': xsrfToken(),
        },
    });

    if (response.status === 419) {
        throw new Error(
            'Session expired. Please refresh the page and try again.',
        );
    }

    const payload = (await response
        .json()
        .catch(() => null)) as ChatApiEnvelope<T> | null;

    if (!response.ok || !payload?.success) {
        throw new Error(
            payload?.message || 'Request failed. Please try again.',
        );
    }

    return payload.data;
}

/**
 * Start or retrieve a conversation without triggering an Inertia reload.
 */
export function startConversation(userId: number): Promise<Conversation> {
    const formData = new FormData();
    formData.append('user_id', String(userId));

    return request<Conversation>(store.url(), {
        method: 'POST',
        body: formData,
    });
}

/**
 * Send a chat message and return it for local appending.
 */
export function sendChatMessage(
    conversationId: number,
    body: string,
    attachment: File | null,
): Promise<ChatMessage> {
    const formData = new FormData();
    if (body.trim()) {
        formData.append('body', body.trim());
    }
    if (attachment) {
        formData.append('attachment', attachment);
    }

    return request<ChatMessage>(sendMessage.url(conversationId), {
        method: 'POST',
        body: formData,
    });
}

/**
 * Delete a chat message without triggering an Inertia reload.
 */
export function deleteChatMessage(messageId: number): Promise<null> {
    return request<null>(destroyMessage.url(messageId), { method: 'DELETE' });
}

export function markChatRead(
    conversationId: number,
    lastMessageId: number,
): Promise<{ read_at: string }> {
    const body = new FormData();
    body.append('last_message_id', String(lastMessageId));
    return request(read.url(conversationId), { method: 'POST', body });
}
