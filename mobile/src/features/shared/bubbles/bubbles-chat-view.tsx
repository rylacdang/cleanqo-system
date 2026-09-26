import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useBubblesStore } from '@/store/use-bubbles-store';
import { BubblesAmbientBackground } from './components/bubbles-ambient-background';
import { BubblesHomeHub } from './components/bubbles-home-hub';
import { BubblesHeader } from './components/bubbles-header';
import { BubblesBubble } from './components/bubbles-bubble';
import { BubblesTypingIndicator } from './components/bubbles-typing-indicator';
import { BubblesSuggestionChips } from './components/bubbles-suggestion-chips';
import { BubblesInputBar } from './components/bubbles-input-bar';
import { BubblesHistorySheet } from './components/bubbles-history-sheet';
import { BubblesQuestionCard } from './components/bubbles-question-card';
import { isBareBookingIntent } from './utils/booking-intent';
import { BubblesMessage } from '@/types/bubbles';

interface BubblesChatViewProps {
  role: 'customer' | 'staff';
}

export function BubblesChatView({ role }: BubblesChatViewProps) {
  const insets = useSafeAreaInsets();
  const flatListRef = useRef<FlatList<BubblesMessage>>(null);
  const inputRef = useRef<TextInput>(null);
  const [kbHeight, setKbHeight] = useState(0);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [isViewingHub, setIsViewingHub] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showQuestionCard, setShowQuestionCard] = useState(false);

  const session = useBubblesStore((state) => state.sessions[role]);
  const messages = session.messages;
  const isLoading = useBubblesStore((state) => state.isLoading);
  const error = useBubblesStore((state) => state.error);
  const sendMessage = useBubblesStore((state) => state.sendMessage);
  const startNewChat = useBubblesStore((state) => state.startNewChat);
  const openRecentChat = useBubblesStore((state) => state.openRecentChat);
  const resetConversation = useBubblesStore((state) => state.resetConversation);
  const clearError = useBubblesStore((state) => state.clearError);

  const scrollToBottom = useCallback((animated = true) => {
    requestAnimationFrame(() => {
      flatListRef.current?.scrollToEnd({ animated });
    });
  }, []);

  // Keyboard tracking for Android & iOS
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setIsKeyboardVisible(true);
      if (Platform.OS === 'android') {
        setKbHeight(e.endCoordinates.height);
      }
      setTimeout(() => scrollToBottom(true), 60);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setIsKeyboardVisible(false);
      if (Platform.OS === 'android') {
        setKbHeight(0);
      }
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [scrollToBottom]);

  useEffect(() => {
    if (messages.length > 0 && !isViewingHub) {
      scrollToBottom(true);
    }
  }, [messages.length, isLoading, isViewingHub, scrollToBottom]);

  const handleReset = useCallback(() => {
    Alert.alert(
      'New Conversation',
      'Start a new conversation with Bubbles? This will return to the discovery screen.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start New',
          style: 'destructive',
          onPress: () => {
            resetConversation(role);
            setIsViewingHub(true);
            setShowSuggestions(false);
            setShowQuestionCard(false);
          },
        },
      ],
    );
  }, [resetConversation, role]);

  // Always creates a brand new conversation session when initiated from the Hub/Index
  const handleStartNewChat = useCallback(
    (text: string) => {
      resetConversation(role);
      setIsViewingHub(false);
      setShowSuggestions(false);

      if (isBareBookingIntent(text, role)) {
        setShowQuestionCard(true);
        return;
      }

      setShowQuestionCard(false);
      startNewChat(role, text);
    },
    [resetConversation, startNewChat, role],
  );

  // When clicking any top carousel card, explicitly create a fresh conversation
  const handleSelectCarouselCard = useCallback(
    (card: { id: string; title: string; prompt: string; isWizard?: boolean }) => {
      resetConversation(role);
      setIsViewingHub(false);
      setShowSuggestions(false);

      if (card.isWizard || isBareBookingIntent(card.prompt, role)) {
        setShowQuestionCard(true);
        return;
      }

      setShowQuestionCard(false);
      startNewChat(role, card.prompt);
    },
    [resetConversation, role, startNewChat],
  );

  // Continues the current active conversation thread
  const handleSend = useCallback(
    (text: string) => {
      setIsViewingHub(false);
      setShowSuggestions(false);

      if (isBareBookingIntent(text, role)) {
        setShowQuestionCard(true);
        return;
      }

      setShowQuestionCard(false);
      sendMessage(role, text);
    },
    [sendMessage, role],
  );

  const handleQuestionSubmit = useCallback(
    (compiledMessage: string) => {
      setShowQuestionCard(false);
      if (messages.length === 0) {
        startNewChat(role, compiledMessage);
      } else {
        sendMessage(role, compiledMessage);
      }
    },
    [messages.length, startNewChat, sendMessage, role],
  );

  const handleQuestionClose = useCallback(() => {
    setShowQuestionCard(false);
  }, []);

  const handleCustomReply = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const handleStartBookingWizard = useCallback(() => {
    resetConversation(role);
    setIsViewingHub(false);
    setShowSuggestions(false);
    setShowQuestionCard(true);
  }, [resetConversation, role]);

  const handleOpenConversation = useCallback(
    (chatId: string) => {
      openRecentChat(role, chatId);
      setIsViewingHub(false);
      setShowSuggestions(false);
      setShowQuestionCard(false);
    },
    [openRecentChat, role],
  );

  const handleBackFromChat = useCallback(() => {
    setIsViewingHub(true);
    setShowQuestionCard(false);
  }, []);

  // Generous floating cushion above keyboard (avoids input sticking to keyboard) or safe area when closed
  const isKeyboardActive = isKeyboardVisible || kbHeight > 0;
  const bottomPadding = isKeyboardActive ? 26 : Math.max(insets.bottom, 16) + 12;

  // Derive title for chat header based on role or latest inquiry
  const chatTitle = role === 'staff' ? 'Staff Operations AI' : 'Bubbles AI Assistant';

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC]" edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

      {/* Luminous Ambient Background matching CleanQo colors */}
      <BubblesAmbientBackground />

      {/* Error Banner */}
      {error ? (
        <TouchableOpacity
          onPress={clearError}
          activeOpacity={0.8}
          className="mx-4 mt-2 flex-row items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 shadow-xs"
        >
          <View className="flex-1 flex-row items-center">
            <Feather name="alert-circle" size={15} color="#E11D48" />
            <Text className="ml-2 flex-1 text-xs font-semibold text-rose-700">{error}</Text>
          </View>
          <Feather name="x" size={14} color="#E11D48" />
        </TouchableOpacity>
      ) : null}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
        className="flex-1"
      >
        {isViewingHub ? (
          /* ===================================================
           * SCREEN 1: Ask Anything Hub
           * =================================================== */
          <View className="flex-1">
            <BubblesHomeHub
              role={role}
              onSelectPrompt={handleStartNewChat}
              onOpenConversation={handleOpenConversation}
              onOpenHistory={() => setShowHistory(true)}
              onNewChat={handleReset}
              onStartBookingWizard={handleStartBookingWizard}
              onSelectCarouselCard={handleSelectCarouselCard}
              disabled={isLoading}
            />

            {/* Bottom Input Bar on Screen 1 */}
            <View
              style={{
                paddingBottom: bottomPadding,
                marginBottom: Platform.OS === 'android' ? kbHeight : 0,
              }}
            >
              <BubblesInputBar
                onSendMessage={handleStartNewChat}
                onToggleSuggestions={() => setShowSuggestions((prev) => !prev)}
                showSuggestions={showSuggestions}
                isLoading={isLoading}
                inputRef={inputRef}
              />
            </View>
          </View>
        ) : (
          /* ===================================================
           * SCREEN 2: Active Chat Screen
           * =================================================== */
          <View className="flex-1">
            {/* Top Chat Header with circular Back button, Centered Title, and ••• More Menu */}
            <BubblesHeader
              title={chatTitle}
              onBack={handleBackFromChat}
              onReset={handleReset}
              onOpenHistory={() => setShowHistory(true)}
            />

            {/* Chat Stream */}
            <FlatList
              ref={flatListRef}
              data={messages}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <BubblesBubble message={item} onRetry={handleSend} />}
              contentContainerStyle={{ paddingTop: 12, paddingBottom: 16 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              ListFooterComponent={isLoading ? <BubblesTypingIndicator /> : null}
            />

            {/* Quick Suggestions Chips above input bar */}
            {showSuggestions ? (
              <BubblesSuggestionChips
                role={role}
                onSelectPrompt={handleSend}
                disabled={isLoading}
              />
            ) : null}

            {/* Interactive Question Card */}
            {showQuestionCard ? (
              <BubblesQuestionCard
                role={role}
                onClose={handleQuestionClose}
                onSubmit={handleQuestionSubmit}
                onCustomReply={handleCustomReply}
              />
            ) : null}

            {/* Floating Pill Input Bar with circular send button */}
            <View
              style={{
                paddingBottom: bottomPadding,
                marginBottom: Platform.OS === 'android' ? kbHeight : 0,
              }}
            >
              <BubblesInputBar
                onSendMessage={handleSend}
                onToggleSuggestions={() => setShowSuggestions((prev) => !prev)}
                showSuggestions={showSuggestions}
                isLoading={isLoading}
                placeholder={showQuestionCard ? 'Or reply directly...' : 'Type your message...'}
                inputRef={inputRef}
              />
            </View>
          </View>
        )}
      </KeyboardAvoidingView>

      {/* History & Quick Guides Sheet (accessible from Bell, "See All", and More Menu) */}
      <BubblesHistorySheet
        visible={showHistory}
        onClose={() => setShowHistory(false)}
        onSelectPrompt={isViewingHub ? handleStartNewChat : handleSend}
        role={role}
      />
    </SafeAreaView>
  );
}
