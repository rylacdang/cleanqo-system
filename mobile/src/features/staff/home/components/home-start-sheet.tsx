import { themeStyle, themeColor, useTheme } from '@/theme';
import { useOperationStore } from '@/store/use-operation-store';
import { getServiceTypeLabel } from '@/localization/labels';
import { useTranslation } from '@/localization';
import React from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BaseModal } from '@/components/ui/modal';
import { withLazyModal } from '@/components/ui/lazy-modal';
import { Booking } from '@/types/booking';
import { getMachineStartBlockReason, getNextBookingTransition } from '@/features/shared/booking';
import { staffHomeStyles as styles } from './home-styles';

export interface StaffHomeStartSheetProps {
  visible: boolean;
  queue: Booking[];
  isMutating: boolean;
  actingId: number | null;
  onClose: () => void;
  onStartBooking: (booking: Booking) => void;
  onOpenBookings: () => void;
}

const StaffHomeStartSheetContent = React.memo(function StaffHomeStartSheet({
  visible,
  queue,
  isMutating,
  actingId,
  onClose,
  onStartBooking,
  onOpenBookings,
}: StaffHomeStartSheetProps) {
  useTheme();
  const { t } = useTranslation();
  const operationOpen = useOperationStore((state) => state.status?.is_open === true);
  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      variant="bottom-sheet"
      title={t('Start machine cycle')}
      subtitle={
        queue.length
          ? t('{value1} ticket(s) waiting for washer or dryer', { value1: queue.length })
          : t('No tickets waiting to start')
      }
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingVertical: 12, gap: 8 }}
        style={{ maxHeight: 380 }}
      >
        {queue.length ? (
          queue.map((booking) => {
            const transition = getNextBookingTransition(booking);
            const machineBlockReason = getMachineStartBlockReason(booking, transition?.nextStatus);
            const isWashing = transition?.nextStatus === 'washing';
            const isDrying = transition?.nextStatus === 'drying';
            const acting = actingId === booking.id;
            const busy = isMutating && acting;

            const targetBay = isWashing
              ? (booking.assigned_washer?.code ?? t('Washer bay'))
              : (booking.assigned_dryer?.code ?? t('Dryer unassigned'));

            const buttonLabel =
              machineBlockReason ??
              (isWashing
                ? t('Start Wash')
                : booking.assigned_dryer_id
                  ? t('Start Dryer')
                  : t('Select Dryer'));

            const buttonBg = isWashing ? '#0284C7' : '#D97706';

            return (
              <View key={booking.id} style={themeStyle(styles.pickerRow)}>
                <View className="flex-1 pr-2">
                  <Text
                    className="text-xs font-black text-slate-900 dark:text-slate-100"
                    numberOfLines={1}
                  >
                    {booking.booking_code} · {booking.customer_name}
                  </Text>

                  <Text
                    className="text-[11px] font-semibold text-slate-400 mt-0.5 dark:text-slate-400"
                    numberOfLines={1}
                  >
                    {getServiceTypeLabel(booking.service_type, booking.service_type_label)} •{' '}
                    {Number(booking.weight_kg || 0).toFixed(1)} KG • {targetBay}
                  </Text>

                  <View className="mt-1.5 flex-row items-center gap-1.5">
                    <View
                      className="flex-row items-center rounded-full px-2 py-0.5"
                      style={themeStyle({
                        backgroundColor: isWashing ? '#E0F2FE' : '#FEF3C7',
                      })}
                    >
                      <Feather
                        name={isWashing ? 'droplet' : 'wind'}
                        size={10}
                        color={themeColor(isWashing ? '#0284C7' : '#D97706')}
                      />
                      <Text
                        className="ml-1 text-[10px] font-extrabold"
                        style={themeStyle({ color: isWashing ? '#0369A1' : '#B45309' })}
                      >
                        {isWashing ? t('Washer Cycle') : t('Dryer Cycle')}
                      </Text>
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  disabled={!operationOpen || isMutating || !!machineBlockReason}
                  accessibilityRole="button"
                  accessibilityState={{
                    disabled: !operationOpen || isMutating || !!machineBlockReason,
                  }}
                  onPress={() => onStartBooking(booking)}
                  activeOpacity={0.8}
                  style={themeStyle([
                    styles.releaseActionBtn,
                    { backgroundColor: buttonBg, opacity: machineBlockReason ? 0.5 : 1 },
                  ])}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color={themeColor('#FFFFFF')} />
                  ) : (
                    <>
                      <Feather
                        name={isWashing ? 'play' : isDrying ? 'wind' : 'play'}
                        size={13}
                        color={themeColor('#FFFFFF')}
                      />
                      <Text style={themeStyle(styles.releaseActionText)}>{buttonLabel}</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            );
          })
        ) : (
          <View className="items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8 dark:border-slate-700 dark:bg-slate-950">
            <Feather name="play-circle" size={26} color={themeColor('#94A3B8')} />
            <Text className="mt-2 text-sm font-black text-slate-700 dark:text-slate-200">
              {t('No tickets waiting to start')}
            </Text>
            <Text className="mt-1 text-center text-xs font-medium text-slate-400 dark:text-slate-400">
              {t('All active tickets are either already running in bays or ready for pickup.')}
            </Text>
            <TouchableOpacity
              onPress={onOpenBookings}
              activeOpacity={0.8}
              className="mt-3 rounded-xl bg-slate-900 px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-white">{t('View Bookings')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </BaseModal>
  );
});

export const StaffHomeStartSheet = withLazyModal(StaffHomeStartSheetContent);
