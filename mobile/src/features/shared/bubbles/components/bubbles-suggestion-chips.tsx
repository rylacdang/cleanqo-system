import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { BubblesSuggestion } from '@/types/bubbles';

const MASCOT_IMAGE = require('../../../../../assets/images/mascots/frontal-standing-post.avif');

export const CUSTOMER_SUGGESTIONS: BubblesSuggestion[] = [
  {
    id: 'c1',
    label: 'Services & Pricing',
    prompt: 'What services do you offer and how much do they cost?',
    iconName: 'tag',
  },
  {
    id: 'c2',
    label: 'Store Location',
    prompt: 'Where is your shop located?',
    iconName: 'map-pin',
  },
  {
    id: 'c3',
    label: 'Operating Hours',
    prompt: 'What are your operating hours?',
    iconName: 'clock',
  },
  {
    id: 'c4',
    label: 'Check My Orders',
    prompt: 'What is the status of my active laundry orders?',
    iconName: 'inbox',
  },
  {
    id: 'c5',
    label: 'Stain Removal Tip',
    prompt: 'How do I remove tough coffee and grease stains?',
    iconName: 'help-circle',
  },
  {
    id: 'c6',
    label: 'Payment Methods',
    prompt: 'What payment methods do you accept?',
    iconName: 'credit-card',
  },
];

export const STAFF_SUGGESTIONS: BubblesSuggestion[] = [
  {
    id: 's1',
    label: 'Queue Status',
    prompt: 'How many bookings are currently in the queue?',
    iconName: 'layers',
  },
  {
    id: 's2',
    label: 'Machine Bay Status',
    prompt: 'Which machines are running or need attention?',
    iconName: 'activity',
  },
  {
    id: 's3',
    label: 'Supply Levels',
    prompt: 'Are we running low on any detergents or softeners?',
    iconName: 'package',
  },
  {
    id: 's4',
    label: 'Operating Hours',
    prompt: 'What are the shop operating hours?',
    iconName: 'clock',
  },
  {
    id: 's5',
    label: 'Store Location',
    prompt: 'What is our exact shop address?',
    iconName: 'map-pin',
  },
];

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
  const suggestions = role === 'staff' ? STAFF_SUGGESTIONS : CUSTOMER_SUGGESTIONS;

  return (
    <View className="flex-1 items-center justify-center px-6 py-8">
      <View className="mb-4 h-20 w-20 items-center justify-center rounded-3xl bg-[#01B5E5]/10 border border-[#01B5E5]/20 shadow-xs">
        <Image source={MASCOT_IMAGE} style={{ width: 52, height: 52 }} contentFit="contain" />
      </View>

      <Text className="text-xl font-black text-slate-900 text-center">Hi! I&apos;m Bubbles</Text>
      <Text className="mt-1 text-xs font-medium text-slate-400 text-center max-w-[280px]">
        {role === 'staff'
          ? 'Ask about queue status, machine bays, inventory levels, and store procedures.'
          : 'Ask about laundry services, pricing, fabric care tips, order status, or shop hours.'}
      </Text>

      <View className="mt-6 w-full gap-2">
        <Text className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
          Suggested Questions
        </Text>

        <View className="flex-row flex-wrap gap-2">
          {suggestions.map((item) => (
            <TouchableOpacity
              key={item.id}
              disabled={disabled}
              onPress={() => onSelectPrompt(item.prompt)}
              activeOpacity={0.7}
              className="flex-row items-center rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-2xs"
            >
              {item.iconName ? (
                <Feather
                  name={item.iconName as any}
                  size={14}
                  color="#01B5E5"
                  style={{ marginRight: 6 }}
                />
              ) : null}
              <Text className="text-xs font-bold text-slate-700">{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
});
