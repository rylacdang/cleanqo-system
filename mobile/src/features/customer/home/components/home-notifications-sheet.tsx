import React from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { Booking } from '@/types/booking';
import { customerHomeStyles as styles } from './home-styles';

interface CustomerHomeNotificationsSheetProps {
  visible: boolean;
  inProgress: Booking[];
  ready: Booking[];
  recentDone: Booking[];
  onClose: () => void;
  onOpenLaundry: () => void;
  onOpenHistory: () => void;
}

export const CustomerHomeNotificationsSheet = React.memo(function CustomerHomeNotificationsSheet({
  visible,
  inProgress,
  ready,
  recentDone,
  onClose,
  onOpenLaundry,
  onOpenHistory,
}: CustomerHomeNotificationsSheetProps) {
  const total = inProgress.length + ready.length + recentDone.length;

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
                  ? `${total} update${total === 1 ? '' : 's'} on your laundry`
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
                  New updates on your laundry orders will appear here.
                </Text>
              </View>
            ) : (
              <>
                {ready.length ? (
                  <View className="gap-2">
                    <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Ready for pickup • {ready.length}
                    </Text>
                    {ready.map((booking) => (
                      <TouchableOpacity
                        key={booking.id}
                        onPress={onOpenLaundry}
                        activeOpacity={0.8}
                        style={styles.pickerRow}
                      >
                        <View className="h-9 w-9 items-center justify-center rounded-xl bg-violet-100">
                          <Feather name="package" size={16} color="#7C3AED" />
                        </View>
                        <View className="flex-1 px-2.5">
                          <Text className="text-xs font-black text-slate-900" numberOfLines={1}>
                            Order #{booking.booking_code} is ready
                          </Text>
                          <Text
                            className="text-[11px] font-semibold text-slate-400 mt-0.5"
                            numberOfLines={1}
                          >
                            {booking.service_type_label} • pick it up at the counter
                          </Text>
                        </View>
                        <Feather name="chevron-right" size={16} color="#94A3B8" />
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null}

                {inProgress.length ? (
                  <View className="gap-2">
                    <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Being processed • {inProgress.length}
                    </Text>
                    {inProgress.map((booking) => (
                      <TouchableOpacity
                        key={booking.id}
                        onPress={onOpenLaundry}
                        activeOpacity={0.8}
                        style={styles.pickerRow}
                      >
                        <View className="h-9 w-9 items-center justify-center rounded-xl bg-sky-100">
                          <Feather name="refresh-cw" size={16} color="#0284C7" />
                        </View>
                        <View className="flex-1 px-2.5">
                          <Text className="text-xs font-black text-slate-900" numberOfLines={1}>
                            Order #{booking.booking_code} • {booking.status_label}
                          </Text>
                          <Text
                            className="text-[11px] font-semibold text-slate-400 mt-0.5"
                            numberOfLines={1}
                          >
                            {booking.service_type_label} • tap to track progress
                          </Text>
                        </View>
                        <Feather name="chevron-right" size={16} color="#94A3B8" />
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null}

                {recentDone.length ? (
                  <View className="gap-2">
                    <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Recently completed • {recentDone.length}
                    </Text>
                    {recentDone.map((booking) => (
                      <TouchableOpacity
                        key={booking.id}
                        onPress={onOpenHistory}
                        activeOpacity={0.8}
                        style={styles.pickerRow}
                      >
                        <View className="h-9 w-9 items-center justify-center rounded-xl bg-emerald-100">
                          <Feather name="check-circle" size={16} color="#047857" />
                        </View>
                        <View className="flex-1 px-2.5">
                          <Text className="text-xs font-black text-slate-900" numberOfLines={1}>
                            Order #{booking.booking_code} completed
                          </Text>
                          <Text
                            className="text-[11px] font-semibold text-slate-400 mt-0.5"
                            numberOfLines={1}
                          >
                            {booking.service_type_label} • view it in your history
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
