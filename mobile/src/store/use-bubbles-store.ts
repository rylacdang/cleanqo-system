import { create } from 'zustand';
import { BubblesMessage } from '@/types/bubbles';
import { bubblesService } from '@/services/bubbles';

interface BubblesState {
  messages: BubblesMessage[];
  conversationId: string | null;
  isLoading: boolean;
  error: string | null;

  sendMessage: (text: string) => Promise<void>;
  resetConversation: () => void;
  clearError: () => void;
}

export const useBubblesStore = create<BubblesState>((set, get) => ({
  messages: [],
  conversationId: null,
  isLoading: false,
  error: null,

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

    set((state) => ({
      messages: [...state.messages, userMessage],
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

      set((state) => ({
        messages: [...state.messages, bubblesMessage],
        conversationId: response.conversation_id ?? state.conversationId,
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

  resetConversation: () => {
    set({
      messages: [],
      conversationId: null,
      error: null,
      isLoading: false,
    });
  },

  clearError: () => set({ error: null }),
}));
