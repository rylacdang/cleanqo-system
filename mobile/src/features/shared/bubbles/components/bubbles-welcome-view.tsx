import { themeColor, useTheme } from '@/theme';
import { t, useTranslation } from '@/localization';
import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import { BubblesSuggestion } from '@/types/bubbles';

const MASCOT_IMAGE = require('../../../../../assets/images/mascots/frontal-standing-post.avif');

export const CUSTOMER_WELCOME_CARDS: BubblesSuggestion[] = [
  {
    id: 'w-c1',
    get label() {
      return t('Service & Pricing');
    },
    get prompt() {
      return t('What services do you offer and how much do they cost?');
    },
    iconName: 'tag',
  },
  {
    id: 'w-c2',
    get label() {
      return t('Machine Bays');
    },
    get prompt() {
      return t('Are washers and dryers available right now?');
    },
    iconName: 'disc',
  },
  {
    id: 'w-c3',
    get label() {
      return t('Track My Orders');
    },
    get prompt() {
      return t('What is the status of my active laundry orders?');
    },
    iconName: 'inbox',
  },
  {
    id: 'w-c4',
    get label() {
      return t('Stain Guide');
    },
    get prompt() {
      return t('How do I remove tough coffee and grease stains?');
    },
    iconName: 'feather',
  },
  {
    id: 'w-c5',
    get label() {
      return t('Store Hours');
    },
    get prompt() {
      return t('What are your operating hours?');
    },
    iconName: 'clock',
  },
  {
    id: 'w-c6',
    get label() {
      return t('Payment Methods');
    },
    get prompt() {
      return t('What payment methods do you accept?');
    },
    iconName: 'credit-card',
  },
];

export const STAFF_WELCOME_CARDS: BubblesSuggestion[] = [
  {
    id: 'w-s1',
    get label() {
      return t('Available Dryers');
    },
    get prompt() {
      return t('Which dryers are available right now?');
    },
    iconName: 'disc',
  },
  {
    id: 'w-s2',
    get label() {
      return t('Supply Levels');
    },
    get prompt() {
      return t('Are we running low on any detergents or softeners?');
    },
    iconName: 'package',
  },
  {
    id: 'w-s3',
    get label() {
      return t('Lookup Booking');
    },
    get prompt() {
      return t('Can you help me look up a customer booking code?');
    },
    iconName: 'search',
  },
  {
    id: 'w-s4',
    get label() {
      return t('Machine Bays');
    },
    get prompt() {
      return t('Show all machine bays and current running status.');
    },
    iconName: 'activity',
  },
  {
    id: 'w-s5',
    get label() {
      return t('Operating Hours');
    },
    get prompt() {
      return t('What are the shop operating hours?');
    },
    iconName: 'clock',
  },
  {
    id: 'w-s6',
    get label() {
      return t('Store Location');
    },
    get prompt() {
      return t('What is our exact shop address?');
    },
    iconName: 'map-pin',
  },
];

interface BubblesWelcomeViewProps {
  role: 'customer' | 'staff';
  onSelectPrompt: (prompt: string) => void;
  onStartChatting: () => void;
  onEnterChatMode?: () => void;
  disabled?: boolean;
}

export const BubblesWelcomeView = React.memo(function BubblesWelcomeView({
  role,
  onSelectPrompt,
  onStartChatting,
  onEnterChatMode,
  disabled = false,
}: BubblesWelcomeViewProps) {
  useTheme();
  const { t } = useTranslation();
  const cards = role === 'staff' ? STAFF_WELCOME_CARDS : CUSTOMER_WELCOME_CARDS;

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 28,
        alignItems: 'center',
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* 3D Mascot Orb Centerpiece */}
      <View className="relative mt-2 mb-3 items-center justify-center">
        {/* Outer glowing halo */}
        <View className="h-32 w-32 items-center justify-center rounded-full bg-[#01B5E5]/15 border border-[#01B5E5]/25 shadow-md shadow-[#01B5E5]/20">
          {/* Inner circle */}
          <View className="h-26 w-26 items-center justify-center rounded-full bg-white/90 border border-white shadow-inner dark:bg-slate-900/90">
            <Image source={MASCOT_IMAGE} style={{ width: 68, height: 68 }} contentFit="contain" />
          </View>
        </View>
      </View>

      {/* AI Assistant Pill Badge */}
      <View className="mb-4 flex-row items-center rounded-full bg-[#01B5E5]/10 border border-[#01B5E5]/25 px-4 py-1.5 shadow-2xs">
        <Feather name="zap" size={13} color={themeColor('#01B5E5')} />
        <Text className="ml-1.5 text-xs font-bold text-[#01B5E5]">
          {role === 'staff' ? t('Staff Operations AI') : t('AI Laundry Assistant')}
        </Text>
      </View>

      {/* Main Headline */}
      <Text className="text-center text-2xl font-black tracking-tight text-slate-900 leading-tight dark:text-slate-100">
        {role === 'staff' ? t('Smart Shifts. Fast Ops.') : t('Smart Laundry. Fast Service.')}
      </Text>
      <Text className="text-center text-2xl font-black tracking-tight text-[#01B5E5] leading-tight mb-2">
        {t('With Bubbles.')}
      </Text>

      {/* Subtitle */}
      <Text className="text-center text-xs font-medium text-slate-500 leading-relaxed max-w-[310px] mb-6 dark:text-slate-400">
        {role === 'staff'
          ? t(
              'Real-time assistant for dryer availability, stock alerts, and customer order lookup.',
            )
          : 'Your 24/7 companion for stain removal guides, machine availability, and live order tracking.'}
      </Text>

      {/* Prompt Cards Grid (2 columns) */}
      <View className="w-full mb-6">
        <Text className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 ml-1 dark:text-slate-400">
          {t('Popular Questions')}
        </Text>

        <View className="flex-row flex-wrap justify-between gap-y-2.5">
          {cards.map((card) => (
            <TouchableOpacity
              key={card.id}
              disabled={disabled}
              onPress={() => onSelectPrompt(card.prompt)}
              activeOpacity={0.75}
              className="w-[48.5%] rounded-2xl border border-slate-200/90 bg-white/90 p-3 shadow-xs active:bg-slate-50 dark:border-slate-700/90 dark:bg-slate-900/90"
            >
              <View className="mb-2 h-8 w-8 items-center justify-center rounded-xl bg-[#01B5E5]/10">
                <Feather name={card.iconName as any} size={15} color={themeColor('#01B5E5')} />
              </View>
              <Text
                className="text-xs font-bold text-slate-900 leading-tight dark:text-slate-100"
                numberOfLines={1}
              >
                {card.label}
              </Text>
              <Text
                className="mt-1 text-[11px] font-normal text-slate-500 leading-tight dark:text-slate-400"
                numberOfLines={2}
              >
                {card.prompt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Primary "Start Chatting" Pill Button */}
      <TouchableOpacity
        onPress={onStartChatting}
        disabled={disabled}
        activeOpacity={0.85}
        className="w-full flex-row items-center justify-center rounded-full bg-[#01B5E5] py-4 shadow-md shadow-[#01B5E5]/30 active:scale-[0.99]"
      >
        <Feather name="message-circle" size={18} color={themeColor('#FFFFFF')} />
        <Text className="ml-2 text-sm font-bold text-white tracking-wide">
          {t('Start Chatting')}
        </Text>
        <Feather
          name="arrow-right"
          size={16}
          color={themeColor('#FFFFFF')}
          style={{ marginLeft: 8 }}
        />
      </TouchableOpacity>

      {/* Secondary Custom Question Link */}
      {onEnterChatMode ? (
        <TouchableOpacity onPress={onEnterChatMode} activeOpacity={0.7} className="mt-3.5 py-1">
          <Text className="text-xs font-semibold text-slate-400 dark:text-slate-400">
            {t('or type a custom question')}
          </Text>
        </TouchableOpacity>
      ) : null}
    </ScrollView>
  );
});
