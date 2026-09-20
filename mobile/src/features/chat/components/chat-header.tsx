import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { ChatUser } from '@/types/chat';

interface ChatHeaderProps {
  participant: ChatUser | null;
  isConnected?: boolean;
  onBack: () => void;
}

export const ChatHeader = React.memo(function ChatHeader({
  participant,
  isConnected = false,
  onBack,
}: ChatHeaderProps) {
  const initials = participant?.name
    ? participant.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  const roleLabel =
    participant?.role === 'staff'
      ? 'Staff Member'
      : participant?.role === 'admin'
        ? 'Store Admin'
        : 'Client';

  return (
    <View className="flex-row items-center justify-between border-b border-slate-100 bg-white px-5 py-3">
      <View className="flex-row items-center flex-1">
        {/* Back Button */}
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          className="h-10 w-10 items-center justify-center rounded-full bg-slate-50 border border-slate-200 mr-3"
        >
          <Feather name="arrow-left" size={18} color="#0F172A" />
        </TouchableOpacity>

        {/* Participant Avatar */}
        <View className="relative">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-primary/10 border border-primary/20">
            <Text className="text-xs font-black text-primary">{initials}</Text>
          </View>
          <View
            className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${
              isConnected ? 'bg-emerald-500' : 'bg-slate-300'
            }`}
          />
        </View>

        {/* Name & Role */}
        <View className="ml-3 flex-1">
          <Text className="text-sm font-black text-slate-900 tracking-tight" numberOfLines={1}>
            {participant?.name || 'Cleanqo Chat'}
          </Text>
          <View className="flex-row items-center mt-0.5">
            <View className="rounded-full bg-slate-100 px-2 py-0.5 self-start">
              <Text className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                {roleLabel}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
});
