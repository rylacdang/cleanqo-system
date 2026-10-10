import { getEcho } from '@/utils/echo';
import { useChatStore } from '@/store/use-chat-store';
import { ChatMessage } from '@/types/chat';

/**
 * Shared subscription registry for conversation channels.
 * Multiple screens (inbox list, open chat room) can retain the same
 * conversation without duplicate bindings or premature disconnects.
 */

const retainCounts = new Map<number, number>();
const activeChannels = new Map<number, any>();

function bindConversationChannel(channel: any) {
  const store = () => useChatStore.getState();

  channel
    .listen('.message.sent', (payload: { message: ChatMessage }) => {
      if (payload?.message) {
        store().receiveMessage(payload.message);
      }
    })
    .listen(
      '.messages.read',
      (payload: {
        conversation_id: number;
        reader_id: number;
        read_at: string;
        last_message_id: number | null;
      }) => {
        if (payload?.read_at) {
          store().markMessagesRead(
            payload.conversation_id,
            payload.reader_id,
            payload.read_at,
            payload.last_message_id,
          );
        }
      },
    )
    .listen('.message.deleted', (payload: { message_id: number }) => {
      if (payload?.message_id) {
        store().removeDeletedMessage(payload.message_id);
      }
    });
}

export async function retainConversation(conversationId: number): Promise<void> {
  retainCounts.set(conversationId, (retainCounts.get(conversationId) ?? 0) + 1);

  if (activeChannels.has(conversationId)) {
    return;
  }

  const echo = await getEcho();

  if (!retainCounts.has(conversationId) || activeChannels.has(conversationId)) return;

  const channel = echo.private(`chat.${conversationId}`);

  activeChannels.set(conversationId, channel);
  bindConversationChannel(channel);
}

export async function releaseConversation(conversationId: number): Promise<void> {
  const remaining = (retainCounts.get(conversationId) ?? 1) - 1;

  if (remaining > 0) {
    retainCounts.set(conversationId, remaining);

    return;
  }

  retainCounts.delete(conversationId);
  activeChannels.delete(conversationId);

  try {
    const echo = await getEcho();

    if (retainCounts.has(conversationId)) return;

    echo.leave(`chat.${conversationId}`);
  } catch {
    // Connection may already be torn down; nothing to clean up.
  }
}
