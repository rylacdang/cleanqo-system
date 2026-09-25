import { create } from 'zustand';
import { BubblesMessage } from '@/types/bubbles';
import { bubblesService } from '@/services/bubbles';
import { stripMarkdown } from '@/features/shared/bubbles/components/bubbles-markdown';

export interface RecentChatItem {
  id: string;
  query: string;
  responseSnippet?: string;
  timestamp: string;
  messages: BubblesMessage[];
  conversationId: string | null;
}

interface BubblesState {
  messages: BubblesMessage[];
  conversationId: string | null;
  activeChatId: string | null;
  isLoading: boolean;
  error: string | null;
  promptHistory: string[];
  recentChats: RecentChatItem[];

  sendMessage: (text: string) => Promise<void>;
  startNewChat: (text: string) => Promise<void>;
  openRecentChat: (chatId: string) => void;
  resetConversation: () => void;
  clearError: () => void;
  clearHistory: () => void;
}

export const useBubblesStore = create<BubblesState>((set, get) => ({
  messages: [],
  conversationId: null,
  activeChatId: null,
  isLoading: false,
  error: null,
  promptHistory: [],
  recentChats: [],

  sendMessage: async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || get().isLoading) return;

    const userMessageId = `user-${Date.now()}`;
    const userMessage: BubblesMessage = {
      id: userMessageId,
      sender: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
      status: 'sent',
    };

    const currentChatId = get().activeChatId || `chat-${Date.now()}`;
    const updatedMessages = [...get().messages, userMessage];

    const existingChat = get().recentChats.find((c) => c.id === currentChatId);

    const chatItem: RecentChatItem = {
      id: currentChatId,
      query: existingChat ? existingChat.query : trimmed,
      responseSnippet: 'Thinking...',
      timestamp: new Date().toISOString(),
      messages: updatedMessages,
      conversationId: get().conversationId,
    };

    set((state) => ({
      messages: updatedMessages,
      activeChatId: currentChatId,
      promptHistory: [
        trimmed,
        ...state.promptHistory.filter((item) => item.toLowerCase() !== trimmed.toLowerCase()),
      ].slice(0, 15),
      recentChats: [chatItem, ...state.recentChats.filter((c) => c.id !== currentChatId)].slice(
        0,
        10,
      ),
      isLoading: true,
      error: null,
    }));

    try {
      const response = await bubblesService.sendMessage({
        message: trimmed,
        conversation_id: get().conversationId,
      });

      const bubblesMessage: BubblesMessage = {
        id: `bubbles-${Date.now()}`,
        sender: 'bubbles',
        text: response.response,
        createdAt: new Date().toISOString(),
        status: 'sent',
      };

      const finalMessages = [...get().messages, bubblesMessage];
      const finalConversationId = response.conversation_id ?? get().conversationId;

      set((state) => ({
        messages: finalMessages,
        conversationId: finalConversationId,
        recentChats: state.recentChats.map((c) =>
          c.id === currentChatId
            ? {
                ...c,
                responseSnippet: stripMarkdown(response.response).slice(0, 85).trim(),
                messages: finalMessages,
                conversationId: finalConversationId,
              }
            : c,
        ),
        isLoading: false,
      }));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send message.';
      set({
        isLoading: false,
        error: errorMessage,
      });
    }
  },

  startNewChat: async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || get().isLoading) return;

    const userMessageId = `user-${Date.now()}`;
    const userMessage: BubblesMessage = {
      id: userMessageId,
      sender: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
      status: 'sent',
    };

    const newChatId = `chat-${Date.now()}`;
    const initialMessages = [userMessage];

    const chatItem: RecentChatItem = {
      id: newChatId,
      query: trimmed,
      responseSnippet: 'Thinking...',
      timestamp: new Date().toISOString(),
      messages: initialMessages,
      conversationId: null,
    };

    set((state) => ({
      messages: initialMessages,
      conversationId: null,
      activeChatId: newChatId,
      promptHistory: [
        trimmed,
        ...state.promptHistory.filter((item) => item.toLowerCase() !== trimmed.toLowerCase()),
      ].slice(0, 15),
      recentChats: [chatItem, ...state.recentChats.filter((c) => c.id !== newChatId)].slice(0, 10),
      isLoading: true,
      error: null,
    }));

    try {
      const response = await bubblesService.sendMessage({
        message: trimmed,
        conversation_id: null,
      });

      const bubblesMessage: BubblesMessage = {
        id: `bubbles-${Date.now()}`,
        sender: 'bubbles',
        text: response.response,
        createdAt: new Date().toISOString(),
        status: 'sent',
      };

      const finalMessages = [...get().messages, bubblesMessage];
      const finalConversationId = response.conversation_id ?? null;

      set((state) => ({
        messages: finalMessages,
        conversationId: finalConversationId,
        recentChats: state.recentChats.map((c) =>
          c.id === newChatId
            ? {
                ...c,
                responseSnippet: stripMarkdown(response.response).slice(0, 85).trim(),
                messages: finalMessages,
                conversationId: finalConversationId,
              }
            : c,
        ),
        isLoading: false,
      }));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send message.';
      set({
        isLoading: false,
        error: errorMessage,
      });
    }
  },

  openRecentChat: (chatId: string) => {
    const chat = get().recentChats.find((c) => c.id === chatId);
    if (!chat) return;

    set({
      messages: chat.messages,
      conversationId: chat.conversationId,
      activeChatId: chat.id,
      error: null,
      isLoading: false,
    });
  },

  resetConversation: () => {
    set({
      messages: [],
      conversationId: null,
      activeChatId: null,
      error: null,
      isLoading: false,
    });
  },

  clearError: () => set({ error: null }),
  clearHistory: () => set({ promptHistory: [], recentChats: [] }),
}));
