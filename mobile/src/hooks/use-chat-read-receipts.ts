import { useCallback } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { ChatRole, useChatStore } from '@/store/use-chat-store';
import { useAuthStore } from '@/store/use-auth-store';

export function useChatReadReceipts(role: ChatRole, conversationId: number | null) {
  useFocusEffect(
    useCallback(() => {
      if (!conversationId) return;

      let cancelled = false;
      let pending = false;
      let timer: ReturnType<typeof setTimeout> | null = null;

      const acknowledge = async () => {
        if (cancelled || pending || AppState.currentState !== 'active') return;

        const state = useChatStore.getState();

        if (state.activeConversation?.id !== conversationId) return;

        const userId = useAuthStore.getState().user?.id;
        const unread = state.messages.filter(
          (message) =>
            message.conversation_id === conversationId &&
            message.sender.id !== userId &&
            !message.is_read,
        );

        if (!unread.length) return;

        pending = true;

        try {
          await state.markConversationRead(
            role,
            conversationId,
            Math.max(...unread.map((message) => message.id)),
          );
        } catch {
          // Preserve unread messages when the request fails; retry on focus or another message.
        } finally {
          pending = false;
        }
      };

      const schedule = () => {
        if (timer) clearTimeout(timer);

        timer = setTimeout(() => void acknowledge(), 150);
      };

      const unsubscribe = useChatStore.subscribe(schedule);
      const subscription = AppState.addEventListener('change', schedule);

      schedule();

      return () => {
        cancelled = true;

        if (timer) clearTimeout(timer);

        unsubscribe();
        subscription.remove();
      };
    }, [role, conversationId]),
  );
}
