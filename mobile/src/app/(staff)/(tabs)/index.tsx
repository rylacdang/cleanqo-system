import { themeBarStyle, themeColor, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React from 'react';
import { RefreshControl, ScrollView, StatusBar, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WalkInIntakeModal } from '@/features/staff/booking';
import { MachineStatusModal } from '@/features/staff/machines';
import { HomeSkeleton } from '@/features/shared/home/components/home-skeleton';
import {
  StaffHomeBento,
  StaffHomeHeader,
  StaffHomeHero,
  StaffHomeNotificationsSheet,
  StaffHomeReleaseSheet,
  StaffHomeStartSheet,
  StaffHomeStats,
  StaffHomeTurnover,
  getInitials,
  useStaffHomeData,
} from '@/features/staff/home';

export default function StaffHomeScreen() {
  useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const home = useStaffHomeData();

  return (
    <View className="flex-1 bg-[#F4F6F9] dark:bg-[#020617]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={themeBarStyle('dark-content')} />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 115 }}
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
        <StaffHomeHeader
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
          <HomeSkeleton role="staff" />
        ) : (
          <>
            <StaffHomeHero subtitle={home.heroSubtitle} onViewBookings={home.goToBookings} />

            <StaffHomeStats
              capsules={home.bayCapsules}
              isLoading={home.isMachinesLoading && home.safeMachines.length === 0}
            />

            <View className="px-5 pt-5 pb-2">
              <Text className="text-xl font-black text-slate-900 tracking-tight dark:text-slate-100">
                {t('Operations Hub')}
              </Text>
              <Text className="text-xs font-semibold text-slate-400 mt-0.5 dark:text-slate-400">
                {t('Next ticket, bay availability and quick station actions')}
              </Text>
            </View>

            <StaffHomeBento
              nextUp={home.nextUp}
              nextUpLabel={home.nextUpLabel}
              nextUpBay={home.nextUpBay}
              nextUpWhen={home.nextUpWhen}
              customerInitials={home.nextUp ? getInitials(home.nextUp.customer_name) : 'CQ'}
              onNextUpPress={() =>
                home.nextUp ? home.goToBookingDetail(home.nextUp.id) : home.goToBookings()
              }
              totalBays={home.metrics.total}
              availableBays={home.metrics.available}
              runningBays={home.metrics.running}
              completedBays={home.metrics.completed}
              washersRunning={home.washersRunning}
              dryersRunning={home.dryersRunning}
              onAvailabilityPress={() => home.goToMachines('all')}
              onIntakePress={() => {
                home.setShowIntake(true);
              }}
              onStartPress={() => home.setShowStartPicker(true)}
              onReleasePress={() => home.setShowReleaseSheet(true)}
            />

            <StaffHomeTurnover
              items={home.turnoverList}
              isLoading={home.isBookingsLoading}
              onOpenBooking={home.goToBookingDetail}
              onViewAll={home.goToBookings}
            />
          </>
        )}
      </ScrollView>

      <WalkInIntakeModal visible={home.showIntake} onClose={home.handleIntakeClose} />

      <StaffHomeStartSheet
        visible={home.showStartPicker}
        queue={home.startQueue}
        isMutating={home.isBookingMutating}
        actingId={home.startActingId}
        onClose={() => home.setShowStartPicker(false)}
        onStartBooking={home.handleStartBooking}
        onOpenBookings={() => {
          home.setShowStartPicker(false);
          home.goToBookings();
        }}
      />

      <MachineStatusModal
        visible={home.isStatusModalOpen}
        machine={home.selectedMachine}
        error={home.machineError}
        onClose={home.closeStatusModal}
        onSubmit={home.handleMachineStatusSubmit}
        isMutating={home.isMachineMutating}
      />

      <StaffHomeReleaseSheet
        visible={home.showReleaseSheet}
        queue={home.releaseQueue}
        isMutating={home.isBookingMutating}
        actingId={home.releaseActingId}
        onClose={() => home.setShowReleaseSheet(false)}
        onRelease={home.handleReleaseBooking}
      />

      <StaffHomeNotificationsSheet
        visible={home.showNotifications}
        unassigned={home.unassignedBookings}
        ready={home.readyBookings}
        finishedMachines={home.completedMachines}
        onClose={() => home.setShowNotifications(false)}
        onOpenBooking={home.handleNotificationOpenBooking}
        onOpenMachines={home.handleNotificationOpenMachines}
      />
    </View>
  );
}
