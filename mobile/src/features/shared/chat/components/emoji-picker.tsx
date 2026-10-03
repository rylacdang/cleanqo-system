import { BaseModal } from '@/components/ui/modal';
import { t, useTranslation } from '@/localization';
import React, { useMemo, useState } from 'react';
import { FlatList, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';

interface EmojiPickerProps {
  visible: boolean;
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

const EMOJI_GROUPS: { title: string; emojis: string[] }[] = [
  {
    get title() {
      return t('Smileys');
    },
    emojis: [
      '😀',
      '😁',
      '😂',
      '🤣',
      '😊',
      '😍',
      '😘',
      '🥰',
      '😎',
      '🤔',
      '😐',
      '🙄',
      '😴',
      '🤯',
      '🥳',
      '😭',
      '😡',
      '👍',
      '👎',
      '🙏',
      '👏',
      '💪',
      '🔥',
      '🎉',
    ],
  },
  {
    get title() {
      return t('Gestures');
    },
    emojis: [
      '👋',
      '✌️',
      '🤝',
      '❤️',
      '💔',
      '💯',
      '✨',
      '⭐',
      '✅',
      '❌',
      '💡',
      '🎁',
      '🏠',
      '🚗',
      '🍕',
      '☕',
    ],
  },
  {
    get title() {
      return t('More');
    },
    emojis: [
      '😇',
      '🥺',
      '😅',
      '🙌',
      '🤞',
      '👀',
      '💤',
      '💩',
      '🌹',
      '⚽',
      '🚀',
      '🌙',
      '☀️',
      '🌧️',
      '🍔',
      '🍩',
    ],
  },
];

const RECENT_KEY = 16;

export const EmojiPicker = React.memo(function EmojiPicker({
  visible,
  onSelect,
  onClose,
}: EmojiPickerProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');

  const flatEmojis = useMemo(() => EMOJI_GROUPS.flatMap((g) => g.emojis), []);
  const filtered = useMemo(() => {
    if (!query.trim()) return flatEmojis.slice(0, RECENT_KEY * 3);
    return flatEmojis;
  }, [query, flatEmojis]);

  return (
    <BaseModal
      variant="custom"
      statusBarTranslucent={false}
      visible={visible}
      animationType="slide"
      onClose={onClose}
    >
      <TouchableOpacity
        activeOpacity={1}
        onPress={onClose}
        className="flex-1 justify-end bg-black/40"
      >
        <TouchableOpacity
          activeOpacity={1}
          className="rounded-t-3xl bg-white px-4 pt-3"
          style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
        >
          <View className="mb-2 items-center">
            <View className="h-1 w-10 rounded-full bg-slate-200" />
          </View>

          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-base font-extrabold text-slate-900">{t('Choose an emoji')}</Text>
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.7}
              className="h-11 w-11 items-center justify-center rounded-full bg-slate-100"
            >
              <Feather name="x" size={20} color="#0F172A" />
            </TouchableOpacity>
          </View>

          <View className="mb-3 flex-row items-center rounded-full bg-[#F0F2F5] px-3 py-2">
            <Feather name="search" size={15} color="#65676B" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('Search emojis')}
              placeholderTextColor="#65676B"
              className="ml-2 flex-1 text-sm text-slate-900"
              style={{ padding: 0 }}
            />
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item, idx) => `${item}-${idx}`}
            numColumns={8}
            keyboardShouldPersistTaps="handled"
            style={{ maxHeight: 280 }}
            contentContainerStyle={{ paddingBottom: 8 }}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => onSelect(item)}
                activeOpacity={0.6}
                className="h-11 w-11 items-center justify-center"
              >
                <Text style={{ fontSize: 26 }}>{item}</Text>
              </TouchableOpacity>
            )}
          />
        </TouchableOpacity>
      </TouchableOpacity>
    </BaseModal>
  );
});
