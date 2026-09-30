import React from 'react';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuthStore } from '@/store/use-auth-store';

export default function Index() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isLoading = useAuthStore((state) => state.isLoading);
  const user = useAuthStore((state) => state.user);

  if (isLoading) {
    // Keep background matching the native splash (#208AEF) while session restores
    return <View className="flex-1 bg-[#208AEF]" />;
  }

  if (isAuthenticated) {
    if (user?.role === 'staff') {
      return <Redirect href={'/(staff)/(tabs)' as any} />;
    }
    return <Redirect href={'/(customer)/(tabs)' as any} />;
  }

  return <Redirect href="/login" />;
}
