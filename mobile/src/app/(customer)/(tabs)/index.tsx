import { OperationNotice } from '@/features/shared/booking/components/operation-notice';
import { useTranslation } from '@/localization';
import React from 'react';
import { RefreshControl, ScrollView, StatusBar, Text, TouchableOpacity, View } from 'react-native';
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
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const home = useCustomerHomeData();

  return (
    <View className="flex-1 bg-[#F4F6F9]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle="dark-content" />
      <OperationNotice />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        refreshControl={
          <RefreshControl
            refreshing={home.isRefreshing}
            onRefresh={home.onRefresh}
            tintColor="#01B5E5"
            colors={['#01B5E5']}
          />
        }
      >
        <CustomerHomeHeader
          initials={home.initials}
          greeting={home.greeting}
          firstName={home.firstName}
          attentionCount={home.attentionCount}
          onProfilePress={home.goToProfile}
          onBellPress={home.handleBellPress}
        />

        {home.error ? (
          <View className="px-5 pt-3">
            <TouchableOpacity
              onPress={home.onRefresh}
              accessibilityRole="button"
              accessibilityLabel={t('Retry loading home')}
              disabled={home.isRefreshing}
              className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5"
              activeOpacity={0.8}
            >
              <Text className="text-xs font-bold text-rose-700">{home.error}</Text>
              <Text className="mt-0.5 text-[11px] font-semibold text-rose-500">
                {t('Tap to retry, or pull to refresh')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {home.isInitialLoading ? (
          <HomeSkeleton role="customer" />
        ) : (
          <>
            <CustomerHomeHero onBookPress={() => home.handleBookingPress()} />

            <CustomerHomeStatusCard
              activeBooking={home.activeBooking}
              onPress={home.handleStatusCardPress}
            />

            <CustomerHomeServices services={home.services} />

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
