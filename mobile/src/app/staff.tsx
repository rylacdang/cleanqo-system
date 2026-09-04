import React from 'react';
import { Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Button } from '@/components/ui/button';
import { authService } from '@/services/auth';
import { useAuthStore } from '@/store/use-auth-store';

export default function StaffScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  const handleLogout = async () => {
    await authService.logout();
    router.replace('/login');
  };

  return (
    <SafeAreaView className="flex-1 bg-white items-center justify-center px-6">
      <Text className="text-2xl font-bold text-slate-900 mb-2">
        Welcome, {user?.name || 'Staff'}!
      </Text>
      <Text className="text-sm text-slate-500 mb-8">
        {user?.email} (Staff)
      </Text>

      <Button
        label="Log Out"
        variant="outline"
        className="w-48"
        onPress={handleLogout}
      />
    </SafeAreaView>
  );
}
