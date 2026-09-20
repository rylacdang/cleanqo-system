import React, { useEffect, useRef, useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { ChatHeader, ChatBubble, ChatInputBar } from '@/features/shared/chat';
import { useChatStore } from '@/store/use-chat-store';
import { useChatChannel } from '@/hooks/use-chat-channel';
import { useAuthStore } from '@/store/use-auth-store';
import { ChatMessage } from '@/types/chat';

function formatDayDivider(dateString?: string | null): string {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();
  if (isToday) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear();
  if (isYesterday) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function CustomerChatDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const conversationId = Number(id);

  const flatListRef =
    useRef<FlatList<{ msg: ChatMessage; isLastInGroup: boolean; showDivider: boolean }>>(null);
  const currentUser = useAuthStore((s) => s.user);
  const [kbHeight, setKbHeight] = useState(0);

  const {
    activeConversation,
    messages,
    isLoading,
    isSending,
    loadConversation,
    sendMessage,
    clearActiveConversation,
  } = useChatStore();

  const { isConnected } = useChatChannel(conversationId);

  useEffect(() => {
    if (conversationId && Number.isFinite(conversationId)) {
      loadConversation('customer', conversationId).catch(() => undefined);
    }

    return () => {
      clearActiveConversation();
    };
  }, [conversationId, loadConversation, clearActiveConversation]);

  const scrollToBottom = useCallback((animated = true) => {
    requestAnimationFrame(() => {
      flatListRef.current?.scrollToEnd({ animated });
    });
  }, []);

  // Bulletproof Android keyboard handling: Expo Go ignores
  // softwareKeyboardLayoutMode until a rebuild, so track the
  // keyboard height manually and pad the input above it.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      setKbHeight(e.endCoordinates.height);
      setTimeout(() => scrollToBottom(true), 50);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKbHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [scrollToBottom]);

  useEffect(() => {
    if (messages.length > 0) scrollToBottom(true);
  }, [messages.length, scrollToBottom]);

  const handleSendMessage = useCallback(
    async (body: string, attachmentUri?: string) => {
      await sendMessage('customer', conversationId, {
        body: body || undefined,
        attachmentUri,
      });
      scrollToBottom(true);
    },
    [conversationId, sendMessage, scrollToBottom],
  );

  const grouped = useMemo(() => {
    // API returns newest-first (orderByDesc id). Messenger flow needs
    // oldest at top, newest at bottom, so sort ascending before render.
    const sorted = [...messages].sort((a, b) => a.id - b.id);
    return sorted.map((msg, idx) => {
      const next = sorted[idx + 1];
      const isLastInGroup = !next || next.sender.id !== msg.sender.id;
      const prev = sorted[idx - 1];
      const showDivider =
        !prev || formatDayDivider(prev.created_at) !== formatDayDivider(msg.created_at);
      return { msg, isLastInGroup, showDivider };
    });
  }, [messages]);

  return (
    <View className="flex-1 bg-[#F8FAFC]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle="dark-content" />

      <ChatHeader
        participant={activeConversation?.other_user || null}
        isConnected={isConnected}
        onBack={() => router.back()}
      />

      {/* iOS uses KAV padding; Android uses manual kbHeight spacer above
          so the input docks above the keyboard even in Expo Go. */}
      <KeyboardAvoidingView
        className="flex-1"
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {isLoading && messages.length === 0 ? (
          <View className="flex-1 items-center justify-center bg-[#F8FAFC]">
            <ActivityIndicator size="large" color="#01B5E5" />
            <Text className="mt-3 text-[13px] font-medium text-slate-500">Connecting...</Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={grouped}
            keyExtractor={(item) => String(item.msg.id)}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => scrollToBottom(false)}
            contentContainerStyle={{
              paddingVertical: 12,
              flexGrow: 1,
              justifyContent: messages.length === 0 ? 'center' : 'flex-end',
              backgroundColor: '#F8FAFC',
            }}
            renderItem={({ item }) => (
              <>
                {item.showDivider ? (
                  <View className="items-center py-2">
                    <Text className="text-[11px] font-medium text-slate-400">
                      {formatDayDivider(item.msg.created_at)}
                    </Text>
                  </View>
                ) : null}
                <ChatBubble
                  message={item.msg}
                  isMine={item.msg.sender.id === currentUser?.id}
                  showAvatar={item.isLastInGroup}
                  showTime={item.isLastInGroup}
                />
              </>
            )}
            ListEmptyComponent={
              !isLoading ? (
                <View className="items-center justify-center px-8">
                  <View className="h-20 w-20 items-center justify-center rounded-full border border-primary/20 bg-primary/10">
                    <Feather name="message-circle" size={30} color="#01B5E5" />
                  </View>
                  <Text className="mt-4 text-[16px] font-bold text-slate-900">
                    You&apos;re connected
                  </Text>
                  <Text className="mt-1 text-center text-[13px] leading-5 text-slate-500">
                    Say hello to chat directly with your assigned washer.
                  </Text>
                </View>
              ) : null
            }
          />
        )}

        <View style={Platform.OS === 'android' ? { paddingBottom: kbHeight } : undefined}>
          <ChatInputBar onSendMessage={handleSendMessage} isSending={isSending} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
