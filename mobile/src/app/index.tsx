import { themeColor, useTheme } from '@/theme';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuthStore } from '@/store/use-auth-store';

export default function Index() {
  useTheme();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isLoading = useAuthStore((state) => state.isLoading);
  const user = useAuthStore((state) => state.user);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#208AEF]">
        <ActivityIndicator size="large" color={themeColor('#FFFFFF')} />
      </View>
    );
  }

  if (isAuthenticated) {
    if (user?.role === 'staff') {
      return <Redirect href={'/(staff)/(tabs)' as any} />;
    }
    return <Redirect href={'/(customer)/(tabs)' as any} />;
  }

  return <Redirect href="/welcome" />;
}
