import React from 'react';
import { Tabs, useRouter } from 'expo-router';
import { BottomNavbar } from '@/components/bottom-navbar';

export default function CustomerTabsLayout() {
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
              { id: 'laundry', label: 'My Laundry', iconName: 'inbox' },
            ]}
            rightTabs={[
              { id: 'history', label: 'History', iconName: 'clock' },
              { id: 'profile', label: 'Profile', iconName: 'user' },
            ]}
            centerAction={{
              label: 'Bubbles',
              onPress: () => {
                router.push('/(customer)/bubbles');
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
      <Tabs.Screen name="laundry" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
