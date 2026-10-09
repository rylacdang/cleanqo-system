import { themeStyle, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React, { useState } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { useTabSlideTransition } from '@/hooks/use-tab-slide-transition';
import { BottomNavbar } from '@/components/bottom-navbar';
import { BubblesVoiceModal } from '@/features/shared/bubbles/components/bubbles-voice-modal';

export default function StaffTabsLayout() {
  useTheme();
  const { t } = useTranslation();
  const slideTransition = useTabSlideTransition();
  const router = useRouter();
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);

  return (
    <>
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
                { id: 'home', label: t('Home'), iconName: 'home' },
                { id: 'bookings', label: t('Bookings'), iconName: 'calendar' },
              ]}
              rightTabs={[
                { id: 'machines', label: t('Machines'), iconName: 'disc' },
                { id: 'profile', label: t('Profile'), iconName: 'user' },
              ]}
              centerAction={{
                label: 'Bubbles',
                isListening: isVoiceModalOpen,
                onPress: () => {
                  router.push('/(staff)/bubbles');
                },
                onLongPress: () => {
                  setIsVoiceModalOpen(true);
                },
              }}
            />
          );
        }}
        screenOptions={{
          headerShown: false,
          ...slideTransition,
          sceneStyle: themeStyle(slideTransition.sceneStyle),
          freezeOnBlur: true,
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="bookings" />
        <Tabs.Screen name="machines" />
        <Tabs.Screen name="profile" />
      </Tabs>

      {/* Voice Command Modal for Bubbles AI (Staff) */}
      <BubblesVoiceModal
        visible={isVoiceModalOpen}
        role="staff"
        onClose={() => setIsVoiceModalOpen(false)}
        onOpenChat={() => {
          setIsVoiceModalOpen(false);
          router.push('/(staff)/bubbles');
        }}
      />
    </>
  );
}
