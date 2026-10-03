import { useTranslation } from '@/localization';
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
  const { t } = useTranslation();
  const initials = participant?.name
    ? participant.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <View className="flex-row items-center bg-[#F8FAFC] px-4 pb-2 pt-2">
      <TouchableOpacity
        onPress={onBack}
        activeOpacity={0.7}
        className="h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white"
      >
        <Feather name="arrow-left" size={20} color="#0F172A" />
      </TouchableOpacity>

      <View className="relative ml-2">
        <View className="h-12 w-12 items-center justify-center rounded-full border border-primary/20 bg-primary/10">
          <Text className="text-sm font-black text-primary">{initials}</Text>
        </View>
        <View
          className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white"
          style={{ backgroundColor: isConnected ? '#10B981' : '#CBD5E1' }}
        />
      </View>

      <View className="ml-2.5 flex-1 justify-center">
        <Text className="text-[17px] font-bold leading-5 text-slate-900" numberOfLines={1}>
          {participant?.name || t('CleanQo Chat')}
        </Text>
        <Text className="mt-0.5 text-[12px] leading-4 text-slate-500" numberOfLines={1}>
          {isConnected ? t('Active now') : t('Away')}
        </Text>
      </View>

      <View className="flex-row items-center gap-2">
        <TouchableOpacity
          activeOpacity={0.7}
          className="h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white"
        >
          <Feather name="phone" size={18} color="#0F172A" />
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.7}
          className="h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white"
        >
          <Feather name="info" size={18} color="#0F172A" />
        </TouchableOpacity>
      </View>
    </View>
  );
});
