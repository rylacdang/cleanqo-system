import { themeColor, themeStyle, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React from 'react';
import { Linking, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { ChatUser } from '@/types/chat';
import { toast } from '@/components/ui/sonner';

interface ChatHeaderProps {
  participant: ChatUser | null;
  isConnected?: boolean;
  onBack: () => void;
  bookingReference?: string | null;
  onBookingPress?: () => void;
  onDismissBooking?: () => void;
}

export const ChatHeader = React.memo(function ChatHeader({
  participant,
  isConnected = false,
  onBack,
  bookingReference,
  onBookingPress,
  onDismissBooking,
}: ChatHeaderProps) {
  useTheme();
  const { t } = useTranslation();
  const phone = participant?.phone?.trim();
  const handleCall = () => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`).catch(() => {
      toast.info(t('Unable to open phone app'), {
        description: t('Please call {value1} manually.', { value1: phone }),
      });
    });
  };
  const initials = participant?.name
    ? participant.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <>
      <View className="flex-row items-center bg-[#F8FAFC] px-4 pb-2 pt-2 dark:bg-[#020617]">
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          className="h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
        >
          <Feather name="arrow-left" size={20} color={themeColor('#0F172A')} />
        </TouchableOpacity>

        <View className="relative ml-2">
          <View className="h-12 w-12 items-center justify-center rounded-full border border-primary/20 bg-primary/10">
            <Text className="text-sm font-black text-primary">{initials}</Text>
          </View>
          <View
            className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white"
            style={themeStyle({ backgroundColor: isConnected ? '#10B981' : '#CBD5E1' })}
          />
        </View>

        <View className="ml-2.5 flex-1 justify-center">
          <Text
            className="text-[17px] font-bold leading-5 text-slate-900 dark:text-slate-100"
            numberOfLines={1}
          >
            {participant?.name || t('CleanQo Chat')}
          </Text>
          <Text
            className="mt-0.5 text-[12px] leading-4 text-slate-500 dark:text-slate-400"
            numberOfLines={1}
          >
            {isConnected ? t('Active now') : t('Away')}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            onPress={handleCall}
            disabled={!phone}
            accessibilityRole="button"
            accessibilityLabel={phone ? t('Call') : t('No phone number provided')}
            accessibilityState={{ disabled: !phone }}
            style={{ opacity: phone ? 1 : 0.4 }}
            activeOpacity={0.7}
            className="h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
          >
            <Feather name="phone" size={18} color={themeColor('#0F172A')} />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.7}
            className="h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
          >
            <Feather name="info" size={18} color={themeColor('#0F172A')} />
          </TouchableOpacity>
        </View>
      </View>

      {bookingReference ? (
        <View className="mx-4 mb-2 flex-row items-center rounded-xl border border-primary/15 bg-white px-3 dark:bg-slate-900">
          <TouchableOpacity
            accessibilityRole={onBookingPress ? 'link' : undefined}
            accessibilityLabel={t('Open booking {value1}', { value1: bookingReference })}
            disabled={!onBookingPress}
            onPress={onBookingPress}
            activeOpacity={0.7}
            className="min-w-0 flex-1 flex-row items-center gap-2.5 py-2.5"
          >
            <Feather name="package" size={17} color={themeColor('#01B5E5')} />
            <View className="min-w-0 flex-1">
              <Text className="text-[10px] font-medium text-slate-400 dark:text-slate-400">
                {t('Regarding this booking')}
              </Text>
              <Text
                className="mt-0.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                numberOfLines={1}
              >
                {bookingReference}
              </Text>
            </View>
            {onBookingPress ? (
              <Feather name="arrow-up-right" size={16} color={themeColor('#01B5E5')} />
            ) : null}
          </TouchableOpacity>
          {onDismissBooking ? (
            <TouchableOpacity
              accessibilityLabel={t('Remove booking reference')}
              accessibilityRole="button"
              onPress={onDismissBooking}
              className="ml-2 h-11 w-9 items-center justify-center"
            >
              <Feather name="x" size={16} color={themeColor('#94A3B8')} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </>
  );
});
