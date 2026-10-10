import { t } from '@/localization';
import { create } from 'zustand';
import { isFresh, RefreshOptions } from '@/constants/cache';
import { chatService, SendMessagePayload } from '@/services/chat';
import { ChatMessage, Conversation } from '@/types/chat';
import { useAuthStore } from '@/store/use-auth-store';

export type ChatRole = 'staff' | 'customer';

interface ChatState {
  conversations: Conversation[];
  activeConversation: Conversation | null;
  messages: ChatMessage[];
  bookingReferenceBody: string | null;
  unreadCount: number;
  isLoading: boolean;
  isRefreshing: boolean;
  isSending: boolean;
  error: string | null;
  loadedRole: ChatRole | null;
  lastFetchedAt: Partial<Record<ChatRole, number>>;
  conversationFetchedAt: Record<number, number>;

  loadConversations: (role: ChatRole, opts?: RefreshOptions) => Promise<void>;
  loadConversation: (
    role: ChatRole,
    conversationId: number,
    opts?: RefreshOptions,
  ) => Promise<void>;
  /**
   * Resolve (reuse cached or create) a 1:1 conversation with a peer and warm
   * it as the active conversation. Used by instant chat entry: screens
   * navigate immediately and resolve inside the destination.
   */
  ensureConversation: (role: ChatRole, peerId: number) => Promise<Conversation>;
  sendMessage: (
    role: 'staff' | 'customer',
    conversationId: number,
    payload: SendMessagePayload,
  ) => Promise<ChatMessage>;
  deleteMessage: (role: 'staff' | 'customer', messageId: number) => Promise<void>;
  receiveMessage: (message: ChatMessage) => void;
  markMessagesRead: (
    conversationId: number,
    readerId: number,
    readAt: string,
    lastMessageId?: number | null,
  ) => void;
  markConversationRead: (
    role: ChatRole,
    conversationId: number,
    lastMessageId: number,
  ) => Promise<void>;
  removeDeletedMessage: (messageId: number) => void;
  clearActiveConversation: () => void;
  clearError: () => void;
}

export function selectLatestBookingReference(state: ChatState): string | null {
  let latestId = -1;
  let reference: string | null = null;

  for (const message of state.messages) {
    const match = message.body?.match(/^Booking: (BKG-[A-Z0-9-]+)(?:\r?\n\r?\n|$)/);

    if (match && message.id > latestId) {
      latestId = message.id;
      reference = match[1];
    }
  }

  return (
    reference ??
    state.bookingReferenceBody?.match(/^Booking: (BKG-[A-Z0-9-]+)(?:\r?\n\r?\n|$)/)?.[1] ??
    null
  );
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  activeConversation: null,
  messages: [],
  bookingReferenceBody: null,
  unreadCount: 0,
  isLoading: false,
  isRefreshing: false,
  isSending: false,
  error: null,
  loadedRole: null,
  lastFetchedAt: {},
  conversationFetchedAt: {},

  loadConversations: async (role: ChatRole, opts) => {
    const state = get();

    if (state.isLoading || state.isRefreshing) return;

    if (!opts?.force && state.loadedRole === role && isFresh(state.lastFetchedAt[role])) return;

    const silent = state.loadedRole === role && state.conversations.length > 0;

    set(silent ? { isRefreshing: true, error: null } : { isLoading: true, error: null });

    try {
      const data =
        role === 'staff'
          ? await chatService.getStaffConversations()
          : await chatService.getCustomerConversations();
      const unread =
        role === 'staff'
          ? await chatService.getStaffUnreadCount()
          : await chatService.getCustomerUnreadCount();

      set({
        conversations: data.data,
        unreadCount: unread,
        isLoading: false,
        isRefreshing: false,
        loadedRole: role,
        lastFetchedAt: { ...get().lastFetchedAt, [role]: Date.now() },
      });
    } catch (err) {
      set({
        isLoading: false,
        isRefreshing: false,
        error: err instanceof Error ? err.message : t('Failed to load conversations.'),
      });
    }
  },

  loadConversation: async (role: ChatRole, conversationId: number, opts) => {
    const state = get();
    const isSameConversation = state.activeConversation?.id === conversationId;

    if (
      !opts?.force &&
      isSameConversation &&
      isFresh(state.conversationFetchedAt[conversationId])
    ) {
      return;
    }

    if ((state.isLoading || state.isRefreshing) && isSameConversation) return;

    const silent = isSameConversation && state.messages.length > 0;

    set(silent ? { isRefreshing: true, error: null } : { isLoading: true, error: null });

    try {
      const data =
        role === 'staff'
          ? await chatService.getStaffConversation(conversationId)
          : await chatService.getCustomerConversation(conversationId);

      set((prev) => ({
        activeConversation: data.conversation,
        bookingReferenceBody: data.booking_reference_body ?? null,
        messages: data.messages,
        isLoading: false,
        isRefreshing: false,
        conversationFetchedAt: { ...prev.conversationFetchedAt, [conversationId]: Date.now() },
        conversations: prev.conversations.map((conversation) =>
          conversation.id === conversationId ? { ...conversation, unread_count: 0 } : conversation,
        ),
        unreadCount: Math.max(
          0,
          prev.unreadCount -
            (prev.conversations.find((conversation) => conversation.id === conversationId)
              ?.unread_count ?? 0),
        ),
      }));
    } catch (err) {
      set({
        isLoading: false,
        isRefreshing: false,
        error: err instanceof Error ? err.message : t('Failed to load messages.'),
      });
    }
  },

  ensureConversation: async (role: ChatRole, peerId: number) => {
    const state = get();
    const existing = state.conversations.find(
      (conversation) => conversation.other_user?.id === peerId,
    );

    if (existing) {
      await get().loadConversation(role, existing.id);

      return (
        get().conversations.find((conversation) => conversation.id === existing.id) ?? existing
      );
    }

    set({ isLoading: true, error: null });

    try {
      const conversation =
        role === 'staff'
          ? await chatService.startStaffConversation(peerId)
          : await chatService.startCustomerConversation(peerId);

      set((prev) => ({
        conversations: [
          conversation,
          ...prev.conversations.filter((item) => item.id !== conversation.id),
        ],
        isLoading: false,
      }));

      await get().loadConversation(role, conversation.id, { force: true });

      return conversation;
    } catch (err) {
      set({
        isLoading: false,
        error: err instanceof Error ? err.message : t('Could not open chat.'),
      });

      throw err;
    }
  },

  sendMessage: async (
    role: 'staff' | 'customer',
    conversationId: number,
    payload: SendMessagePayload,
  ) => {
    set({ isSending: true, error: null });

    try {
      const newMsg =
        role === 'staff'
          ? await chatService.sendStaffMessage(conversationId, payload)
          : await chatService.sendCustomerMessage(conversationId, payload);

      set((state) => {
        const messages = state.messages.some((m) => m.id === newMsg.id)
          ? state.messages
          : [...state.messages, newMsg];

        // Keep the inbox preview in sync. Broadcasts use toOthers(),
        // so the sender never receives their own message event.
        const existing = state.conversations.find((c) => c.id === conversationId);
        let conversations = state.conversations;

        if (existing) {
          conversations = [
            {
              ...existing,
              latest_message: newMsg,
              last_message_at: newMsg.created_at,
            },
            ...state.conversations.filter((c) => c.id !== conversationId),
          ];
        } else if (state.activeConversation?.id === conversationId) {
          conversations = [
            {
              ...state.activeConversation,
              latest_message: newMsg,
              last_message_at: newMsg.created_at,
              unread_count: 0,
            },
            ...state.conversations,
          ];
        }

        return { messages, conversations, isSending: false };
      });

      return newMsg;
    } catch (err) {
      set({
        isSending: false,
        error: err instanceof Error ? err.message : t('Failed to send message.'),
      });

      throw err;
    }
  },

  deleteMessage: async (role: 'staff' | 'customer', messageId: number) => {
    try {
      if (role === 'staff') {
        await chatService.deleteStaffMessage(messageId);
      } else {
        await chatService.deleteCustomerMessage(messageId);
      }

      set((state) => ({
        messages: state.messages.filter((m) => m.id !== messageId),
      }));
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : t('Failed to delete message.'),
      });

      throw err;
    }
  },

  receiveMessage: (message: ChatMessage) => {
    set((state) => {
      const userId = useAuthStore.getState().user?.id;
      const existing = state.conversations.find(
        (conversation) => conversation.id === message.conversation_id,
      );
      const duplicate =
        (existing?.latest_message?.id ?? 0) >= message.id ||
        state.messages.some((item) => item.id === message.id);
      const incoming = message.sender.id !== userId && !message.is_read;
      // Append if in active conversation
      const isActive = state.activeConversation?.id === message.conversation_id;
      let newMessages = state.messages;

      if (isActive) {
        const exists = state.messages.some((m) => m.id === message.id);

        newMessages = exists ? state.messages : [...state.messages, message];
      }

      // Update conversations list latest_message
      const updatedConversations = duplicate
        ? state.conversations
        : [
            {
              ...(existing ?? {
                id: message.conversation_id,
                other_user: message.sender,
                created_at: message.created_at,
              }),
              latest_message: message,
              last_message_at: message.created_at,
              unread_count: (existing?.unread_count ?? 0) + (incoming ? 1 : 0),
            },
            ...state.conversations.filter(
              (conversation) => conversation.id !== message.conversation_id,
            ),
          ];

      return {
        messages: newMessages,
        conversations: updatedConversations,
        unreadCount: state.unreadCount + (!duplicate && incoming ? 1 : 0),
      };
    });
  },

  markMessagesRead: (conversationId, readerId, readAt, lastMessageId = null) => {
    const isIncluded = (message: ChatMessage) =>
      message.conversation_id === conversationId &&
      message.sender.id !== readerId &&
      (lastMessageId !== null
        ? message.id <= lastMessageId
        : Boolean(message.created_at && message.created_at <= readAt));

    set((state) => {
      let cleared = 0;
      const conversations = state.conversations.map((conversation) => {
        if (conversation.id !== conversationId) return conversation;

        const latest = conversation.latest_message;
        const clearUnread =
          readerId === useAuthStore.getState().user?.id &&
          (!latest || isIncluded(latest) || latest.sender.id === readerId);

        if (clearUnread) cleared = conversation.unread_count;

        return {
          ...conversation,
          unread_count: clearUnread ? 0 : conversation.unread_count,
          latest_message:
            latest && isIncluded(latest)
              ? { ...latest, is_read: true, read_at: latest.read_at || readAt }
              : latest,
        };
      });

      return {
        messages: state.messages.map((message) =>
          isIncluded(message)
            ? { ...message, is_read: true, read_at: message.read_at || readAt }
            : message,
        ),
        conversations,
        unreadCount: Math.max(0, state.unreadCount - cleared),
      };
    });
  },

  markConversationRead: async (role, conversationId, lastMessageId) => {
    const result = await chatService.markConversationRead(role, conversationId, lastMessageId);
    const readerId = useAuthStore.getState().user?.id;

    if (readerId) get().markMessagesRead(conversationId, readerId, result.read_at, lastMessageId);
  },

  removeDeletedMessage: (messageId: number) => {
    set((state) => ({
      messages: state.messages.filter((m) => m.id !== messageId),
    }));
  },

  clearActiveConversation: () => {
    set({ activeConversation: null, messages: [], bookingReferenceBody: null });
  },

  clearError: () => {
    set({ error: null });
  },
}));
