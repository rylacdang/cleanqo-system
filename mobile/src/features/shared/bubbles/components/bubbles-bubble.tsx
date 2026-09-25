import React from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { BubblesMessage } from '@/types/bubbles';

const MASCOT_IMAGE = require('../../../../../assets/images/mascots/frontal-standing-post.avif');

interface BubblesBubbleProps {
  message: BubblesMessage;
}

export const BubblesBubble = React.memo(function BubblesBubble({ message }: BubblesBubbleProps) {
  const isUser = message.sender === 'user';

  const formattedTime = (() => {
    try {
      const d = new Date(message.createdAt);
      return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    } catch {
      return '';
    }
  })();

  if (isUser) {
    return (
      <View className="my-1.5 flex-row justify-end px-4">
        <View className="max-w-[82%]">
          <View className="rounded-2xl rounded-tr-xs bg-[#01B5E5] px-4 py-3 shadow-xs">
            <Text className="text-sm font-medium leading-5 text-white">{message.text}</Text>
          </View>
          {formattedTime ? (
            <Text className="mr-1 mt-1 text-right text-[10px] font-medium text-slate-400">
              {formattedTime}
            </Text>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View className="my-1.5 flex-row justify-start px-4">
      <View className="mr-2 h-8 w-8 items-center justify-center rounded-full bg-[#01B5E5]/10 border border-[#01B5E5]/20 self-end mb-4">
        <Image source={MASCOT_IMAGE} style={{ width: 20, height: 20 }} contentFit="contain" />
      </View>

      <View className="max-w-[80%]">
        <View className="rounded-2xl rounded-tl-xs border border-slate-200/90 bg-slate-50 px-4 py-3 shadow-xs">
          <Text className="text-sm font-normal leading-5 text-slate-800">{message.text}</Text>
        </View>
        {formattedTime ? (
          <Text className="ml-1 mt-1 text-left text-[10px] font-medium text-slate-400">
            {formattedTime}
          </Text>
        ) : null}
      </View>
    </View>
  );
});
