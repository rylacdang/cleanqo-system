import { t } from '@/localization';
import { create } from 'zustand';
import {
  BubblesHistoryEntry,
  BubblesMessage,
  BubblesVoiceResponse,
  BubblesStreamOptions,
  BubblesActivity,
} from '@/types/bubbles';
import { bubblesService } from '@/services/bubbles';
import { audioRecorderService } from '@/services/voice/audio-recorder.service';
import { bubblesVoiceService } from '@/services/voice/bubbles-voice.service';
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
    options?: BubblesStreamOptions,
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

let activeRequest: AbortController | null = null;
const cancelStream = () => {
  activeRequest?.abort();
  activeRequest = null;
  useBubblesStore.setState((state) => {
    const interrupted = (messages: BubblesMessage[]) =>
      messages.map((message) =>
        message.status === 'streaming' || message.status === 'sending'
          ? { ...message, status: 'error' as const, activity: stopActivity(message.activity) }
          : message,
      );

    return {
      sessions: {
        customer: {
          ...state.sessions.customer,
          messages: interrupted(state.sessions.customer.messages),
        },
        staff: { ...state.sessions.staff, messages: interrupted(state.sessions.staff.messages) },
      },
      recentChats: state.recentChats.map((chat) => ({
        ...chat,
        messages: interrupted(chat.messages),
      })),
    };
  });
};

function stopActivity(activity?: BubblesActivity[]) {
  return activity?.map((step) =>
    step.status === 'running' ? { ...step, status: 'interrupted' as const } : step,
  );
}

/** Keep a single growing reply and ignore updates after account/conversation changes. */
function updateReply(
  role: 'customer' | 'staff',
  chatId: string,
  id: string,
  text: string,
  status: BubblesMessage['status'],
  activity?: BubblesActivity[],
) {
  useBubblesStore.setState((state) => {
    const session = state.sessions[role];

    if (session.activeChatId !== chatId) return state;

    const reply: BubblesMessage = {
      id,
      sender: 'bubbles',
      text,
      status,
      ...(activity ? { activity } : {}),
      createdAt: new Date().toISOString(),
    };
    const messages = session.messages.some((message) => message.id === id)
      ? session.messages.map((message) =>
          message.id === id
            ? {
                ...message,
                text,
                status,
                activity:
                  status === 'streaming' ? message.activity : stopActivity(message.activity),
              }
            : message,
        )
      : [...session.messages, reply];

    return {
      sessions: { ...state.sessions, [role]: { ...session, messages } },
      recentChats: state.recentChats.map((chat) =>
        chat.id === chatId
          ? { ...chat, messages, responseSnippet: stripMarkdown(text).slice(0, 85).trim() }
          : chat,
      ),
    };
  });
}

function updateActivity(
  role: 'customer' | 'staff',
  chatId: string,
  replyId: string,
  step: BubblesActivity,
) {
  useBubblesStore.setState((state) => {
    const session = state.sessions[role];
    if (session.activeChatId !== chatId) return state;
    const messages = session.messages.map((message) => {
      if (message.id !== replyId) return message;
      const activity = message.activity ?? [];
      return {
        ...message,
        activity: activity.some((item) => item.id === step.id)
          ? activity.map((item) => (item.id === step.id ? step : item))
          : [...activity, step],
      };
    });
    return {
      sessions: { ...state.sessions, [role]: { ...session, messages } },
      recentChats: state.recentChats.map((chat) =>
        chat.id === chatId ? { ...chat, messages } : chat,
      ),
    };
  });
}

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

    const request = new AbortController();

    activeRequest = request;

    const replyId = `bubbles-${Date.now()}`;

    updateReply(role, currentChatId, replyId, '', 'streaming', []);

    try {
      const response = await bubblesService.sendMessage(
        {
          message: trimmed,
          conversation_id: currentSession.conversationId,
        },
        {
          signal: request.signal,
          onText: (text) => {
            if (activeRequest === request)
              updateReply(role, currentChatId, replyId, text, 'streaming');
          },
          onActivity: (step) => {
            if (activeRequest !== request) return;
            updateActivity(role, currentChatId, replyId, step);
          },
        },
      );

      if (activeRequest !== request) return;

      updateReply(role, currentChatId, replyId, response.response, 'sent');

      set((state) => {
        const session = state.sessions[role];
        const finalMessages = session.messages;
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
      if (activeRequest !== request) return;

      const partial = get().sessions[role].messages.find((message) => message.id === replyId);

      if (partial) updateReply(role, currentChatId, replyId, partial.text, 'error');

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
    options?: BubblesStreamOptions,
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

    const request = new AbortController();

    activeRequest = request;

    const abort = () => {
      if (activeRequest === request) {
        cancelStream();
        set({ isLoading: false });
      }
    };

    options?.signal?.addEventListener('abort', abort);

    if (options?.signal?.aborted) abort();

    const replyId = `bubbles-${Date.now()}`;

    try {
      if (request.signal.aborted) return null;
      updateReply(role, currentChatId, replyId, '', 'streaming', []);

      const response = await bubblesService.sendVoiceMessage(formData, {
        signal: request.signal,
        onTranscription: (text) => {
          if (activeRequest !== request) return;

          set((state) => ({
            sessions: {
              ...state.sessions,
              [role]: {
                ...state.sessions[role],
                messages: state.sessions[role].messages.map((message) =>
                  message.id === tempUserMessageId
                    ? { ...message, text: text || message.text, status: 'sent' as const }
                    : message,
                ),
              },
            },
          }));
          options?.onTranscription?.(text);
        },
        onText: (text) => {
          if (activeRequest !== request) return;

          updateReply(role, currentChatId, replyId, text, 'streaming');
          options?.onText?.(text);
        },
        onActivity: (step) => {
          if (activeRequest !== request) return;
          updateActivity(role, currentChatId, replyId, step);
          options?.onActivity?.(step);
        },
      });

      if (activeRequest !== request) return null;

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
        id: replyId,
        sender: 'bubbles',
        text: response.response,
        createdAt: new Date().toISOString(),
        status: 'sent',
        activity: stopActivity(
          get().sessions[role].messages.find((message) => message.id === replyId)?.activity,
        ),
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
      if (activeRequest !== request) return null;

      const partial = get().sessions[role].messages.find((message) => message.id === replyId);

      if (partial) updateReply(role, currentChatId, replyId, partial.text, 'error');

      const errorMessage = err instanceof Error ? err.message : t('Voice command failed.');

      set((state) => ({
        sessions: {
          ...state.sessions,
          [role]: {
            ...state.sessions[role],
            messages: state.sessions[role].messages.map((message) =>
              message.id === tempUserMessageId && message.status === 'sending'
                ? { ...message, status: 'error' as const }
                : message,
            ),
          },
        },
        isLoading: false,
        error: errorMessage,
      }));

      return null;
    } finally {
      options?.signal?.removeEventListener('abort', abort);
    }
  },

  startNewChat: async (role, text) => {
    if (!text.trim() || get().isLoading) return;

    get().resetConversation(role);
    await get().sendMessage(role, text);
  },

  openRecentChat: (role: 'customer' | 'staff', chatId: string) => {
    const chat = get().recentChats.find((c) => c.id === chatId && c.role === role);

    if (!chat) return;

    cancelStream();

    const messages =
      get().recentChats.find((item) => item.id === chatId)?.messages ?? chat.messages;

    set((state) => ({
      sessions: {
        ...state.sessions,
        [role]: {
          ...state.sessions[role],
          messages,
          conversationId: chat.conversationId,
          activeChatId: chat.id,
        },
      },
      error: null,
      isLoading: false,
    }));
  },

  resetConversation: (role: 'customer' | 'staff') => {
    cancelStream();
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
    cancelStream();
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
    cancelStream();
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
    void bubblesVoiceService.stop();
    useBubblesStore.getState().resetActiveSessions();
  }
});
