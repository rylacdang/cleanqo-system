import { themeStyle, themeColor, useTheme } from '@/theme';
import { useOperationStore } from '@/store/use-operation-store';
import { getServiceTypeLabel, getBookingStatusLabel } from '@/localization/labels';
import { useTranslation } from '@/localization';
import React from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BaseModal } from '@/components/ui/modal';
import { withLazyModal } from '@/components/ui/lazy-modal';
import { Booking } from '@/types/booking';
import { STATUS_CONFIG } from '@/features/shared/booking';
import { staffHomeStyles as styles } from './home-styles';

interface StaffHomeReleaseSheetProps {
  visible: boolean;
  queue: Booking[];
  isMutating: boolean;
  actingId: number | null;
  onClose: () => void;
  onRelease: (booking: Booking) => void;
}

const StaffHomeReleaseSheetContent = React.memo(function StaffHomeReleaseSheet({
  visible,
  queue,
  isMutating,
  actingId,
  onClose,
  onRelease,
}: StaffHomeReleaseSheetProps) {
  useTheme();
  const { t } = useTranslation();
  const operationOpen = useOperationStore((state) => state.status?.is_open === true);
  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      variant="bottom-sheet"
      title={t('Packaging & Release')}
      subtitle={
        queue.length
          ? t('Pack finished loads or complete customer pickup handover')
          : t('No loads waiting for packaging or pickup')
      }
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingVertical: 12, gap: 8 }}
        style={{ maxHeight: 380 }}
      >
        {queue.length ? (
          queue.map((booking) => {
            const isReadyStage = booking.status === 'ready_for_pickup';
            const acting = actingId === booking.id;
            const busy = isMutating && acting;
            const bayCode =
              booking.assigned_dryer?.code ||
              booking.assigned_washer?.code ||
              booking.assigned_machine?.code;
            const locationInfo = isReadyStage
              ? t('Pickup shelf')
              : bayCode
                ? t('From {value1}', { value1: bayCode })
                : t('Folding station');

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
                    {Number(booking.weight_kg || 0).toFixed(1)} KG • {locationInfo}
                  </Text>
                  <View
                    className="self-start rounded-full px-2 py-0.5 mt-1.5"
                    style={themeStyle({
                      backgroundColor: STATUS_CONFIG[booking.status]?.background ?? '#F1F5F9',
                    })}
                  >
                    <Text
                      className="text-[10px] font-extrabold"
                      style={themeStyle({
                        color: STATUS_CONFIG[booking.status]?.color ?? '#475569',
                      })}
                    >
                      {STATUS_CONFIG[booking.status]?.label ??
                        getBookingStatusLabel(booking.status, booking.status_label)}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  disabled={!operationOpen || isMutating}
                  onPress={() => onRelease(booking)}
                  activeOpacity={0.8}
                  style={themeStyle([
                    styles.releaseActionBtn,
                    { backgroundColor: isReadyStage ? '#047857' : '#6D28D9' },
                  ])}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color={themeColor('#FFFFFF')} />
                  ) : (
                    <>
                      <Feather
                        name={isReadyStage ? 'check' : 'package'}
                        size={13}
                        color={themeColor('#FFFFFF')}
                      />
                      <Text style={themeStyle(styles.releaseActionText)}>
                        {isReadyStage ? t('Handover') : t('Mark Ready')}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            );
          })
        ) : (
          <View className="items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8 dark:border-slate-700 dark:bg-slate-950">
            <Feather name="package" size={22} color={themeColor('#94A3B8')} />
            <Text className="mt-2 text-sm font-black text-slate-700 dark:text-slate-200">
              {t('Nothing to package or release')}
            </Text>
            <Text className="mt-1 text-center text-xs font-medium text-slate-400 dark:text-slate-400">
              {t(
                'Loads finished with machine cycles will show up here for folding or pickup handover.',
              )}
            </Text>
          </View>
        )}
      </ScrollView>
    </BaseModal>
  );
});

export const StaffHomeReleaseSheet = withLazyModal(StaffHomeReleaseSheetContent);
