import { themeKeyboardAppearance, themeStyle, themeBarStyle, themeColor, useTheme } from '@/theme';
import { localizeSystemError, useTranslation } from '@/localization';
import React, { useCallback, useMemo, useState } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useShallow } from 'zustand/react/shallow';
import { InboxSkeleton } from '@/components/ui/skeleton';
import { useInboxChannel } from '@/hooks/use-inbox-channel';
import { useScreenFocusEffect } from '@/hooks/use-screen-focus-effect';
import { useChatStore } from '@/store/use-chat-store';

export default function CustomerMessagesScreen() {
  useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { conversations, loadConversations, lastFetchedAt, error } = useChatStore(
    useShallow((state) => ({
      conversations: state.conversations,
      loadConversations: state.loadConversations,
      lastFetchedAt: state.lastFetchedAt,
      error: state.error,
    })),
  );

  useInboxChannel('customer');

  useScreenFocusEffect(
    useCallback(() => {
      loadConversations('customer').catch(() => undefined);
    }, [loadConversations]),
  );

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await loadConversations('customer', { force: true });
    } finally {
      setIsRefreshing(false);
    }
  }, [loadConversations]);

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase();
    return conversations.filter(
      (conversation) =>
        !query ||
        conversation.other_user?.name.toLowerCase().includes(query) ||
        conversation.latest_message?.body?.toLowerCase().includes(query),
    );
  }, [conversations, search]);

  const isInitialLoading =
    lastFetchedAt.customer === undefined && conversations.length === 0 && !error;

  return (
    <View className="flex-1 bg-[#F8FAFC] dark:bg-[#020617]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={themeBarStyle('dark-content')} />

      <View className="flex-row items-center justify-between px-5 pt-2 pb-2">
        <TouchableOpacity
          accessibilityLabel={t('Go back')}
          accessibilityRole="button"
          onPress={() => router.back()}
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
        data={filteredConversations}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: Math.max(16, insets.bottom) }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={themeColor('#01B5E5')}
            colors={['#01B5E5']}
            progressBackgroundColor={themeColor('#FFFFFF', 'background')}
          />
        }
        ListHeaderComponent={
          <View className="mx-5 my-2 flex-row items-center rounded-full border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900">
            <Feather name="search" size={16} color={themeColor('#94A3B8')} />
            <TextInput
              keyboardAppearance={themeKeyboardAppearance()}
              accessibilityLabel={t('Search')}
              placeholder={t('Search')}
              placeholderTextColor={themeColor('#94A3B8')}
              value={search}
              onChangeText={setSearch}
              className="ml-2 flex-1 text-[15px] text-slate-900 dark:text-slate-100"
              style={{ padding: 0 }}
            />
          </View>
        }
        renderItem={({ item }) => {
          const name = item.other_user?.name || t('User');
          const initials = name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0])
            .join('')
            .toUpperCase();
          const isUnread = item.unread_count > 0;

          return (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() =>
                router.push({ pathname: '/(customer)/chat/[id]', params: { id: String(item.id) } })
              }
              activeOpacity={0.6}
              className="flex-row items-center px-5 py-2.5"
            >
              <View className="h-14 w-14 items-center justify-center rounded-full border border-primary/20 bg-primary/10">
                <Text className="text-lg font-extrabold text-primary">{initials}</Text>
              </View>
              <View className="ml-3 flex-1">
                <Text
                  numberOfLines={1}
                  className="text-[15px] text-slate-900 dark:text-slate-100"
                  style={{ fontWeight: isUnread ? '700' : '400' }}
                >
                  {name}
                </Text>
                <Text
                  numberOfLines={1}
                  className="mt-0.5 text-[14px]"
                  style={themeStyle({
                    color: isUnread ? '#0F172A' : '#64748B',
                    fontWeight: isUnread ? '600' : '400',
                  })}
                >
                  {item.latest_message?.body ||
                    (item.latest_message?.attachment
                      ? t(
                          item.latest_message.attachment.type === 'audio'
                            ? 'Voice message'
                            : item.latest_message.attachment.type === 'image'
                              ? 'Sent a photo'
                              : 'Sent a file',
                        )
                      : t('Say hello to start chatting'))}
                </Text>
              </View>
              {isUnread ? <View className="ml-2 h-2.5 w-2.5 rounded-full bg-primary" /> : null}
            </TouchableOpacity>
          );
        }}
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
              <Feather name="message-circle" size={32} color={themeColor('#01B5E5')} />
              <Text className="mt-4 text-[17px] font-bold text-slate-900 dark:text-slate-100">
                {search.trim() ? t('No conversations match your search.') : t('No chats yet')}
              </Text>
            </View>
          )
        }
      />
    </View>
  );
}
