import { themeColor, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React from 'react';
import { ActionSheetIOS, Alert, Platform, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';

interface BubblesHeaderProps {
  title?: string;
  onBack: () => void;
  onReset: () => void;
  onOpenHistory?: () => void;
}

export const BubblesHeader = React.memo(function BubblesHeader({
  title,
  onBack,
  onReset,
  onOpenHistory,
}: BubblesHeaderProps) {
  useTheme();
  const { t } = useTranslation();
  const handleMoreOptions = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [t('Cancel'), t('Start New Conversation'), t('History')],
          destructiveButtonIndex: 1,
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) onReset();
          if (buttonIndex === 2 && onOpenHistory) onOpenHistory();
        },
      );
    } else {
      Alert.alert(t('Chat Options'), t('Choose an action for this session:'), [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('History'), onPress: onOpenHistory },
        { text: t('New Chat'), style: 'destructive', onPress: onReset },
      ]);
    }
  };

  return (
    <View className="flex-row items-center justify-between px-5 py-3 bg-transparent">
      {/* Left: Circular Back Button */}
      <TouchableOpacity
        onPress={onBack}
        activeOpacity={0.7}
        className="h-11 w-11 items-center justify-center rounded-full bg-white shadow-xs border border-slate-100 dark:bg-slate-900 dark:border-slate-800"
      >
        <Feather name="chevron-left" size={20} color={themeColor('#0F172A')} />
      </TouchableOpacity>

      {/* Center Title */}
      <View className="items-center px-4">
        <Text
          className="text-sm font-bold text-slate-900 tracking-tight dark:text-slate-100"
          numberOfLines={1}
        >
          {title ?? t('Bubbles AI Assistant')}
        </Text>
      </View>

      {/* Right: Circular More Menu (•••) */}
      <TouchableOpacity
        onPress={handleMoreOptions}
        activeOpacity={0.7}
        className="h-11 w-11 items-center justify-center rounded-full bg-white shadow-xs border border-slate-100 dark:bg-slate-900 dark:border-slate-800"
      >
        <Feather name="more-horizontal" size={20} color={themeColor('#0F172A')} />
      </TouchableOpacity>
    </View>
  );
});
