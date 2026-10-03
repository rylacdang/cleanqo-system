import { useTranslation } from '@/localization';
import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { CUSTOMER_WELCOME_CARDS, STAFF_WELCOME_CARDS } from './bubbles-welcome-view';

interface BubblesSuggestionChipsProps {
  role: 'customer' | 'staff';
  onSelectPrompt: (prompt: string) => void;
  disabled?: boolean;
}

export const BubblesSuggestionChips = React.memo(function BubblesSuggestionChips({
  role,
  onSelectPrompt,
  disabled = false,
}: BubblesSuggestionChipsProps) {
  const { t } = useTranslation();
  const suggestions = role === 'staff' ? STAFF_WELCOME_CARDS : CUSTOMER_WELCOME_CARDS;

  return (
    <View className="py-1.5">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
      >
        {/* Quick Action Wizard Chip */}
        <TouchableOpacity
          disabled={disabled}
          onPress={() => onSelectPrompt('Create a booking')}
          activeOpacity={0.75}
          className="flex-row items-center rounded-full border border-[#01B5E5]/40 bg-[#E0F7FC] px-3.5 py-1.5 shadow-2xs"
        >
          <Feather name="zap" size={12} color="#01B5E5" style={{ marginRight: 6 }} />
          <Text className="text-xs font-bold text-[#01B5E5]">
            {role === 'staff' ? t('🫧 Walk-in Intake') : t('🫧 Book Laundry')}
          </Text>
        </TouchableOpacity>
        {suggestions.map((item) => (
          <TouchableOpacity
            key={item.id}
            disabled={disabled}
            onPress={() => onSelectPrompt(item.prompt)}
            activeOpacity={0.75}
            className="flex-row items-center rounded-full border border-slate-200/90 bg-white/95 px-3.5 py-1.5 shadow-2xs"
          >
            {item.iconName ? (
              <Feather
                name={item.iconName as any}
                size={12}
                color="#01B5E5"
                style={{ marginRight: 6 }}
              />
            ) : null}
            <Text className="text-xs font-semibold text-slate-700">{item.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
});
