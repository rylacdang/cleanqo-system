import React from 'react';
import { ActivityIndicator, ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CustomerBookingModal } from '@/features/customer/laundry';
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
  const insets = useSafeAreaInsets();
  const home = useCustomerHomeData();

  if (!home.hasCache) {
    return (
      <View
        className="flex-1 items-center justify-center bg-[#F4F6F9]"
        style={{ paddingTop: insets.top }}
      >
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator size="large" color="#01B5E5" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#F4F6F9]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
      >
        <CustomerHomeHeader
          initials={home.initials}
          greeting={home.greeting}
          firstName={home.firstName}
          attentionCount={home.attentionCount}
          onProfilePress={home.goToProfile}
          onBellPress={home.handleBellPress}
        />

        <CustomerHomeHero onBookPress={() => home.handleBookingPress()} />

        <CustomerHomeStatusCard
          activeBooking={home.activeBooking}
          onPress={home.handleStatusCardPress}
        />

        <CustomerHomeServices services={home.services} />

        <CustomerHomeShortcuts links={home.quickLinks} onMorePress={home.goToProfile} />

        <CustomerHomeBubblesHint onPress={home.goToBubbles} />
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
