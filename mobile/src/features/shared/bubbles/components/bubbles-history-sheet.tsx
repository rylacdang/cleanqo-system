import { themeColor, useTheme } from '@/theme';
import { BaseModal } from '@/components/ui/modal';
import { useTranslation } from '@/localization';
import React from 'react';
import { Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useBubblesStore } from '@/store/use-bubbles-store';
import { useFormatDate } from '@/hooks/use-format-date';

interface BubblesHistorySheetProps {
  visible: boolean;
  onClose: () => void;
  onSelectPrompt: (prompt: string) => void;
  role: 'customer' | 'staff';
}

export const BubblesHistorySheet = React.memo(function BubblesHistorySheet({
  visible,
  onClose,
  onSelectPrompt,
  role,
}: BubblesHistorySheetProps) {
  useTheme();
  const { t } = useTranslation();
  const promptHistory = useBubblesStore((state) => state.sessions[role].promptHistory);
  const clearHistory = useBubblesStore((state) => state.clearHistory);
  const { formatDate } = useFormatDate();

  const handleSelect = (text: string) => {
    onClose();
    setTimeout(() => {
      onSelectPrompt(text);
    }, 150);
  };

  return (
    <BaseModal
      variant="custom"
      statusBarTranslucent={false}
      visible={visible}
      animationType="slide"
      onClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/40">
        <TouchableOpacity className="flex-1" activeOpacity={1} onPress={onClose} />

        <View className="max-h-[85%] rounded-t-3xl bg-white px-5 pt-4 pb-8 shadow-xl dark:bg-slate-900">
          {/* Sheet Handle */}
          <View className="mb-3 self-center h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />

          {/* Header */}
          <View className="mb-4 flex-row items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <View className="flex-row items-center">
              <View className="mr-2 h-8 w-8 items-center justify-center rounded-xl bg-[#01B5E5]/10">
                <Feather name="clock" size={16} color={themeColor('#01B5E5')} />
              </View>
              <Text className="text-base font-black text-slate-900 dark:text-slate-100">
                {t('History')}
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.7}
              className="h-11 w-11 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <Feather name="x" size={20} color={themeColor('#64748B')} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: Platform.OS === 'ios' ? 24 : 12 }}
          >
            {/* Recent Questions Section */}
            {promptHistory.length > 0 ? (
              <View>
                <View className="mb-2.5 flex-row items-center justify-between">
                  <Text className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400">
                    {t('Recent Questions')}
                  </Text>
                  <TouchableOpacity onPress={() => clearHistory(role)} activeOpacity={0.7}>
                    <Text className="text-xs font-semibold text-rose-500">{t('Clear')}</Text>
                  </TouchableOpacity>
                </View>

                <View className="gap-2">
                  {promptHistory.map((entry, index) => (
                    <TouchableOpacity
                      key={`${entry.query}-${index}`}
                      onPress={() => handleSelect(entry.query)}
                      activeOpacity={0.7}
                      className="flex-row items-center rounded-2xl border border-slate-200 bg-slate-50/80 px-3.5 py-3 dark:border-slate-700 dark:bg-slate-950/80"
                    >
                      <Feather name="message-square" size={14} color={themeColor('#01B5E5')} />
                      <View className="ml-2.5 flex-1 pr-2">
                        <Text
                          className="text-xs font-medium text-slate-700 dark:text-slate-200"
                          numberOfLines={2}
                        >
                          &quot;{entry.query}&quot;
                        </Text>
                        <Text className="mt-1 text-[10px] font-medium text-slate-400 dark:text-slate-400">
                          {formatDate(entry.timestamp)}
                        </Text>
                      </View>
                      <Feather name="arrow-up-right" size={14} color={themeColor('#94A3B8')} />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : (
              <View className="items-center px-4 py-6">
                <Feather name="clock" size={24} color={themeColor('#94A3B8')} />
                <Text className="mt-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                  {t('No history yet')}
                </Text>
                <Text className="mt-1 text-center text-xs text-slate-500 dark:text-slate-400">
                  {t('Ask Bubbles a question and it will appear here.')}
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </BaseModal>
  );
});
