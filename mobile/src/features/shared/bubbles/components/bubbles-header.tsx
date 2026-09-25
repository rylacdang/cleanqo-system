import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';

const MASCOT_IMAGE = require('../../../../../assets/images/mascots/frontal-standing-post.avif');

interface BubblesHeaderProps {
  onReset: () => void;
  hasMessages: boolean;
}

export const BubblesHeader = React.memo(function BubblesHeader({
  onReset,
  hasMessages,
}: BubblesHeaderProps) {
  return (
    <View className="flex-row items-center justify-between border-b border-slate-100 bg-white px-5 py-3">
      <View className="flex-row items-center">
        <View className="relative h-11 w-11 items-center justify-center rounded-2xl bg-[#01B5E5]/10 border border-[#01B5E5]/20">
          <Image source={MASCOT_IMAGE} style={{ width: 30, height: 30 }} contentFit="contain" />
          <View className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
        </View>

        <View className="ml-3">
          <View className="flex-row items-center">
            <Text className="text-base font-black tracking-tight text-slate-900">Bubbles</Text>
            <View className="ml-1.5 rounded-full bg-[#01B5E5]/10 px-2 py-0.5 border border-[#01B5E5]/20">
              <Text className="text-[10px] font-bold text-[#01B5E5]">AI</Text>
            </View>
          </View>
          <Text className="text-[11px] font-medium text-slate-400">CleanQo Assistant</Text>
        </View>
      </View>

      {hasMessages ? (
        <TouchableOpacity
          onPress={onReset}
          activeOpacity={0.7}
          className="flex-row items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5"
        >
          <Feather name="rotate-ccw" size={13} color="#64748B" />
          <Text className="ml-1.5 text-xs font-bold text-slate-600">New Chat</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
});
