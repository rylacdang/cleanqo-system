import { themeBarStyle, themeColor, useTheme } from '@/theme';
import { useTranslation, localizeSystemError } from '@/localization';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';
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
import { BubblesAddonsCard } from './components/bubbles-addons-card';
import { BubblesConfirmationActions } from './components/bubbles-confirmation-actions';
import {
  detectMissingBookingSteps,
  isBareBookingIntent,
  isAskingForBookingAddons,
} from './utils/booking-intent';
import { BubblesMessage, BubblesQuestionStep } from '@/types/bubbles';
import { bubblesVoiceService } from '@/services/voice/bubbles-voice.service';
import { useLanguageStore } from '@/store/use-language-store';
import { detectBubblesConfirmation } from './utils/confirmation-intent';

interface BubblesChatViewProps {
  role: 'customer' | 'staff';
}

export function BubblesChatView({ role }: BubblesChatViewProps) {
  useTheme();
  const { t } = useTranslation();
  const language = useLanguageStore((state) => state.language);
  useEffect(() => {
    void bubblesVoiceService.warmup(language, true);
  }, [language]);
  const insets = useSafeAreaInsets();
  const flatListRef = useRef<FlatList<BubblesMessage>>(null);
  const inputRef = useRef<TextInput>(null);
  const lastNotifiedError = useRef<string | null>(null);
  const [kbHeight, setKbHeight] = useState(0);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [isViewingHub, setIsViewingHub] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showQuestionCard, setShowQuestionCard] = useState(false);
  const [customSteps, setCustomSteps] = useState<BubblesQuestionStep[] | undefined>(undefined);
  const [dismissedAiMessageId, setDismissedAiMessageId] = useState<string | null>(null);

  const session = useBubblesStore((state) => state.sessions[role]);
  const messages = session.messages;
  const lastMessage = messages[messages.length - 1];
  const confirmation = useMemo(() => detectBubblesConfirmation(messages, role), [messages, role]);
  const showAddonsCard =
    lastMessage?.sender === 'bubbles' &&
    lastMessage.status !== 'streaming' &&
    lastMessage.status !== 'error' &&
    dismissedAiMessageId !== lastMessage.id &&
    isAskingForBookingAddons(lastMessage.text);
  const isLoading = useBubblesStore((state) => state.isLoading);
  const error = useBubblesStore((state) => state.error);
  const sendMessage = useBubblesStore((state) => state.sendMessage);
  const sendVoiceMessage = useBubblesStore((state) => state.sendVoiceMessage);
  const startNewChat = useBubblesStore((state) => state.startNewChat);
  const openRecentChat = useBubblesStore((state) => state.openRecentChat);
  const resetConversation = useBubblesStore((state) => state.resetConversation);

  useEffect(() => {
    if (error && error !== lastNotifiedError.current) {
      toast.error(localizeSystemError(error));
    }

    lastNotifiedError.current = error;
  }, [error]);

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

  // Immediately stop any active mascot speech when navigating away from chat
  useEffect(() => {
    return () => {
      bubblesVoiceService.stop();
    };
  }, []);

  useEffect(() => {
    if (messages.length > 0 && !isViewingHub) {
      scrollToBottom(!isLoading);
    }
  }, [messages, isLoading, isViewingHub, scrollToBottom]);

  // Automatically show the multi-step form for any missing booking fields after AI responds
  useEffect(() => {
    if (isLoading || isViewingHub || messages.length === 0 || confirmation) return;

    const lastMsg = messages[messages.length - 1];
    if (!lastMsg || lastMsg.sender !== 'bubbles') return;

    // Avoid reopening if user explicitly dismissed the card for this specific AI message
    if (dismissedAiMessageId === lastMsg.id) return;

    const missing = detectMissingBookingSteps(messages, role);
    // Deferred so this stays a subscription-style update, not a cascading render.
    const timer = setTimeout(() => {
      if (missing && missing.length > 0) {
        setCustomSteps(missing);
        setShowQuestionCard(true);
      } else {
        setShowQuestionCard(false);
        setCustomSteps(undefined);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [messages, isLoading, isViewingHub, role, dismissedAiMessageId, confirmation]);

  const handleReset = useCallback(() => {
    Alert.alert(
      t('New Conversation'),
      t('Start a new conversation with Bubbles? This will return to the discovery screen.'),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Start New'),
          style: 'destructive',
          onPress: () => {
            resetConversation(role);
            setIsViewingHub(true);
            setShowSuggestions(false);
            setShowQuestionCard(false);
            setCustomSteps(undefined);
            setDismissedAiMessageId(null);
          },
        },
      ],
    );
  }, [resetConversation, role, t]);

  // Always creates a brand new conversation session when initiated from the Hub/Index
  const handleStartNewChat = useCallback(
    (text: string) => {
      resetConversation(role);
      setIsViewingHub(false);
      setShowSuggestions(false);
      setDismissedAiMessageId(null);

      // Staff keeps instant wizard for fast counter intake. Customer messages
      // always send first so Bubbles can greet before the form appears.
      if (role === 'staff' && isBareBookingIntent(text, role)) {
        setCustomSteps(undefined);
        setShowQuestionCard(true);
        return;
      }

      setShowQuestionCard(false);
      setCustomSteps(undefined);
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
      setDismissedAiMessageId(null);

      if (card.isWizard || isBareBookingIntent(card.prompt, role)) {
        setCustomSteps(undefined);
        setShowQuestionCard(true);
        return;
      }

      setShowQuestionCard(false);
      setCustomSteps(undefined);
      startNewChat(role, card.prompt);
    },
    [resetConversation, role, startNewChat],
  );

  // Continues the current active conversation thread
  const handleSend = useCallback(
    (text: string) => {
      setIsViewingHub(false);
      setShowSuggestions(false);
      setDismissedAiMessageId(null);

      // Same as above: staff keeps instant form, customer sends first.
      if (role === 'staff' && isBareBookingIntent(text, role)) {
        setCustomSteps(undefined);
        setShowQuestionCard(true);
        return;
      }

      setShowQuestionCard(false);
      sendMessage(role, text);
    },
    [sendMessage, role],
  );

  const handleSendVoiceMessage = useCallback(
    async (audioUri: string, durationSeconds?: number) => {
      setIsViewingHub(false);
      setShowSuggestions(false);
      setDismissedAiMessageId(null);
      setShowQuestionCard(false);
      await sendVoiceMessage(role, audioUri, durationSeconds);
    },
    [role, sendVoiceMessage],
  );

  const handleQuestionSubmit = useCallback(
    (compiledMessage: string) => {
      setShowQuestionCard(false);
      setCustomSteps(undefined);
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
    const lastMsg = messages[messages.length - 1];
    if (lastMsg && lastMsg.sender === 'bubbles') {
      setDismissedAiMessageId(lastMsg.id);
    }
  }, [messages]);

  const handleCustomReply = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const handleStartBookingWizard = useCallback(() => {
    resetConversation(role);
    setIsViewingHub(false);
    setShowSuggestions(false);
    setCustomSteps(undefined);
    setShowQuestionCard(true);
  }, [resetConversation, role]);

  const handleOpenConversation = useCallback(
    (chatId: string) => {
      openRecentChat(role, chatId);
      setIsViewingHub(false);
      setShowSuggestions(false);
      setShowQuestionCard(false);
      setCustomSteps(undefined);
      setDismissedAiMessageId(null);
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
  const chatTitle = role === 'staff' ? t('Staff Operations AI') : t('Bubbles AI Assistant');

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#020617]" edges={['top']}>
      <StatusBar
        barStyle={themeBarStyle('dark-content')}
        backgroundColor={themeColor('#F8FAFC', 'background')}
      />

      {/* Luminous Ambient Background matching CleanQo colors */}
      <BubblesAmbientBackground />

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
                onSendVoiceMessage={handleSendVoiceMessage}
                onToggleSuggestions={() => setShowSuggestions((prev) => !prev)}
                showSuggestions={showSuggestions}
                isLoading={isLoading}
                inputRef={inputRef}
              />
            </View>
          </View>
        ) : (
          // Active Chat Screen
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
              extraData={isLoading}
              renderItem={({ item }) => <BubblesBubble message={item} onRetry={handleSend} />}
              contentContainerStyle={{ paddingTop: 12, paddingBottom: 16 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              ListFooterComponent={
                isLoading && !messages.some((message) => message.status === 'streaming') ? (
                  <BubblesTypingIndicator />
                ) : null
              }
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
            {confirmation && !isLoading && dismissedAiMessageId !== lastMessage?.id ? (
              <BubblesConfirmationActions
                key={lastMessage.id}
                confirmation={confirmation}
                disabled={isLoading}
                onReply={handleSend}
                onClose={handleQuestionClose}
              />
            ) : showAddonsCard && !isLoading && !confirmation ? (
              <BubblesAddonsCard
                key={lastMessage.id}
                onClose={handleQuestionClose}
                onSubmit={handleQuestionSubmit}
              />
            ) : showQuestionCard && !confirmation ? (
              <BubblesQuestionCard
                role={role}
                steps={customSteps}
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
                onSendVoiceMessage={handleSendVoiceMessage}
                onToggleSuggestions={() => setShowSuggestions((prev) => !prev)}
                showSuggestions={showSuggestions}
                isLoading={isLoading}
                placeholder={
                  showQuestionCard ? t('Or reply directly...') : t('Type your message...')
                }
                inputRef={inputRef}
              />
            </View>
          </View>
        )}
      </KeyboardAvoidingView>

      {/* History Sheet (accessible from Bell, "See All", and More Menu) */}
      <BubblesHistorySheet
        visible={showHistory}
        onClose={() => setShowHistory(false)}
        onSelectPrompt={isViewingHub ? handleStartNewChat : handleSend}
        role={role}
      />
    </SafeAreaView>
  );
}
