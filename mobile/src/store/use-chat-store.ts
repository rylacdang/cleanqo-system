import { create } from 'zustand';
import { chatService, SendMessagePayload } from '@/services/chat';
import { ChatMessage, Conversation } from '@/types/chat';

interface ChatState {
  conversations: Conversation[];
  activeConversation: Conversation | null;
  messages: ChatMessage[];
  unreadCount: number;
  isLoading: boolean;
  isSending: boolean;
  error: string | null;

  loadConversations: (role: 'staff' | 'customer') => Promise<void>;
  loadConversation: (role: 'staff' | 'customer', conversationId: number) => Promise<void>;
  sendMessage: (
    role: 'staff' | 'customer',
    conversationId: number,
    payload: SendMessagePayload,
  ) => Promise<ChatMessage>;
  deleteMessage: (role: 'staff' | 'customer', messageId: number) => Promise<void>;
  receiveMessage: (message: ChatMessage) => void;
  markMessagesRead: (readerId: number, readAt: string) => void;
  removeDeletedMessage: (messageId: number) => void;
  clearActiveConversation: () => void;
  clearError: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  activeConversation: null,
  messages: [],
  unreadCount: 0,
  isLoading: false,
  isSending: false,
  error: null,

  loadConversations: async (role: 'staff' | 'customer') => {
    set({ isLoading: true, error: null });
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
      });
    } catch (err) {
      set({
        isLoading: false,
        error: err instanceof Error ? err.message : 'Failed to load conversations.',
      });
    }
  },

  loadConversation: async (role: 'staff' | 'customer', conversationId: number) => {
    set({ isLoading: true, error: null });
    try {
      const data =
        role === 'staff'
          ? await chatService.getStaffConversation(conversationId)
          : await chatService.getCustomerConversation(conversationId);

      set({
        activeConversation: data.conversation,
        messages: data.messages,
        isLoading: false,
      });
    } catch (err) {
      set({
        isLoading: false,
        error: err instanceof Error ? err.message : 'Failed to load messages.',
      });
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
              unread_count: 0,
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
        error: err instanceof Error ? err.message : 'Failed to send message.',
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
        error: err instanceof Error ? err.message : 'Failed to delete message.',
      });
      throw err;
    }
  },

  receiveMessage: (message: ChatMessage) => {
    set((state) => {
      // Append if in active conversation
      const isActive = state.activeConversation?.id === message.conversation_id;
      let newMessages = state.messages;

      if (isActive) {
        const exists = state.messages.some((m) => m.id === message.id);
        newMessages = exists ? state.messages : [...state.messages, message];
      }

      // Update conversations list latest_message
      const updatedConversations = state.conversations.map((c) => {
        if (c.id === message.conversation_id) {
          return {
            ...c,
            latest_message: message,
            last_message_at: message.created_at,
            unread_count: isActive ? 0 : c.unread_count + 1,
          };
        }
        return c;
      });

      return {
        messages: newMessages,
        conversations: updatedConversations,
      };
    });
  },

  markMessagesRead: (_readerId: number, readAt: string) => {
    set((state) => ({
      messages: state.messages.map((m) => ({
        ...m,
        is_read: true,
        read_at: m.read_at || readAt,
      })),
    }));
  },

  removeDeletedMessage: (messageId: number) => {
    set((state) => ({
      messages: state.messages.filter((m) => m.id !== messageId),
    }));
  },

  clearActiveConversation: () => {
    set({ activeConversation: null, messages: [] });
  },

  clearError: () => {
    set({ error: null });
  },
}));
