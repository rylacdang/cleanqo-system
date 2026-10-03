import { t } from '@/localization';
import { create } from 'zustand';
import { BubblesHistoryEntry, BubblesMessage, BubblesVoiceResponse } from '@/types/bubbles';
import { bubblesService } from '@/services/bubbles';
import { audioRecorderService } from '@/services/voice/audio-recorder.service';
import { stripMarkdown } from '@/features/shared/bubbles/components/bubbles-markdown';
import { useAuthStore } from './use-auth-store';

export interface RecentChatItem {
  id: string;
  role: 'customer' | 'staff';
  userId?: number | null;
  query: string;
  responseSnippet?: string;
  timestamp: string;
  messages: BubblesMessage[];
  conversationId: string | null;
}

export interface RoleSession {
  messages: BubblesMessage[];
  conversationId: string | null;
  activeChatId: string | null;
  promptHistory: BubblesHistoryEntry[];
}

interface BubblesState {
  sessions: {
    customer: RoleSession;
    staff: RoleSession;
  };
  recentChats: RecentChatItem[];
  isLoading: boolean;
  error: string | null;

  sendMessage: (role: 'customer' | 'staff', text: string) => Promise<void>;
  sendVoiceMessage: (
    role: 'customer' | 'staff',
    audioUri: string,
    durationSeconds?: number,
  ) => Promise<BubblesVoiceResponse | null>;
  startNewChat: (role: 'customer' | 'staff', text: string) => Promise<void>;
  openRecentChat: (role: 'customer' | 'staff', chatId: string) => void;
  resetConversation: (role: 'customer' | 'staff') => void;
  clearError: () => void;
  clearHistory: (role: 'customer' | 'staff') => void;
  resetActiveSessions: () => void;
  resetAll: () => void;
}

const createInitialRoleSession = (): RoleSession => ({
  messages: [],
  conversationId: null,
  activeChatId: null,
  promptHistory: [],
});

export const useBubblesStore = create<BubblesState>((set, get) => ({
  sessions: {
    customer: createInitialRoleSession(),
    staff: createInitialRoleSession(),
  },
  recentChats: [],
  isLoading: false,
  error: null,

  sendMessage: async (role: 'customer' | 'staff', text: string) => {
    const trimmed = text.trim();
    if (!trimmed || get().isLoading) return;

    const currentSession = get().sessions[role];
    const currentUserId = useAuthStore.getState().user?.id ?? null;

    const userMessageId = `user-${Date.now()}`;
    const userMessage: BubblesMessage = {
      id: userMessageId,
      sender: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
      status: 'sent',
    };

    const currentChatId = currentSession.activeChatId || `chat-${Date.now()}`;
    const updatedMessages = [...currentSession.messages, userMessage];

    const existingChat = get().recentChats.find((c) => c.id === currentChatId && c.role === role);

    const chatItem: RecentChatItem = {
      id: currentChatId,
      role,
      userId: currentUserId,
      query: existingChat ? existingChat.query : trimmed,
      responseSnippet: 'Thinking...',
      timestamp: new Date().toISOString(),
      messages: updatedMessages,
      conversationId: currentSession.conversationId,
    };

    set((state) => {
      const session = state.sessions[role];
      const updatedPromptHistory = [
        { query: trimmed, timestamp: userMessage.createdAt },
        ...session.promptHistory.filter(
          (item) => item.query.toLowerCase() !== trimmed.toLowerCase(),
        ),
      ].slice(0, 15);

      return {
        sessions: {
          ...state.sessions,
          [role]: {
            ...session,
            messages: updatedMessages,
            activeChatId: currentChatId,
            promptHistory: updatedPromptHistory,
          },
        },
        recentChats: [chatItem, ...state.recentChats.filter((c) => c.id !== currentChatId)].slice(
          0,
          20,
        ),
        isLoading: true,
        error: null,
      };
    });

    try {
      const response = await bubblesService.sendMessage({
        message: trimmed,
        conversation_id: currentSession.conversationId,
      });

      const bubblesMessage: BubblesMessage = {
        id: `bubbles-${Date.now()}`,
        sender: 'bubbles',
        text: response.response,
        createdAt: new Date().toISOString(),
        status: 'sent',
      };

      set((state) => {
        const session = state.sessions[role];
        const finalMessages = [...session.messages, bubblesMessage];
        const finalConversationId = response.conversation_id ?? session.conversationId;

        return {
          sessions: {
            ...state.sessions,
            [role]: {
              ...session,
              messages: finalMessages,
              conversationId: finalConversationId,
            },
          },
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
        };
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : t('Failed to send message.');
      set({
        isLoading: false,
        error: errorMessage,
      });
    }
  },

  sendVoiceMessage: async (
    role: 'customer' | 'staff',
    audioUri: string,
    durationSeconds?: number,
  ) => {
    if (get().isLoading) return null;

    const currentSession = get().sessions[role];
    const currentUserId = useAuthStore.getState().user?.id ?? null;
    const formData = audioRecorderService.createAudioFormData(
      audioUri,
      currentSession.conversationId,
    );

    const formatTimer = (s: number) => {
      const mins = Math.floor(s / 60);
      const secs = s % 60;
      return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const durationLabel =
      typeof durationSeconds === 'number' && durationSeconds > 0
        ? ` (${formatTimer(durationSeconds)})`
        : '';

    const tempUserMessageId = `user-${Date.now()}`;
    const optimisticMessage: BubblesMessage = {
      id: tempUserMessageId,
      sender: 'user',
      text: `🎙️ Voice note${durationLabel}`,
      createdAt: new Date().toISOString(),
      status: 'sending',
    };

    const currentChatId = currentSession.activeChatId || `chat-${Date.now()}`;
    const initialMessages = [...currentSession.messages, optimisticMessage];

    set((state) => ({
      sessions: {
        ...state.sessions,
        [role]: {
          ...state.sessions[role],
          messages: initialMessages,
          activeChatId: currentChatId,
        },
      },
      isLoading: true,
      error: null,
    }));

    try {
      const response = await bubblesService.sendVoiceMessage(formData);
      const transcribedText = response.transcription?.trim();

      if (!transcribedText) {
        set((state) => ({
          sessions: {
            ...state.sessions,
            [role]: {
              ...state.sessions[role],
              messages: currentSession.messages,
            },
          },
          isLoading: false,
        }));
        return response;
      }

      const userMessage: BubblesMessage = {
        id: tempUserMessageId,
        sender: 'user',
        text: transcribedText,
        createdAt: optimisticMessage.createdAt,
        status: 'sent',
      };

      const bubblesMessage: BubblesMessage = {
        id: `bubbles-${Date.now()}`,
        sender: 'bubbles',
        text: response.response,
        createdAt: new Date().toISOString(),
        status: 'sent',
      };

      const updatedMessages = [...currentSession.messages, userMessage, bubblesMessage];
      const existingChat = get().recentChats.find((c) => c.id === currentChatId && c.role === role);

      const chatItem: RecentChatItem = {
        id: currentChatId,
        role,
        userId: currentUserId,
        query: existingChat ? existingChat.query : transcribedText,
        responseSnippet: stripMarkdown(response.response).slice(0, 85).trim(),
        timestamp: new Date().toISOString(),
        messages: updatedMessages,
        conversationId: response.conversation_id ?? currentSession.conversationId,
      };

      set((state) => {
        const session = state.sessions[role];
        const updatedPromptHistory = [
          { query: transcribedText, timestamp: userMessage.createdAt },
          ...session.promptHistory.filter(
            (item) => item.query.toLowerCase() !== transcribedText.toLowerCase(),
          ),
        ].slice(0, 15);

        return {
          sessions: {
            ...state.sessions,
            [role]: {
              ...session,
              messages: updatedMessages,
              activeChatId: currentChatId,
              conversationId: response.conversation_id ?? session.conversationId,
              promptHistory: updatedPromptHistory,
            },
          },
          recentChats: [chatItem, ...state.recentChats.filter((c) => c.id !== currentChatId)].slice(
            0,
            20,
          ),
          isLoading: false,
        };
      });

      return response;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : t('Voice command failed.');
      set((state) => ({
        sessions: {
          ...state.sessions,
          [role]: {
            ...state.sessions[role],
            messages: currentSession.messages,
          },
        },
        isLoading: false,
        error: errorMessage,
      }));
      return null;
    }
  },

  startNewChat: async (role: 'customer' | 'staff', text: string) => {
    const trimmed = text.trim();
    if (!trimmed || get().isLoading) return;

    const currentUserId = useAuthStore.getState().user?.id ?? null;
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
      role,
      userId: currentUserId,
      query: trimmed,
      responseSnippet: 'Thinking...',
      timestamp: new Date().toISOString(),
      messages: initialMessages,
      conversationId: null,
    };

    set((state) => {
      const currentSession = state.sessions[role];
      const updatedPromptHistory = [
        { query: trimmed, timestamp: userMessage.createdAt },
        ...currentSession.promptHistory.filter(
          (item) => item.query.toLowerCase() !== trimmed.toLowerCase(),
        ),
      ].slice(0, 15);

      return {
        sessions: {
          ...state.sessions,
          [role]: {
            messages: initialMessages,
            conversationId: null,
            activeChatId: newChatId,
            promptHistory: updatedPromptHistory,
          },
        },
        recentChats: [chatItem, ...state.recentChats.filter((c) => c.id !== newChatId)].slice(
          0,
          20,
        ),
        isLoading: true,
        error: null,
      };
    });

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

      set((state) => {
        const currentSession = state.sessions[role];
        const finalMessages = [...currentSession.messages, bubblesMessage];
        const finalConversationId = response.conversation_id ?? null;

        return {
          sessions: {
            ...state.sessions,
            [role]: {
              ...currentSession,
              messages: finalMessages,
              conversationId: finalConversationId,
            },
          },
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
        };
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : t('Failed to send message.');
      set({
        isLoading: false,
        error: errorMessage,
      });
    }
  },

  openRecentChat: (role: 'customer' | 'staff', chatId: string) => {
    const chat = get().recentChats.find((c) => c.id === chatId && c.role === role);
    if (!chat) return;

    set((state) => ({
      sessions: {
        ...state.sessions,
        [role]: {
          ...state.sessions[role],
          messages: chat.messages,
          conversationId: chat.conversationId,
          activeChatId: chat.id,
        },
      },
      error: null,
      isLoading: false,
    }));
  },

  resetConversation: (role: 'customer' | 'staff') => {
    set((state) => ({
      sessions: {
        ...state.sessions,
        [role]: {
          ...state.sessions[role],
          messages: [],
          conversationId: null,
          activeChatId: null,
        },
      },
      error: null,
      isLoading: false,
    }));
  },

  clearError: () => set({ error: null }),

  clearHistory: (role: 'customer' | 'staff') => {
    set((state) => ({
      sessions: {
        ...state.sessions,
        [role]: {
          ...state.sessions[role],
          promptHistory: [],
        },
      },
      recentChats: state.recentChats.filter((c) => c.role !== role),
    }));
  },

  resetActiveSessions: () => {
    set((state) => ({
      sessions: {
        customer: {
          messages: [],
          conversationId: null,
          activeChatId: null,
          promptHistory: state.sessions.customer.promptHistory,
        },
        staff: {
          messages: [],
          conversationId: null,
          activeChatId: null,
          promptHistory: state.sessions.staff.promptHistory,
        },
      },
      isLoading: false,
      error: null,
    }));
  },

  resetAll: () => {
    set({
      sessions: {
        customer: createInitialRoleSession(),
        staff: createInitialRoleSession(),
      },
      recentChats: [],
      isLoading: false,
      error: null,
    });
  },
}));

// When user logs out or switches accounts, reset only active in-progress screen sessions
// so the user starts cleanly at the home hub, while PRESERVING recent conversation history.
useAuthStore.subscribe((state, prevState) => {
  if (state.user?.id !== prevState.user?.id) {
    useBubblesStore.getState().resetActiveSessions();
  }
});
