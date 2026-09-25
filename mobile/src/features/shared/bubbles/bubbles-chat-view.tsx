import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useBubblesStore } from '@/store/use-bubbles-store';
import { BubblesHeader } from './components/bubbles-header';
import { BubblesBubble } from './components/bubbles-bubble';
import { BubblesTypingIndicator } from './components/bubbles-typing-indicator';
import { BubblesSuggestionChips } from './components/bubbles-suggestion-chips';
import { BubblesInputBar } from './components/bubbles-input-bar';
import { BubblesMessage } from '@/types/bubbles';

interface BubblesChatViewProps {
  role: 'customer' | 'staff';
}

export function BubblesChatView({ role }: BubblesChatViewProps) {
  const insets = useSafeAreaInsets();
  const flatListRef = useRef<FlatList<BubblesMessage>>(null);
  const [kbHeight, setKbHeight] = useState(0);

  const { messages, isLoading, error, sendMessage, resetConversation, clearError } =
    useBubblesStore();

  const scrollToBottom = useCallback((animated = true) => {
    requestAnimationFrame(() => {
      flatListRef.current?.scrollToEnd({ animated });
    });
  }, []);

  // Bulletproof Android keyboard tracking
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      setKbHeight(e.endCoordinates.height);
      setTimeout(() => scrollToBottom(true), 60);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKbHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [scrollToBottom]);

  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom(true);
    }
  }, [messages.length, isLoading, scrollToBottom]);

  const handleReset = useCallback(() => {
    Alert.alert(
      'New Conversation',
      'Start a new conversation with Bubbles? This will clear current messages.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start New', style: 'destructive', onPress: resetConversation },
      ],
    );
  }, [resetConversation]);

  const handleSend = useCallback(
    (text: string) => {
      sendMessage(text);
    },
    [sendMessage],
  );

  // Clearance above floating bottom navbar (64px bar + ~20px offset + insets)
  const bottomBarClearance = Math.max(insets.bottom, 12) + 72;
  const bottomPadding = Platform.OS === 'android' && kbHeight > 0 ? 0 : bottomBarClearance;

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <BubblesHeader onReset={handleReset} hasMessages={messages.length > 0} />

      {/* Error notice if API or rate limit error occurred */}
      {error ? (
        <TouchableOpacity
          onPress={clearError}
          activeOpacity={0.8}
          className="mx-4 mt-2 flex-row items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5"
        >
          <View className="flex-1 flex-row items-center">
            <Feather name="alert-circle" size={15} color="#E11D48" />
            <Text className="ml-2 flex-1 text-xs font-semibold text-rose-700">{error}</Text>
          </View>
          <Feather name="x" size={14} color="#E11D48" />
        </TouchableOpacity>
      ) : null}

      {/* Main chat area or suggestions */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        className="flex-1"
      >
        <View className="flex-1">
          {messages.length === 0 ? (
            <BubblesSuggestionChips role={role} onSelectPrompt={handleSend} disabled={isLoading} />
          ) : (
            <FlatList
              ref={flatListRef}
              data={messages}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <BubblesBubble message={item} />}
              contentContainerStyle={{ paddingTop: 12, paddingBottom: 16 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              ListFooterComponent={isLoading ? <BubblesTypingIndicator /> : null}
            />
          )}
        </View>

        {/* Input Bar with bottom navbar clearance */}
        <View
          style={{
            paddingBottom: bottomPadding,
            marginBottom: Platform.OS === 'android' ? kbHeight : 0,
          }}
        >
          <BubblesInputBar onSendMessage={handleSend} isLoading={isLoading} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
