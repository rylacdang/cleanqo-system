import { OperationNotice } from '@/features/shared/booking/components/operation-notice';
import { useTranslation } from '@/localization';
import React from 'react';
import { RefreshControl, ScrollView, StatusBar, Text, TouchableOpacity, View } from 'react-native';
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
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const home = useStaffHomeData();

  return (
    <View className="flex-1 bg-[#F4F6F9]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle="dark-content" />
      <OperationNotice />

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
            tintColor="#01B5E5"
            colors={['#01B5E5']}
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

        {home.bookingError ? (
          <View className="px-5 pt-3">
            <TouchableOpacity
              onPress={home.hasCache ? home.clearBookingError : home.onRefresh}
              accessibilityRole="button"
              className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5"
              activeOpacity={0.8}
            >
              <Text className="text-xs font-bold text-rose-700">{home.bookingError}</Text>
              <Text className="mt-0.5 text-[11px] font-semibold text-rose-500">
                {home.hasCache
                  ? t('Tap to dismiss, pull to retry')
                  : t('Tap to retry, or pull to refresh')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
        {home.machineError ? (
          <View className="px-5 pt-2">
            <TouchableOpacity
              onPress={home.hasCache ? home.clearMachineError : home.onRefresh}
              accessibilityRole="button"
              className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5"
              activeOpacity={0.8}
            >
              <Text className="text-xs font-bold text-rose-700">{home.machineError}</Text>
              <Text className="mt-0.5 text-[11px] font-semibold text-rose-500">
                {home.hasCache
                  ? t('Tap to dismiss, pull to retry')
                  : t('Tap to retry, or pull to refresh')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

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
              <Text className="text-xl font-black text-slate-900 tracking-tight">
                {t('Operations Hub')}
              </Text>
              <Text className="text-xs font-semibold text-slate-400 mt-0.5">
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
