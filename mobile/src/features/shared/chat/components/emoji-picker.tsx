import { themeColor, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import type { TranslationKey } from '@/localization';
import React, { useState } from 'react';
import { FlatList, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import emojiData from 'emojibase-data/en/compact.json';
import emojiMetadata from 'emojibase-data/meta/groups.json';

interface EmojiPickerProps {
  visible: boolean;
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

const EMOJI_CATEGORIES: { title: TranslationKey; groups: string[] }[] = [
  { title: 'Smileys', groups: ['smileys-emotion'] },
  { title: 'Gestures', groups: ['people-body'] },
  { title: 'Animals & nature', groups: ['animals-nature'] },
  { title: 'Food & drinks', groups: ['food-drink'] },
  { title: 'Travel & activities', groups: ['travel-places', 'activities'] },
  { title: 'Objects', groups: ['objects'] },
  { title: 'Symbols', groups: ['symbols'] },
  { title: 'Flags', groups: ['flags'] },
];

const EMOJI_GROUPS = EMOJI_CATEGORIES.map((category) => ({
  title: category.title,
  emojis: emojiData.filter(
    (emoji) => emoji.group != null && category.groups.includes(emojiMetadata.groups[emoji.group]),
  ),
}));

export const EmojiPicker = React.memo(function EmojiPicker({
  visible,
  onSelect,
  onClose,
}: EmojiPickerProps) {
  useTheme();
  const { t } = useTranslation();
  const [activeGroup, setActiveGroup] = useState(0);

  if (!visible) return null;

  return (
    <View className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
      <View className="mb-1 flex-row items-center gap-1">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          style={{ flex: 1 }}
          contentContainerStyle={{ alignItems: 'center', gap: 4 }}
        >
          {EMOJI_GROUPS.map((group, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => setActiveGroup(index)}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeGroup === index }}
              activeOpacity={0.7}
              className={`rounded-full px-3 py-2 ${activeGroup === index ? 'bg-sky-50 dark:bg-sky-950' : ''}`}
            >
              <Text
                className={`text-xs font-semibold ${activeGroup === index ? 'text-primary' : 'text-slate-500 dark:text-slate-400'}`}
              >
                {t(group.title)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TouchableOpacity
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('Close')}
          activeOpacity={0.7}
          className="h-10 w-10 items-center justify-center"
        >
          <Feather name="x" size={18} color={themeColor('#64748B')} />
        </TouchableOpacity>
      </View>

      <FlatList
        key={activeGroup}
        data={EMOJI_GROUPS[activeGroup].emojis}
        keyExtractor={(item) => item.hexcode}
        numColumns={8}
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="none"
        style={{ height: 220 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => onSelect(item.unicode)}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            activeOpacity={0.6}
            style={{ width: '12.5%', height: 44 }}
            className="items-center justify-center"
          >
            <Text style={{ fontSize: 26 }}>{item.unicode}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
});
