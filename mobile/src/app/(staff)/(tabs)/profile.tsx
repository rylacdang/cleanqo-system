import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';

import { Button } from '@/components/ui/button';
import { authService } from '@/services/auth';
import { useAuthStore } from '@/store/use-auth-store';

export default function StaffProfileScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to log out from the staff terminal?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            setLoggingOut(true);
            try {
              await authService.logout();
              router.replace('/login');
            } finally {
              setLoggingOut(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white items-center justify-center px-6" edges={['top']}>
      <View className="h-16 w-16 rounded-3xl bg-primary/10 items-center justify-center mb-4 border border-primary/20">
        <Feather name="user" size={28} color="#01B5E5" />
      </View>

      <Text className="text-2xl font-bold text-slate-900 mb-1">
        This is Staff Profile Page
      </Text>
      <Text className="text-sm text-slate-500 text-center mb-8">
        {user?.name} ({user?.email}) • Staff Role
      </Text>

      <Button
        label="Log Out"
        variant="outline"
        className="w-48"
        loading={loggingOut}
        onPress={handleLogout}
        leftIcon={<Feather name="log-out" size={16} color="#0F172A" />}
      />
    </SafeAreaView>
  );
}
