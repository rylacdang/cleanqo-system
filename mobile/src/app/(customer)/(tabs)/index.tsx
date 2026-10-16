import { themeBarStyle, themeColor, useTheme } from '@/theme';
import React, { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useCustomerGuide } from '@/features/customer/guide/customer-guide-provider';
import { RefreshControl, ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CustomerBookingModal } from '@/features/customer/laundry';
import { HomeSkeleton } from '@/features/shared/home/components/home-skeleton';
import {
  CustomerHomeBubblesHint,
  CustomerHomeHeader,
  CustomerHomeHero,
  CustomerHomeNotificationsSheet,
  CustomerHomeServices,
  CustomerHomeShortcuts,
  CustomerHomeStatusCard,
  useCustomerHomeData,
} from '@/features/customer/home';

export default function CustomerHomeScreen() {
  useTheme();
  const insets = useSafeAreaInsets();
  const home = useCustomerHomeData();
  const { targets, scroll, pending, setHomeReady } = useCustomerGuide();
  const guideReady = !home.isInitialLoading && !home.isBookingModalOpen && !home.showNotifications;

  useFocusEffect(
    useCallback(() => {
      if (pending && guideReady) scroll.current?.scrollTo({ y: 0, animated: false });
      setHomeReady(guideReady);
      return () => setHomeReady(false);
    }, [pending, guideReady, setHomeReady, scroll]),
  );

  return (
    <View className="flex-1 bg-[#F4F6F9] dark:bg-[#020617]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={themeBarStyle('dark-content')} />

      <ScrollView
        ref={scroll}
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        refreshControl={
          <RefreshControl
            refreshing={home.isRefreshing}
            onRefresh={home.onRefresh}
            tintColor={themeColor('#01B5E5')}
            colors={['#01B5E5']}
            progressBackgroundColor={themeColor('#FFFFFF', 'background')}
          />
        }
      >
        <CustomerHomeHeader
          notificationsRef={targets.notifications}
          messagesRef={targets.messages}
          initials={home.initials}
          greeting={home.greeting}
          firstName={home.firstName}
          attentionCount={home.attentionCount}
          unreadMessageCount={home.unreadMessageCount}
          onProfilePress={home.goToProfile}
          onBellPress={home.handleBellPress}
          onMessagePress={home.goToMessages}
        />

        {home.isInitialLoading ? (
          <HomeSkeleton role="customer" />
        ) : (
          <>
            <CustomerHomeHero
              bookButtonRef={targets.book}
              onBookPress={() => home.handleBookingPress()}
            />

            <CustomerHomeStatusCard
              activeBooking={home.activeBooking}
              onPress={home.handleStatusCardPress}
            />

            <CustomerHomeServices servicesRef={targets.services} services={home.services} />

            <CustomerHomeShortcuts links={home.quickLinks} onMorePress={home.goToProfile} />

            <CustomerHomeBubblesHint onPress={home.goToBubbles} />
          </>
        )}
      </ScrollView>

      <CustomerBookingModal
        visible={home.isBookingModalOpen}
        initialServiceType={home.selectedServiceType}
        onClose={home.handleBookingClose}
        onSuccess={home.handleBookingSuccess}
      />

      <CustomerHomeNotificationsSheet
        visible={home.showNotifications}
        inProgress={home.inProgressBookings}
        ready={home.readyBookings}
        recentDone={home.recentDoneBookings}
        onClose={() => home.setShowNotifications(false)}
        onOpenLaundry={home.handleNotificationOpenLaundry}
        onOpenHistory={home.handleNotificationOpenHistory}
      />
    </View>
  );
}
