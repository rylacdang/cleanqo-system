import { themeKeyboardAppearance, themeStyle, themeBarStyle, themeColor, useTheme } from '@/theme';
import { t, useTranslation, localizeSystemError } from '@/localization';
import { getLocale } from '@/store/use-language-store';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  FlatList,
  RefreshControl,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useScreenFocusEffect } from '@/hooks/use-screen-focus-effect';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useChatStore } from '@/store/use-chat-store';
import { useInboxChannel } from '@/hooks/use-inbox-channel';
import { chatService } from '@/services/chat';
import { InboxSkeleton, Skeleton, SkeletonCircle } from '@/components/ui/skeleton';
import { Conversation } from '@/types/chat';
import { DeferredScreen } from '@/components/navigation/deferred-screen';
import { MessagesLoadingScreen } from '@/features/staff/messages/components/messages-loading-screen';

function getInitials(name?: string | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function formatChatTime(dateString?: string | null): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return t('Now');
  if (diffMin < 60) return `${diffMin}m`;

  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  if (isToday) {
    return date.toLocaleTimeString(getLocale(), { hour: 'numeric', minute: '2-digit' });
  }

  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h`;

  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 7) return `${diffDays}d`;

  return date.toLocaleDateString(getLocale(), { month: 'short', day: 'numeric' });
}

function Avatar({
  name,
  size = 56,
  online = false,
}: {
  name?: string | null;
  size?: number;
  online?: boolean;
}) {
  useTheme();
  return (
    <View className="relative" style={{ width: size, height: size }}>
      <View
        className="items-center justify-center rounded-full border border-primary/20 bg-primary/10"
        style={{ width: size, height: size }}
      >
        <Text style={themeStyle({ fontSize: size * 0.32, fontWeight: '800', color: '#01B5E5' })}>
          {getInitials(name)}
        </Text>
      </View>
      {online ? (
        <View
          className="absolute bottom-0 right-0 rounded-full border-[2.5px] border-white bg-emerald-500"
          style={themeStyle({
            width: size * 0.28,
            height: size * 0.28,
            backgroundColor: '#10B981',
          })}
        />
      ) : null}
    </View>
  );
}

export default function StaffMessagesScreen() {
  useTheme();
  const { t } = useTranslation();
  const hasLoadedInbox = useChatStore(
    (state) => state.loadedRole === 'staff' && state.lastFetchedAt.staff !== undefined,
  );
  return (
    <DeferredScreen
      title={t('Messages')}
      initiallyReady={hasLoadedInbox}
      fallback={<MessagesLoadingScreen />}
    >
      <StaffMessagesContent />
    </DeferredScreen>
  );
}

function StaffMessagesContent() {
  useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const { conversations, loadConversations, lastFetchedAt, error } = useChatStore(
    useShallow((state) => ({
      conversations: state.conversations,
      loadConversations: state.loadConversations,
      lastFetchedAt: state.lastFetchedAt,
      error: state.error,
    })),
  );
  const [adminPeerId, setAdminPeerId] = useState<number | null>(null);

  useInboxChannel('staff');

  useScreenFocusEffect(
    useCallback(() => {
      loadConversations('staff').catch(() => undefined);
    }, [loadConversations]),
  );

  // Resolve the store admin id in the background so tapping the admin row
  // navigates instantly instead of waiting on network first.
  useEffect(() => {
    let cancelled = false;
    chatService
      .getStoreAdmins()
      .then((admins) => {
        if (!cancelled && admins && admins.length > 0) {
          setAdminPeerId(admins[0].id);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const hasCache = Boolean(lastFetchedAt['staff'] !== undefined);
  const isInitialLoading = !hasCache && conversations.length === 0 && !error;

  const handleRefresh = useCallback(async () => {
    setIsManualRefreshing(true);
    try {
      await loadConversations('staff', { force: true });
    } finally {
      setIsManualRefreshing(false);
    }
  }, [loadConversations]);

  const handleChatWithAdmin = useCallback(() => {
    // Fast path: admin id already resolved — navigate immediately, the chat
    // screen resolves (or creates) the conversation while showing a skeleton.
    if (adminPeerId !== null) {
      const existing = conversations.find((c) => c.other_user?.id === adminPeerId);
      if (existing) {
        router.push(`/(staff)/chat/${existing.id}` as any);
      } else {
        router.push({
          pathname: '/(staff)/chat/[id]',
          params: { id: 'new', peerId: String(adminPeerId) },
        });
      }
      return;
    }

    router.push({
      pathname: '/(staff)/chat/[id]',
      params: { id: 'new', peerId: 'admin' },
    });
  }, [adminPeerId, conversations, router]);

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const q = searchQuery.toLowerCase().trim();
    return conversations.filter(
      (c) =>
        c.other_user?.name?.toLowerCase().includes(q) ||
        c.latest_message?.body?.toLowerCase().includes(q),
    );
  }, [conversations, searchQuery]);

  const activeNow = useMemo(() => conversations.slice(0, 10), [conversations]);

  const renderActiveItem = useCallback(
    ({ item }: { item: Conversation }) => (
      <TouchableOpacity
        onPress={() => router.push(`/(staff)/chat/${item.id}` as any)}
        activeOpacity={0.7}
        className="mr-3.5 items-center"
        style={{ width: 64 }}
      >
        <Avatar name={item.other_user?.name} size={56} online />
        <Text className="mt-1 text-[11px] text-slate-500 dark:text-slate-400" numberOfLines={1}>
          {item.other_user?.name?.split(' ')[0] || t('User')}
        </Text>
      </TouchableOpacity>
    ),
    [router, t],
  );

  const renderItem = useCallback(
    ({ item }: { item: Conversation }) => {
      const otherUser = item.other_user;
      const timeText = formatChatTime(item.last_message_at || item.latest_message?.created_at);
      const isUnread = item.unread_count > 0;
      const snippet =
        item.latest_message?.attachment && !item.latest_message?.body
          ? t(
              item.latest_message.attachment.type === 'audio'
                ? 'Voice message'
                : item.latest_message.attachment.type === 'image'
                  ? 'Sent a photo'
                  : 'Sent a file',
            )
          : item.latest_message?.body || t('Say hello to start chatting');

      return (
        <TouchableOpacity
          onPress={() => router.push(`/(staff)/chat/${item.id}` as any)}
          activeOpacity={0.6}
          className="flex-row items-center px-5 py-2.5"
        >
          <Avatar name={otherUser?.name} size={56} online={isUnread || Boolean(otherUser)} />

          <View className="ml-3 flex-1">
            <View className="flex-row items-center justify-between">
              <Text
                className="flex-1 text-[15px] text-slate-900 dark:text-slate-100"
                style={{ fontWeight: isUnread ? '700' : '400' }}
                numberOfLines={1}
              >
                {otherUser?.name || t('User')}
              </Text>
              <Text
                className="ml-2 text-[12px]"
                style={themeStyle({
                  color: isUnread ? '#01B5E5' : '#94A3B8',
                  fontWeight: isUnread ? '700' : '400',
                })}
              >
                {timeText}
              </Text>
            </View>

            <View className="mt-0.5 flex-row items-center justify-between">
              <Text
                className="flex-1 text-[14px]"
                style={themeStyle({
                  color: isUnread ? '#0F172A' : '#64748B',
                  fontWeight: isUnread ? '600' : '400',
                })}
                numberOfLines={1}
              >
                {snippet}
              </Text>
              {isUnread ? <View className="ml-2 h-2.5 w-2.5 rounded-full bg-primary" /> : null}
            </View>
          </View>
        </TouchableOpacity>
      );
    },
    [router, t],
  );

  return (
    <View className="flex-1 bg-[#F8FAFC] dark:bg-[#020617]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={themeBarStyle('dark-content')} />

      <View className="flex-row items-center justify-between px-5 pb-2 pt-2">
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.7}
          className="h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
        >
          <Feather name="arrow-left" size={20} color={themeColor('#0F172A')} />
        </TouchableOpacity>
        <View className="items-center">
          <Text className="text-[10px] font-black uppercase tracking-[1.5px] text-slate-400 dark:text-slate-400">
            {t('Inbox')}
          </Text>
          <Text className="text-base font-black tracking-tight text-slate-900 dark:text-slate-100">
            {t('Messages')}
          </Text>
        </View>
        <View className="h-11 w-11" />
      </View>

      <FlatList
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        windowSize={5}
        data={filteredConversations}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: Math.max(16, insets.bottom) }}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isManualRefreshing}
            onRefresh={handleRefresh}
            tintColor={themeColor('#01B5E5')}
            colors={['#01B5E5']}
            progressBackgroundColor={themeColor('#FFFFFF', 'background')}
          />
        }
        ListHeaderComponent={
          <>
            <View className="px-5 py-2">
              <View className="flex-row items-center rounded-full border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900">
                <Feather name="search" size={16} color={themeColor('#94A3B8')} />
                <TextInput
                  keyboardAppearance={themeKeyboardAppearance()}
                  placeholder={t('Search')}
                  placeholderTextColor={themeColor('#94A3B8')}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  className="ml-2 flex-1 text-[15px] text-slate-900 dark:text-slate-100"
                  style={{ padding: 0 }}
                />
                {searchQuery.length > 0 ? (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Feather name="x-circle" size={16} color={themeColor('#94A3B8')} />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            <TouchableOpacity
              onPress={handleChatWithAdmin}
              activeOpacity={0.7}
              className="mx-5 mb-1 flex-row items-center rounded-2xl border border-primary/20 bg-primary/10 p-3"
            >
              <View className="h-11 w-11 items-center justify-center rounded-full bg-primary">
                <Feather name="shield" size={19} color={themeColor('#fff')} />
              </View>
              <View className="ml-3 flex-1">
                <Text className="text-[14px] font-bold text-slate-900 dark:text-slate-100">
                  {t('Store Administration')}
                </Text>
                <Text className="text-[12px] text-slate-500 dark:text-slate-400" numberOfLines={1}>
                  {t('Chat directly with your manager')}
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={themeColor('#01B5E5')} />
            </TouchableOpacity>

            {(isInitialLoading || activeNow.length > 0) && !searchQuery.trim() ? (
              <View className="py-2" style={{ minHeight: 96 }}>
                {isInitialLoading ? (
                  <View className="flex-row px-5 py-1" style={{ overflow: 'hidden' }}>
                    {Array.from({ length: 5 }, (_, index) => (
                      <View key={index} className="mr-3.5 items-center" style={{ width: 64 }}>
                        <SkeletonCircle size={56} />
                        <Skeleton width={44} height={13} style={{ marginTop: 4 }} />
                      </View>
                    ))}
                  </View>
                ) : (
                  <FlatList
                    data={activeNow}
                    keyExtractor={(item) => `active-${item.id}`}
                    renderItem={renderActiveItem}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 4 }}
                    contentInsetAdjustmentBehavior="never"
                    automaticallyAdjustContentInsets={false}
                  />
                )}
              </View>
            ) : null}
          </>
        }
        ListEmptyComponent={
          isInitialLoading ? (
            <InboxSkeleton showSearch={false} />
          ) : error ? (
            <TouchableOpacity
              onPress={() => handleRefresh().catch(() => undefined)}
              accessibilityRole="button"
              className="mx-5 mt-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-800 dark:bg-rose-950"
            >
              <Text className="text-sm font-bold text-rose-700 dark:text-rose-400">
                {localizeSystemError(error)}
              </Text>
              <Text className="mt-1 text-xs font-semibold text-rose-500">{t('Tap to retry')}</Text>
            </TouchableOpacity>
          ) : (
            <View className="flex-1 items-center justify-center px-8 py-16">
              <View className="h-20 w-20 items-center justify-center rounded-full border border-primary/20 bg-primary/10">
                <Feather name="message-circle" size={32} color={themeColor('#01B5E5')} />
              </View>
              <Text className="mt-4 text-[17px] font-bold text-slate-900 dark:text-slate-100">
                {t('No chats yet')}
              </Text>
              <Text className="mt-1 text-center text-[14px] leading-5 text-slate-500 dark:text-slate-400">
                {searchQuery.trim()
                  ? t('No conversations match your search.')
                  : t('Customer chats and admin messages will show up here.')}
              </Text>
            </View>
          )
        }
      />
    </View>
  );
}
