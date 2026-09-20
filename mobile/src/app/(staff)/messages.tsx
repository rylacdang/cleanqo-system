import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useChatStore } from '@/store/use-chat-store';
import { chatService } from '@/services/chat';
import { toast } from '@/components/ui/sonner';
import { Conversation } from '@/types/chat';

function getInitials(name?: string | null): string {
  if (!name) return 'U';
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
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isToday) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  if (isYesterday) {
    return 'Yesterday';
  }

  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export default function StaffMessagesScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [isStartingAdminChat, setIsStartingAdminChat] = useState(false);

  const { conversations, unreadCount, isLoading, loadConversations } = useChatStore();

  useEffect(() => {
    loadConversations('staff').catch(() => undefined);
  }, [loadConversations]);

  const handleRefresh = useCallback(() => {
    loadConversations('staff').catch(() => undefined);
  }, [loadConversations]);

  // Quick Action: Chat with Store Admin
  const handleChatWithAdmin = useCallback(async () => {
    setIsStartingAdminChat(true);
    try {
      const admins = await chatService.getStoreAdmins();
      if (!admins || admins.length === 0) {
        toast.info('No Admin Found', {
          description: 'No store administrator account is currently available.',
        });
        return;
      }

      // Check if conversation already exists with first admin
      const admin = admins[0];
      const existing = conversations.find((c) => c.other_user?.id === admin.id);

      if (existing) {
        router.push(`/(staff)/chat/${existing.id}` as any);
        return;
      }

      // Start or retrieve conversation
      const conversation = await chatService.startStaffConversation(admin.id);
      router.push(`/(staff)/chat/${conversation.id}` as any);
    } catch {
      toast.error('Could not open chat', {
        description: 'Unable to start conversation with store administration.',
      });
    } finally {
      setIsStartingAdminChat(false);
    }
  }, [conversations, router]);

  // Filter conversations by participant name or message body
  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const q = searchQuery.toLowerCase().trim();
    return conversations.filter(
      (c) =>
        c.other_user?.name?.toLowerCase().includes(q) ||
        c.latest_message?.body?.toLowerCase().includes(q),
    );
  }, [conversations, searchQuery]);

  const renderItem = useCallback(
    ({ item }: { item: Conversation }) => {
      const otherUser = item.other_user;
      const isAdmin = otherUser?.role === 'admin';
      const initials = getInitials(otherUser?.name);
      const timeText = formatChatTime(item.last_message_at || item.latest_message?.created_at);
      const isUnread = item.unread_count > 0;

      return (
        <TouchableOpacity
          onPress={() => router.push(`/(staff)/chat/${item.id}` as any)}
          activeOpacity={0.7}
          className="flex-row items-center px-4 py-3.5 bg-white border-b border-slate-100"
        >
          {/* Avatar */}
          <View
            className={`w-12 h-12 rounded-full items-center justify-center mr-3.5 ${
              isAdmin
                ? 'bg-[#01B5E5]/15 border border-[#01B5E5]/30'
                : 'bg-slate-100 border border-slate-200'
            }`}
          >
            <Text className={`text-sm font-bold ${isAdmin ? 'text-[#01B5E5]' : 'text-slate-700'}`}>
              {initials}
            </Text>
          </View>

          {/* Conversation info */}
          <View className="flex-1 mr-2">
            <View className="flex-row items-center justify-between mb-1">
              <View className="flex-row items-center gap-1.5 flex-1 mr-2">
                <Text
                  className={`text-base text-slate-900 ${isUnread ? 'font-bold' : 'font-semibold'}`}
                  numberOfLines={1}
                >
                  {otherUser?.name || 'User'}
                </Text>
                {isAdmin ? (
                  <View className="bg-sky-100 px-1.5 py-0.5 rounded">
                    <Text className="text-[10px] font-bold text-[#01B5E5]">Admin</Text>
                  </View>
                ) : (
                  <View className="bg-slate-100 px-1.5 py-0.5 rounded">
                    <Text className="text-[10px] font-semibold text-slate-500">Customer</Text>
                  </View>
                )}
              </View>
              <Text className="text-[11px] text-slate-400 font-medium">{timeText}</Text>
            </View>

            <View className="flex-row items-center justify-between">
              <Text
                className={`text-xs flex-1 mr-2 ${
                  isUnread ? 'font-bold text-slate-900' : 'font-normal text-slate-500'
                }`}
                numberOfLines={1}
              >
                {item.latest_message?.attachment && !item.latest_message?.body
                  ? '📷 Photo attachment'
                  : item.latest_message?.body || 'No messages yet'}
              </Text>

              {isUnread ? (
                <View className="bg-[#01B5E5] px-2 py-0.5 rounded-full items-center justify-center min-w-[20px]">
                  <Text className="text-[10px] font-bold text-white">
                    {item.unread_count > 99 ? '99+' : item.unread_count}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </TouchableOpacity>
      );
    },
    [router],
  );

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC]" edges={['top']}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 bg-white border-b border-slate-100">
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            onPress={() => router.back()}
            activeOpacity={0.7}
            className="w-9 h-9 items-center justify-center rounded-full bg-slate-100"
          >
            <Feather name="arrow-left" size={20} color="#0f172a" />
          </TouchableOpacity>
          <View>
            <Text className="text-xl font-bold text-slate-900">Messages</Text>
            <Text className="text-xs text-slate-500">
              {conversations.length} conversation{conversations.length === 1 ? '' : 's'}
            </Text>
          </View>
        </View>

        {unreadCount > 0 ? (
          <View className="bg-[#01B5E5]/10 border border-[#01B5E5]/20 px-2.5 py-1 rounded-full">
            <Text className="text-xs font-bold text-[#01B5E5]">{unreadCount} unread</Text>
          </View>
        ) : null}
      </View>

      {/* Direct Contact Admin Card */}
      <View className="p-4">
        <View className="bg-sky-50 border border-sky-100 rounded-2xl p-4 flex-row items-center justify-between">
          <View className="flex-row items-center gap-3 flex-1 mr-3">
            <View className="w-10 h-10 rounded-full bg-[#01B5E5]/15 items-center justify-center">
              <Feather name="shield" size={20} color="#01B5E5" />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-slate-900">Store Administration</Text>
              <Text className="text-xs text-slate-500" numberOfLines={1}>
                Direct chat with store manager / admin
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleChatWithAdmin}
            disabled={isStartingAdminChat}
            activeOpacity={0.8}
            className="bg-[#01B5E5] px-3.5 py-2 rounded-xl flex-row items-center gap-1.5"
          >
            {isStartingAdminChat ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Feather name="message-circle" size={14} color="#ffffff" />
                <Text className="text-xs font-bold text-white">Chat Admin</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Input */}
      <View className="px-4 pb-2">
        <View className="flex-row items-center bg-white border border-slate-200 rounded-xl px-3 py-2">
          <Feather name="search" size={16} color="#94a3b8" />
          <TextInput
            placeholder="Search conversations..."
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            className="flex-1 ml-2 text-sm text-slate-900 py-0"
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Feather name="x" size={16} color="#94a3b8" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Conversation List */}
      <FlatList
        data={filteredConversations}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={handleRefresh}
            tintColor="#01B5E5"
            colors={['#01B5E5']}
          />
        }
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center py-16 px-6">
            <View className="w-16 h-16 rounded-full bg-slate-100 items-center justify-center mb-3">
              <Feather name="message-square" size={28} color="#94a3b8" />
            </View>
            <Text className="text-base font-bold text-slate-800 mb-1">No messages yet</Text>
            <Text className="text-xs text-slate-500 text-center leading-relaxed">
              {searchQuery.trim()
                ? 'No conversations match your search query.'
                : 'Conversations with the store admin and customer bookings will appear here.'}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}
