import React from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { Booking } from '@/types/booking';
import { MachineItem } from '@/types/machine';
import { staffHomeStyles as styles } from './staff-home-styles';

interface StaffHomeNotificationsSheetProps {
  visible: boolean;
  unassigned: Booking[];
  ready: Booking[];
  finishedMachines: MachineItem[];
  onClose: () => void;
  onOpenBooking: (id: number) => void;
  onOpenMachines: () => void;
}

export const StaffHomeNotificationsSheet = React.memo(function StaffHomeNotificationsSheet({
  visible,
  unassigned,
  ready,
  finishedMachines,
  onClose,
  onOpenBooking,
  onOpenMachines,
}: StaffHomeNotificationsSheetProps) {
  const total = unassigned.length + ready.length + finishedMachines.length;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.sheetOverlay}>
        <TouchableOpacity activeOpacity={1} onPress={onClose} style={{ flex: 1 }} />
        <View style={styles.sheetContainer}>
          <View className="items-center mb-3">
            <View style={styles.sheetHandle} />
          </View>
          <View className="flex-row items-center justify-between mb-1">
            <View className="flex-1 pr-2">
              <Text className="text-base font-black text-slate-900">Notifications</Text>
              <Text className="text-xs font-semibold text-slate-400 mt-0.5">
                {total
                  ? `${total} live station update${total === 1 ? '' : 's'}`
                  : 'You are all caught up'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.7}
              className="h-8 w-8 items-center justify-center rounded-full bg-slate-100"
            >
              <Feather name="x" size={16} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: 12, gap: 12 }}
            style={{ maxHeight: 380 }}
          >
            {total === 0 ? (
              <View className="items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8">
                <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
                  <Feather name="bell" size={22} color="#01B5E5" />
                </View>
                <Text className="mt-3 text-sm font-black text-slate-900">All caught up</Text>
                <Text className="mt-1 text-center text-xs font-medium text-slate-400">
                  New intake requests, pickups, and finished loads will appear here.
                </Text>
              </View>
            ) : (
              <>
                {unassigned.length ? (
                  <View className="gap-2">
                    <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Needs intake • {unassigned.length}
                    </Text>
                    {unassigned.map((booking) => (
                      <TouchableOpacity
                        key={booking.id}
                        onPress={() => onOpenBooking(booking.id)}
                        activeOpacity={0.8}
                        style={styles.pickerRow}
                      >
                        <View className="h-9 w-9 items-center justify-center rounded-xl bg-amber-100">
                          <Feather name="inbox" size={16} color="#D97706" />
                        </View>
                        <View className="flex-1 px-2.5">
                          <Text className="text-xs font-black text-slate-900" numberOfLines={1}>
                            {booking.booking_code} · {booking.customer_name}
                          </Text>
                          <Text
                            className="text-[11px] font-semibold text-slate-400 mt-0.5"
                            numberOfLines={1}
                          >
                            {booking.service_type_label} •{' '}
                            {Number(booking.weight_kg || 0).toFixed(1)} KG • waiting for claim
                          </Text>
                        </View>
                        <Feather name="chevron-right" size={16} color="#94A3B8" />
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null}

                {ready.length ? (
                  <View className="gap-2">
                    <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Ready for pickup • {ready.length}
                    </Text>
                    {ready.map((booking) => (
                      <TouchableOpacity
                        key={booking.id}
                        onPress={() => onOpenBooking(booking.id)}
                        activeOpacity={0.8}
                        style={styles.pickerRow}
                      >
                        <View className="h-9 w-9 items-center justify-center rounded-xl bg-violet-100">
                          <Feather name="package" size={16} color="#7C3AED" />
                        </View>
                        <View className="flex-1 px-2.5">
                          <Text className="text-xs font-black text-slate-900" numberOfLines={1}>
                            {booking.booking_code} · {booking.customer_name}
                          </Text>
                          <Text
                            className="text-[11px] font-semibold text-slate-400 mt-0.5"
                            numberOfLines={1}
                          >
                            {booking.service_type_label} •{' '}
                            {booking.assigned_machine?.code ?? 'Pickup shelf'} • hand over to
                            complete
                          </Text>
                        </View>
                        <Feather name="chevron-right" size={16} color="#94A3B8" />
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null}

                {finishedMachines.length ? (
                  <View className="gap-2">
                    <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Machines finished • {finishedMachines.length}
                    </Text>
                    {finishedMachines.map((machine) => (
                      <TouchableOpacity
                        key={machine.id}
                        onPress={onOpenMachines}
                        activeOpacity={0.8}
                        style={styles.pickerRow}
                      >
                        <View style={styles.pickerCodeBadge}>
                          <Text style={styles.pickerCodeText}>{machine.code}</Text>
                        </View>
                        <View className="flex-1 px-2.5">
                          <Text className="text-xs font-black text-slate-900" numberOfLines={1}>
                            {machine.name}
                          </Text>
                          <Text
                            className="text-[11px] font-semibold text-slate-400 mt-0.5"
                            numberOfLines={1}
                          >
                            Cycle done • ready to unload
                          </Text>
                        </View>
                        <Feather name="chevron-right" size={16} color="#94A3B8" />
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null}
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
});
