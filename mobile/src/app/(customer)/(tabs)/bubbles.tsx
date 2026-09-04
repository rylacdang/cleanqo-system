import React from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';

const MASCOT_IMAGE = require('../../../../assets/images/mascots/frontal-standing-post.avif');

export default function CustomerBubblesScreen() {
  return (
    <SafeAreaView className="flex-1 bg-white items-center justify-center px-6" edges={['top']}>
      <View className="h-24 w-24 rounded-full bg-primary/10 items-center justify-center mb-4 border border-primary/20">
        <Image
          source={MASCOT_IMAGE}
          style={{ width: 72, height: 72 }}
          contentFit="contain"
        />
      </View>

      <Text className="text-2xl font-bold text-slate-900 mb-1">
        This is Bubbles AI Assistant Page
      </Text>
      <Text className="text-sm text-slate-500 text-center">
        Ask Bubbles 🫧 for laundry stain tips, fabric advice, and smart order help!
      </Text>
    </SafeAreaView>
  );
}
