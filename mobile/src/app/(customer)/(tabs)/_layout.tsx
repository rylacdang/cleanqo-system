import { themeStyle, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React, { useState } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { useTabSlideTransition } from '@/hooks/use-tab-slide-transition';
import { BottomNavbar } from '@/components/bottom-navbar';
import { BubblesVoiceModal } from '@/features/shared/bubbles/components/bubbles-voice-modal';
import {
  CustomerGuideProvider,
  useCustomerGuide,
} from '@/features/customer/guide/customer-guide-provider';
import { useAuthStore } from '@/store/use-auth-store';

export default function CustomerTabsLayout() {
  const userId = useAuthStore((state) => state.user?.id);
  return (
    <CustomerGuideProvider key={userId ?? 'guest'}>
      <CustomerTabsContent />
    </CustomerGuideProvider>
  );
}

function CustomerTabsContent() {
  useTheme();
  const { t } = useTranslation();
  const slideTransition = useTabSlideTransition();
  const router = useRouter();
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const { targets } = useCustomerGuide();

  return (
    <>
      <Tabs
        tabBar={(props) => {
          const activeRoute = props.state.routes[props.state.index].name;
          const currentTab = activeRoute === 'index' ? 'home' : activeRoute;

          return (
            <BottomNavbar
              tabRefs={targets}
              centerButtonRef={targets.bubbles}
              activeTab={currentTab}
              onTabChange={(tabId) => {
                const routeName = tabId === 'home' ? 'index' : tabId;
                props.navigation.navigate(routeName);
              }}
              leftTabs={[
                { id: 'home', label: t('Home'), iconName: 'home' },
                { id: 'laundry', label: t('My Laundry'), iconName: 'inbox' },
              ]}
              rightTabs={[
                { id: 'history', label: t('History'), iconName: 'clock' },
                { id: 'profile', label: t('Profile'), iconName: 'user' },
              ]}
              centerAction={{
                label: 'Bubbles',
                isListening: isVoiceModalOpen,
                onPress: () => {
                  router.push('/(customer)/bubbles');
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
        <Tabs.Screen name="laundry" />
        <Tabs.Screen name="history" />
        <Tabs.Screen name="profile" />
      </Tabs>

      {/* Voice Command Modal for Bubbles AI */}
      <BubblesVoiceModal
        visible={isVoiceModalOpen}
        role="customer"
        onClose={() => setIsVoiceModalOpen(false)}
        onOpenChat={() => {
          setIsVoiceModalOpen(false);
          router.push('/(customer)/bubbles');
        }}
      />
    </>
  );
}
