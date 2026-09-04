import React from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useAuthStore } from '@/store/use-auth-store';

export default function CustomerHomeScreen() {
  const user = useAuthStore((state) => state.user);

  return (
    <SafeAreaView className="flex-1 bg-white items-center justify-center px-6" edges={['top']}>
      <View className="h-16 w-16 rounded-3xl bg-primary/10 items-center justify-center mb-4 border border-primary/20">
        <Feather name="home" size={28} color="#01B5E5" />
      </View>

      <Text className="text-2xl font-bold text-slate-900 mb-1">
        This is Customer Home Page
      </Text>
      <Text className="text-sm text-slate-500 text-center">
        Welcome to Cleanqo, {user?.name || 'Customer'}! Fresh laundry at your fingertips.
      </Text>
    </SafeAreaView>
  );
}
