import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { BottomNavbar, TabItem } from '@/components/bottom-navbar';
import { Button } from '@/components/ui/button';
import { authService } from '@/services/auth';
import { useAuthStore } from '@/store/use-auth-store';

const STAFF_LEFT_TABS: [TabItem, TabItem] = [
  { id: 'home', label: 'Home', iconName: 'home' },
  { id: 'bookings', label: 'Bookings', iconName: 'calendar' },
];

const STAFF_RIGHT_TABS: [TabItem, TabItem] = [
  { id: 'machines', label: 'Machines', iconName: 'disc' },
  { id: 'profile', label: 'Profile', iconName: 'user' },
];

export default function StaffScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [activeTab, setActiveTab] = useState('home');

  const handleLogout = async () => {
    await authService.logout();
    router.replace('/login');
  };

  const handleAiPress = () => {
    Alert.alert('Cleanqo AI', 'AI Assistant for staff operations ready.');
  };

  return (
    <SafeAreaView className="flex-1 bg-white justify-between" edges={['top']}>
      {/* Page Content */}
      <View className="flex-1 items-center justify-center px-6">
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
      </View>

      {/* Staff Bottom Navigation Footer */}
      <BottomNavbar
        activeTab={activeTab}
        onTabChange={(tabId) => setActiveTab(tabId)}
        leftTabs={STAFF_LEFT_TABS}
        rightTabs={STAFF_RIGHT_TABS}
        centerAction={{
          onPress: handleAiPress,
        }}
      />
    </SafeAreaView>
  );
}
