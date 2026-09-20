import React, { useEffect, useRef, useCallback } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChatHeader, ChatBubble, ChatInputBar } from '@/features/chat';
import { useChatStore } from '@/store/use-chat-store';
import { useChatChannel } from '@/hooks/use-chat-channel';
import { useAuthStore } from '@/store/use-auth-store';
import { ChatMessage } from '@/types/chat';

export default function CustomerChatDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const conversationId = Number(id);

  const flatListRef = useRef<FlatList<ChatMessage>>(null);
  const currentUser = useAuthStore((s) => s.user);

  const {
    activeConversation,
    messages,
    isLoading,
    isSending,
    loadConversation,
    sendMessage,
    clearActiveConversation,
  } = useChatStore();

  // Subscribe to real-time Echo WebSocket channel
  const { isConnected } = useChatChannel(conversationId);

  useEffect(() => {
    if (conversationId && Number.isFinite(conversationId)) {
      loadConversation('customer', conversationId).catch(() => undefined);
    }

    return () => {
      clearActiveConversation();
    };
  }, [conversationId, loadConversation, clearActiveConversation]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages.length]);

  const handleSendMessage = useCallback(
    async (body: string, attachmentUri?: string) => {
      await sendMessage('customer', conversationId, {
        body: body || undefined,
        attachmentUri,
      });
    },
    [conversationId, sendMessage],
  );

  return (
    <View className="flex-1 bg-[#F8FAFC]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle="dark-content" />

      {/* Screen Header */}
      <ChatHeader
        participant={activeConversation?.other_user || null}
        isConnected={isConnected}
        onBack={() => router.back()}
      />

      {/* Messages Stream */}
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {isLoading && messages.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#01B5E5" />
            <Text className="mt-3 text-xs font-bold text-slate-400">
              Connecting to conversation...
            </Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => (
              <ChatBubble message={item} isMine={item.sender.id === currentUser?.id} />
            )}
            contentContainerStyle={{
              paddingVertical: 12,
              flexGrow: 1,
              justifyContent: messages.length === 0 ? 'center' : 'flex-end',
            }}
            ListEmptyComponent={
              !isLoading ? (
                <View className="items-center justify-center p-6 text-center">
                  <Text className="text-sm font-bold text-slate-800">No messages yet</Text>
                  <Text className="mt-1 text-center text-xs text-slate-400">
                    Send a message to chat directly with your assigned washer.
                  </Text>
                </View>
              ) : null
            }
          />
        )}

        {/* Bottom Input */}
        <ChatInputBar onSendMessage={handleSendMessage} isSending={isSending} />
      </KeyboardAvoidingView>
    </View>
  );
}
