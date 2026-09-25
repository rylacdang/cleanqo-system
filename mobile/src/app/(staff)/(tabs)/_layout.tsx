import React from 'react';
import { Tabs, useRouter } from 'expo-router';
import { BottomNavbar } from '@/components/bottom-navbar';

export default function StaffTabsLayout() {
  const router = useRouter();

  return (
    <Tabs
      tabBar={(props) => {
        const activeRoute = props.state.routes[props.state.index].name;
        const currentTab = activeRoute === 'index' ? 'home' : activeRoute;

        return (
          <BottomNavbar
            activeTab={currentTab}
            onTabChange={(tabId) => {
              const routeName = tabId === 'home' ? 'index' : tabId;
              props.navigation.navigate(routeName);
            }}
            leftTabs={[
              { id: 'home', label: 'Home', iconName: 'home' },
              { id: 'bookings', label: 'Bookings', iconName: 'calendar' },
            ]}
            rightTabs={[
              { id: 'machines', label: 'Machines', iconName: 'disc' },
              { id: 'profile', label: 'Profile', iconName: 'user' },
            ]}
            centerAction={{
              label: 'Bubbles',
              onPress: () => {
                router.push('/(staff)/bubbles');
              },
            }}
          />
        );
      }}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="bookings" />
      <Tabs.Screen name="machines" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
