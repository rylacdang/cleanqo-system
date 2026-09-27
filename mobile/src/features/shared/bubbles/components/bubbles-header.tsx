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
  title = 'Bubbles AI Assistant',
  onBack,
  onReset,
  onOpenHistory,
}: BubblesHeaderProps) {
  const handleMoreOptions = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Start New Conversation', 'History & Quick Guides'],
          destructiveButtonIndex: 1,
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) onReset();
          if (buttonIndex === 2 && onOpenHistory) onOpenHistory();
        },
      );
    } else {
      Alert.alert('Chat Options', 'Choose an action for this session:', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'History & Guides', onPress: onOpenHistory },
        { text: 'New Chat', style: 'destructive', onPress: onReset },
      ]);
    }
  };

  return (
    <View className="flex-row items-center justify-between px-5 py-3 bg-transparent">
      {/* Left: Circular Back Button */}
      <TouchableOpacity
        onPress={onBack}
        activeOpacity={0.7}
        className="h-11 w-11 items-center justify-center rounded-full bg-white shadow-xs border border-slate-100"
      >
        <Feather name="chevron-left" size={20} color="#0F172A" />
      </TouchableOpacity>

      {/* Center Title */}
      <View className="items-center px-4">
        <Text className="text-sm font-bold text-slate-900 tracking-tight" numberOfLines={1}>
          {title}
        </Text>
      </View>

      {/* Right: Circular More Menu (•••) */}
      <TouchableOpacity
        onPress={handleMoreOptions}
        activeOpacity={0.7}
        className="h-11 w-11 items-center justify-center rounded-full bg-white shadow-xs border border-slate-100"
      >
        <Feather name="more-horizontal" size={20} color="#0F172A" />
      </TouchableOpacity>
    </View>
  );
});
