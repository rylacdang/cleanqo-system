import React from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { Booking } from '@/types/booking';
import { STATUS_CONFIG } from '@/features/shared-booking';
import { staffHomeStyles as styles } from './staff-home-styles';

interface StaffHomeReleaseSheetProps {
  visible: boolean;
  queue: Booking[];
  isMutating: boolean;
  actingId: number | null;
  onClose: () => void;
  onRelease: (booking: Booking) => void;
}

export const StaffHomeReleaseSheet = React.memo(function StaffHomeReleaseSheet({
  visible,
  queue,
  isMutating,
  actingId,
  onClose,
  onRelease,
}: StaffHomeReleaseSheetProps) {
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
              <Text className="text-base font-black text-slate-900">Ready for release</Text>
              <Text className="text-xs font-semibold text-slate-400 mt-0.5">
                {queue.length
                  ? 'Mark washed loads ready, then complete pickup handover'
                  : 'No loads waiting for release'}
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
            contentContainerStyle={{ paddingVertical: 12, gap: 8 }}
            style={{ maxHeight: 380 }}
          >
            {queue.length ? (
              queue.map((booking) => {
                const isReadyStage = booking.status === 'ready_for_pickup';
                const acting = actingId === booking.id;
                const busy = isMutating && acting;
                return (
                  <View key={booking.id} style={styles.pickerRow}>
                    <View className="flex-1 pr-2">
                      <Text className="text-xs font-black text-slate-900" numberOfLines={1}>
                        {booking.booking_code} · {booking.customer_name}
                      </Text>
                      <Text
                        className="text-[11px] font-semibold text-slate-400 mt-0.5"
                        numberOfLines={1}
                      >
                        {booking.service_type_label} • {Number(booking.weight_kg || 0).toFixed(1)}{' '}
                        KG • {booking.assigned_machine?.code ?? 'No bay'}
                      </Text>
                      <View
                        className="self-start rounded-full px-2 py-0.5 mt-1.5"
                        style={{
                          backgroundColor: STATUS_CONFIG[booking.status]?.background ?? '#F1F5F9',
                        }}
                      >
                        <Text
                          className="text-[10px] font-extrabold"
                          style={{ color: STATUS_CONFIG[booking.status]?.color ?? '#475569' }}
                        >
                          {STATUS_CONFIG[booking.status]?.label ?? booking.status_label}
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      disabled={isMutating}
                      onPress={() => onRelease(booking)}
                      activeOpacity={0.8}
                      style={[
                        styles.releaseActionBtn,
                        { backgroundColor: isReadyStage ? '#047857' : '#6D28D9' },
                      ]}
                    >
                      {busy ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <Feather
                            name={isReadyStage ? 'check' : 'package'}
                            size={13}
                            color="#FFFFFF"
                          />
                          <Text style={styles.releaseActionText}>
                            {isReadyStage ? 'Complete' : 'Mark Ready'}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                );
              })
            ) : (
              <View className="items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8">
                <Feather name="package" size={22} color="#94A3B8" />
                <Text className="mt-2 text-sm font-black text-slate-700">Nothing to release</Text>
                <Text className="mt-1 text-center text-xs font-medium text-slate-400">
                  Loads in progress will show up here once washing finishes.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
});
