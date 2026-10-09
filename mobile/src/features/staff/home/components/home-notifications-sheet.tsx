import { themeStyle, themeColor, useTheme } from '@/theme';
import { getServiceTypeLabel } from '@/localization/labels';
import { useTranslation } from '@/localization';
import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BaseModal } from '@/components/ui/modal';
import { withLazyModal } from '@/components/ui/lazy-modal';
import { Booking } from '@/types/booking';
import { MachineItem } from '@/types/machine';
import { staffHomeStyles as styles } from './home-styles';

interface StaffHomeNotificationsSheetProps {
  visible: boolean;
  unassigned: Booking[];
  ready: Booking[];
  finishedMachines: MachineItem[];
  onClose: () => void;
  onOpenBooking: (id: number) => void;
  onOpenMachines: () => void;
}

const StaffHomeNotificationsSheetContent = React.memo(function StaffHomeNotificationsSheet({
  visible,
  unassigned,
  ready,
  finishedMachines,
  onClose,
  onOpenBooking,
  onOpenMachines,
}: StaffHomeNotificationsSheetProps) {
  useTheme();
  const { t } = useTranslation();
  const total = unassigned.length + ready.length + finishedMachines.length;

  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      variant="bottom-sheet"
      title={t('Notifications')}
      subtitle={
        total
          ? t('{value1} live station update{value2}', {
              value1: total,
              value2: total === 1 ? '' : 's',
            })
          : t('You are all caught up')
      }
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingVertical: 12, gap: 12 }}
        style={{ maxHeight: 380 }}
      >
        {total === 0 ? (
          <View className="items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8 dark:border-slate-700 dark:bg-slate-950">
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
              <Feather name="bell" size={22} color={themeColor('#01B5E5')} />
            </View>
            <Text className="mt-3 text-sm font-black text-slate-900 dark:text-slate-100">
              {t('All caught up')}
            </Text>
            <Text className="mt-1 text-center text-xs font-medium text-slate-400 dark:text-slate-400">
              {t('New intake requests, pickups, and finished loads will appear here.')}
            </Text>
          </View>
        ) : (
          <>
            {unassigned.length ? (
              <View className="gap-2">
                <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-400">
                  {t('Needs intake •')}
                  {unassigned.length}
                </Text>
                {unassigned.map((booking) => (
                  <TouchableOpacity
                    key={booking.id}
                    onPress={() => onOpenBooking(booking.id)}
                    activeOpacity={0.8}
                    style={themeStyle(styles.pickerRow)}
                  >
                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900">
                      <Feather name="inbox" size={16} color={themeColor('#D97706')} />
                    </View>
                    <View className="flex-1 px-2.5">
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
                        {booking.intake_status === 'awaiting_intake'
                          ? t('Awaiting weighing')
                          : `${Number(booking.weight_kg).toFixed(1)} ${t('KG • waiting for claim')}`}
                      </Text>
                    </View>
                    <Feather name="chevron-right" size={16} color={themeColor('#94A3B8')} />
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}

            {ready.length ? (
              <View className="gap-2">
                <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-400">
                  {t('Ready for pickup •')}
                  {ready.length}
                </Text>
                {ready.map((booking) => (
                  <TouchableOpacity
                    key={booking.id}
                    onPress={() => onOpenBooking(booking.id)}
                    activeOpacity={0.8}
                    style={themeStyle(styles.pickerRow)}
                  >
                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-900">
                      <Feather name="package" size={16} color={themeColor('#7C3AED')} />
                    </View>
                    <View className="flex-1 px-2.5">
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
                        {booking.assigned_machine?.code ?? t('Pickup shelf')}{' '}
                        {t('• hand over to complete')}
                      </Text>
                    </View>
                    <Feather name="chevron-right" size={16} color={themeColor('#94A3B8')} />
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}

            {finishedMachines.length ? (
              <View className="gap-2">
                <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-400">
                  {t('Machines finished •')}
                  {finishedMachines.length}
                </Text>
                {finishedMachines.map((machine) => (
                  <TouchableOpacity
                    key={machine.id}
                    onPress={onOpenMachines}
                    activeOpacity={0.8}
                    style={themeStyle(styles.pickerRow)}
                  >
                    <View style={themeStyle(styles.pickerCodeBadge)}>
                      <Text style={themeStyle(styles.pickerCodeText)}>{machine.code}</Text>
                    </View>
                    <View className="flex-1 px-2.5">
                      <Text
                        className="text-xs font-black text-slate-900 dark:text-slate-100"
                        numberOfLines={1}
                      >
                        {machine.name}
                      </Text>
                      <Text
                        className="text-[11px] font-semibold text-slate-400 mt-0.5 dark:text-slate-400"
                        numberOfLines={1}
                      >
                        {t('Cycle done • ready to unload')}
                      </Text>
                    </View>
                    <Feather name="chevron-right" size={16} color={themeColor('#94A3B8')} />
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </BaseModal>
  );
});

export const StaffHomeNotificationsSheet = withLazyModal(StaffHomeNotificationsSheetContent);
