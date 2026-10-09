import { useTheme } from '@/theme';
import React from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';

const MASCOT_IMAGE = require('../../../../../assets/images/mascots/bubbles-voice-companion.avif');

export const BubblesResponseHeader = React.memo(function BubblesResponseHeader() {
  useTheme();
  return (
    <View className="flex-row items-center">
      <Image
        source={MASCOT_IMAGE}
        style={{ width: 56, height: 56 }}
        contentFit="contain"
        accessible={false}
      />
      <Text className="-ml-1 text-base font-bold text-slate-900 dark:text-slate-100">Bubbles</Text>
    </View>
  );
});
