import { themeStyle, themeColor, themeBarStyle, useTheme } from '@/theme';
import { t, useTranslation } from '@/localization';
import { getLocale } from '@/store/use-language-store';
import React, { useEffect, useRef, useCallback, useMemo, useState } from 'react';
import {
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
import { ChatHeader, ChatBubble, ChatInputBar, TypingIndicator } from '@/features/shared/chat';
import { Button } from '@/components/ui/button';
import { ChatSkeleton } from '@/components/ui/skeleton';
import { selectLatestBookingReference, useChatStore } from '@/store/use-chat-store';
import { useChatChannel } from '@/hooks/use-chat-channel';
import { useChatReadReceipts } from '@/hooks/use-chat-read-receipts';
import { useChatTyping } from '@/hooks/use-chat-typing';
import { useAuthStore } from '@/store/use-auth-store';
import { ChatMessage, ChatUploadAttachment } from '@/types/chat';
import { chatService } from '@/services/chat';
import { bookingService } from '@/services/booking';
import { toast } from '@/components/ui/sonner';
import { scheduleAfterPaint } from '@/utils/schedule-after-paint';

function formatDayDivider(dateString?: string | null): string {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();
  if (isToday) return t('Today');
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear();
  if (isYesterday) return t('Yesterday');
  return d.toLocaleDateString(getLocale(), { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function StaffChatDetailScreen() {
  useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const isOpeningBooking = useRef(false);
  const insets = useSafeAreaInsets();
  // `id` is either a conversation id, or 'new' with a `peerId` when entering
  // a chat instantly before the conversation exists server-side.
  const { id, peerId } = useLocalSearchParams<{ id: string; peerId?: string }>();
  const isPending = id === 'new';
  const pendingAdmin = isPending && peerId === 'admin';
  const pendingPeer = Number(peerId);
  const invalidPeer =
    isPending && !pendingAdmin && (!Number.isFinite(pendingPeer) || pendingPeer <= 0);
  const conversationId = Number(id);

  const flatListRef =
    useRef<FlatList<{ msg: ChatMessage; isLastInGroup: boolean; showDivider: boolean }>>(null);
  const listDimensions = useRef({ contentHeight: 0, viewportHeight: 0 });
  const currentUser = useAuthStore((s) => s.user);
  const [kbHeight, setKbHeight] = useState(0);
  const [resolveFailed, setResolveFailed] = useState(false);
  const resolveError = invalidPeer || resolveFailed;

  const {
    activeConversation,
    messages,
    isLoading,
    isRefreshing,
    isSending,
    error,
    loadConversation,
    ensureConversation,
    sendMessage,
    clearActiveConversation,
  } = useChatStore();

  useChatReadReceipts('staff', Number.isFinite(conversationId) ? conversationId : null);

  const { isConnected } = useChatChannel(Number.isFinite(conversationId) ? conversationId : null);
  const { isTyping, updateTyping, stopTyping } = useChatTyping(
    Number.isFinite(conversationId) ? conversationId : null,
    currentUser?.id,
    activeConversation?.other_user?.id,
  );

  useEffect(() => {
    let isMounted = true;
    const cancelLoad = scheduleAfterPaint(() => {
      if (isPending) {
        if (invalidPeer) return;
        const resolveConversation = async () => {
          let resolvedPeer = pendingPeer;
          if (pendingAdmin) {
            const admins = await chatService.getStoreAdmins();
            if (!isMounted) return;
            if (!admins.length) throw new Error(t('No store administrator is available.'));
            resolvedPeer = admins[0].id;
          }
          const conversation = await ensureConversation('staff', resolvedPeer);
          if (isMounted) router.replace(`/(staff)/chat/${conversation.id}` as any);
        };
        void resolveConversation().catch(() => {
          if (isMounted) setResolveFailed(true);
        });
      } else if (conversationId && Number.isFinite(conversationId)) {
        loadConversation('staff', conversationId).catch(() => undefined);
      }
    });

    return () => {
      isMounted = false;
      cancelLoad();
      clearActiveConversation();
    };
  }, [
    isPending,
    pendingAdmin,
    invalidPeer,
    pendingPeer,
    conversationId,
    loadConversation,
    ensureConversation,
    clearActiveConversation,
    router,
    ,
    t,
  ]);

  const scrollToBottom = useCallback((animated = true) => {
    requestAnimationFrame(() => {
      const { contentHeight, viewportHeight } = listDimensions.current;
      flatListRef.current?.scrollToOffset({
        offset: Math.max(0, contentHeight - viewportHeight),
        animated,
      });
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
    async (body: string, attachment?: ChatUploadAttachment) => {
      // No-op while a pending conversation is still resolving.
      if (!Number.isFinite(conversationId)) return;
      await sendMessage('staff', conversationId, {
        body: body || undefined,
        attachmentUri: attachment?.uri,
        attachmentName: attachment?.name,
        attachmentMimeType: attachment?.mimeType,
        attachmentFile: attachment?.file,
      });
      scrollToBottom(true);
    },
    [conversationId, sendMessage, scrollToBottom],
  );

  const handleOpenBooking = useCallback(
    async (code: string) => {
      if (isOpeningBooking.current) return;

      isOpeningBooking.current = true;
      try {
        const booking = await bookingService.getStaffBookingByCode(code);
        router.push({ pathname: '/(staff)/booking/[id]', params: { id: String(booking.id) } });
      } catch {
        toast.error(t('Could not open booking'), {
          description: t('The booking is unavailable or you do not have access to it.'),
        });
      } finally {
        isOpeningBooking.current = false;
      }
    },
    [router, t],
  );

  const latestBookingReference = useChatStore(selectLatestBookingReference);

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

  if (resolveError) {
    return (
      <View
        className="flex-1 items-center justify-center bg-[#F8FAFC] px-6 dark:bg-[#020617]"
        style={{ paddingTop: insets.top }}
      >
        <View className="h-16 w-16 items-center justify-center rounded-3xl border border-rose-200 bg-rose-50 dark:border-rose-800 dark:bg-rose-950">
          <Feather name="alert-circle" size={32} color={themeColor('#E11D48')} />
        </View>
        <Text className="mt-4 text-xl font-black text-slate-900 dark:text-slate-100">
          {t('Could Not Open Chat')}
        </Text>
        <Text className="mt-1 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
          {t('The conversation could not be started. Please check your connection and try again.')}
        </Text>
        <Button
          label={t('Go back')}
          variant="outline"
          size="md"
          className="mt-6"
          onPress={() => router.back()}
        />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#F8FAFC] dark:bg-[#020617]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={themeBarStyle('dark-content')} />

      <ChatHeader
        participant={activeConversation?.other_user || null}
        isConnected={isConnected}
        onBack={() => router.back()}
        bookingReference={activeConversation?.id === conversationId ? latestBookingReference : null}
        onBookingPress={
          latestBookingReference ? () => handleOpenBooking(latestBookingReference) : undefined
        }
      />

      {/* iOS uses KAV padding; Android uses manual kbHeight spacer above
          so the input docks above the keyboard even in Expo Go. */}
      <KeyboardAvoidingView
        className="flex-1"
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <View style={{ flex: 1, overflow: 'hidden' }}>
          {isPending ||
          (!error && activeConversation?.id !== conversationId) ||
          ((isLoading || isRefreshing) && messages.length === 0) ? (
            <ChatSkeleton />
          ) : (
            <FlatList
              ref={flatListRef}
              data={grouped}
              keyExtractor={(item) => String(item.msg.id)}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="none"
              automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
              showsVerticalScrollIndicator={false}
              onContentSizeChange={(_, height) => {
                listDimensions.current.contentHeight = height;
                scrollToBottom(false);
              }}
              onLayout={(event) => {
                listDimensions.current.viewportHeight = event.nativeEvent.layout.height;
                scrollToBottom(false);
              }}
              contentContainerStyle={themeStyle({
                paddingVertical: 12,
                flexGrow: 1,
                justifyContent: messages.length === 0 && !isTyping ? 'center' : 'flex-end',
                backgroundColor: '#F8FAFC',
              })}
              renderItem={({ item }) => (
                <>
                  {item.showDivider ? (
                    <View className="items-center py-2">
                      <Text className="text-[11px] font-medium text-slate-400 dark:text-slate-400">
                        {formatDayDivider(item.msg.created_at)}
                      </Text>
                    </View>
                  ) : null}
                  <ChatBubble
                    message={item.msg}
                    isMine={item.msg.sender.id === currentUser?.id}
                    isLastInGroup={item.isLastInGroup}
                    showAvatar={item.isLastInGroup}
                    showTime={item.isLastInGroup}
                  />
                </>
              )}
              ListFooterComponent={
                isTyping ? (
                  <TypingIndicator participant={activeConversation?.other_user || null} />
                ) : null
              }
              ListEmptyComponent={
                !isLoading && !isTyping ? (
                  <View className="items-center justify-center px-8">
                    <View className="h-20 w-20 items-center justify-center rounded-full border border-primary/20 bg-primary/10">
                      <Feather name="message-circle" size={30} color={themeColor('#01B5E5')} />
                    </View>
                    <Text className="mt-4 text-[16px] font-bold text-slate-900 dark:text-slate-100">
                      {t("You're connected")}
                    </Text>
                    <Text className="mt-1 text-center text-[13px] leading-5 text-slate-500 dark:text-slate-400">
                      {t('Say hello to start chatting with this customer.')}
                    </Text>
                  </View>
                ) : null
              }
            />
          )}
        </View>

        <View
          style={themeStyle(Platform.OS === 'android' ? { paddingBottom: kbHeight } : undefined)}
        >
          <ChatInputBar
            onSendMessage={handleSendMessage}
            isSending={isSending}
            onTypingChange={updateTyping}
            onStopTyping={stopTyping}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
