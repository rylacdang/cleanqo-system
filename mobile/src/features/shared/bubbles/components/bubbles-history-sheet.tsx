import React from 'react';
import { Modal, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useBubblesStore } from '@/store/use-bubbles-store';
import { CUSTOMER_WELCOME_CARDS, STAFF_WELCOME_CARDS } from './bubbles-welcome-view';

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
  const promptHistory = useBubblesStore((state) => state.sessions[role].promptHistory);
  const clearHistory = useBubblesStore((state) => state.clearHistory);
  const guides = role === 'staff' ? STAFF_WELCOME_CARDS : CUSTOMER_WELCOME_CARDS;

  const handleSelect = (text: string) => {
    onClose();
    setTimeout(() => {
      onSelectPrompt(text);
    }, 150);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/40">
        <TouchableOpacity className="flex-1" activeOpacity={1} onPress={onClose} />

        <View className="max-h-[85%] rounded-t-3xl bg-white px-5 pt-4 pb-8 shadow-xl">
          {/* Sheet Handle */}
          <View className="mb-3 self-center h-1 w-10 rounded-full bg-slate-300" />

          {/* Header */}
          <View className="mb-4 flex-row items-center justify-between border-b border-slate-100 pb-3">
            <View className="flex-row items-center">
              <View className="mr-2 h-8 w-8 items-center justify-center rounded-xl bg-[#01B5E5]/10">
                <Feather name="clock" size={16} color="#01B5E5" />
              </View>
              <Text className="text-base font-black text-slate-900">History & Quick Guides</Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.7}
              className="h-11 w-11 items-center justify-center rounded-full bg-slate-100"
            >
              <Feather name="x" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: Platform.OS === 'ios' ? 24 : 12 }}
          >
            {/* Recent Questions Section */}
            {promptHistory.length > 0 ? (
              <View className="mb-6">
                <View className="mb-2.5 flex-row items-center justify-between">
                  <Text className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Recent Questions
                  </Text>
                  <TouchableOpacity onPress={() => clearHistory(role)} activeOpacity={0.7}>
                    <Text className="text-xs font-semibold text-rose-500">Clear</Text>
                  </TouchableOpacity>
                </View>

                <View className="gap-2">
                  {promptHistory.map((query, index) => (
                    <TouchableOpacity
                      key={`${query}-${index}`}
                      onPress={() => handleSelect(query)}
                      activeOpacity={0.7}
                      className="flex-row items-center rounded-2xl border border-slate-200 bg-slate-50/80 px-3.5 py-3"
                    >
                      <Feather name="message-square" size={14} color="#01B5E5" />
                      <Text
                        className="ml-2.5 flex-1 text-xs font-medium text-slate-700"
                        numberOfLines={2}
                      >
                        &quot;{query}&quot;
                      </Text>
                      <Feather name="arrow-up-right" size={14} color="#94A3B8" />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null}

            {/* Quick Guides & FAQs */}
            <View>
              <Text className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                Explore Quick Guides
              </Text>

              <View className="gap-2">
                {guides.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => handleSelect(item.prompt)}
                    activeOpacity={0.7}
                    className="flex-row items-center rounded-2xl border border-slate-200 bg-white px-3.5 py-3 shadow-2xs"
                  >
                    <View className="mr-3 h-8 w-8 items-center justify-center rounded-xl bg-[#01B5E5]/10">
                      <Feather name={item.iconName as any} size={15} color="#01B5E5" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-xs font-bold text-slate-900 leading-tight">
                        {item.label}
                      </Text>
                      <Text
                        className="mt-0.5 text-[11px] font-normal text-slate-500 leading-tight"
                        numberOfLines={1}
                      >
                        {item.prompt}
                      </Text>
                    </View>
                    <Feather name="chevron-right" size={16} color="#94A3B8" />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
});
