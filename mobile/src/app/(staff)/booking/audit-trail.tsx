import React, { useCallback, useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { Button } from '@/components/ui/button';
import { STATUS_CONFIG } from '@/features/shared/booking';
import {
  formatFullDate,
  formatRelativeTime,
  getActionLabel,
} from '@/features/staff/booking/constants/booking-detail';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { Booking } from '@/types/booking';

export default function StaffBookingAuditTrailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bookingId = Number(id);

  const { selectedBooking, queue, isLoading, loadBooking } = useStaffBookingStore();

  useEffect(() => {
    if (bookingId && Number.isFinite(bookingId)) {
      loadBooking(bookingId).catch(() => undefined);
    }
  }, [bookingId, loadBooking]);

  const booking: Booking | null = useMemo(() => {
    if (selectedBooking && selectedBooking.id === bookingId) {
      return selectedBooking;
    }
    const fromQueue = queue.find((b) => b.id === bookingId);
    return fromQueue || selectedBooking || null;
  }, [selectedBooking, queue, bookingId]);

  const handleRefresh = useCallback(() => {
    if (bookingId) {
      loadBooking(bookingId).catch(() => undefined);
    }
  }, [bookingId, loadBooking]);

  if (isLoading && !booking) {
    return (
      <SafeAreaView className="flex-1 bg-[#F4F6F9] items-center justify-center">
        <ActivityIndicator size="large" color="#01B5E5" />
        <Text className="mt-3 text-sm font-bold text-slate-500">Loading audit trail...</Text>
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView className="flex-1 bg-[#F4F6F9] items-center justify-center px-6">
        <View className="h-16 w-16 items-center justify-center rounded-3xl bg-rose-50 border border-rose-200">
          <Feather name="alert-circle" size={32} color="#E11D48" />
        </View>
        <Text className="mt-4 text-xl font-black text-slate-900">Booking Not Found</Text>
        <Text className="mt-1 text-center text-sm font-medium text-slate-500">
          This booking ticket could not be loaded or is not accessible.
        </Text>
        <Button
          label="Go back"
          variant="outline"
          size="md"
          className="mt-6"
          onPress={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  const histories = booking.status_history ?? [];

  return (
    <SafeAreaView className="flex-1 bg-[#F4F6F9]" edges={['top']}>
      <StatusBar barStyle="dark-content" />

      {/* Top app bar */}
      <View
        className="flex-row items-center justify-between border-b border-slate-200/70 bg-white px-5 py-3.5"
        style={shadows.compact}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.7}
          className="h-10 w-10 items-center justify-center rounded-xl bg-slate-100"
        >
          <Feather name="arrow-left" size={20} color="#0F172A" />
        </TouchableOpacity>

        <View className="items-center">
          <Text className="text-[10px] font-black uppercase tracking-[1.5px] text-primary">
            Audit Trail
          </Text>
          <Text className="text-base font-black text-slate-900 tracking-tight">
            {booking.booking_code}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleRefresh}
          activeOpacity={0.7}
          className="h-10 w-10 items-center justify-center rounded-xl bg-slate-100"
        >
          <Feather name="refresh-cw" size={18} color="#0F172A" />
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={handleRefresh}
            tintColor="#01B5E5"
            colors={['#01B5E5']}
          />
        }
      >
        {/* Status history and audit trail */}
        <View
          className="mx-5 mt-5 rounded-[26px] bg-white p-5 border border-slate-100"
          style={shadows.card}
        >
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-xs font-black uppercase tracking-[1.5px] text-slate-400">
                Audit Trail
              </Text>
              <Text className="mt-0.5 text-lg font-black text-slate-900">
                Status History ({histories.length})
              </Text>
            </View>
            <View className="h-8 w-8 items-center justify-center rounded-full bg-slate-50">
              <Feather name="clock" size={16} color="#64748B" />
            </View>
          </View>

          {histories.length > 0 ? (
            <View className="mt-1">
              {histories.map((entry, idx) => {
                const statusMeta = STATUS_CONFIG[entry.new_status] ?? STATUS_CONFIG.pending;
                const previousStatus =
                  entry.action === 'status_updated' && entry.previous_status === entry.new_status
                    ? histories[idx + 1]?.new_status || entry.previous_status
                    : entry.previous_status;

                return (
                  <View key={entry.id || idx} className="flex-row">
                    {/* Left Node & Connector Line */}
                    <View className="items-center mr-3.5">
                      <View
                        className="h-7 w-7 items-center justify-center rounded-full border"
                        style={{
                          backgroundColor: statusMeta.background,
                          borderColor: statusMeta.borderColor,
                        }}
                      >
                        <Feather name={statusMeta.icon} size={13} color={statusMeta.color} />
                      </View>
                      {idx < histories.length - 1 && (
                        <View className="w-0.5 flex-1 bg-slate-200 my-1" />
                      )}
                    </View>

                    {/* Right Content */}
                    <View className="flex-1 pb-5">
                      <View className="flex-row items-center justify-between">
                        <Text className="text-sm font-black text-slate-900">
                          {getActionLabel(entry.action, entry, booking)}
                        </Text>
                        <Text className="text-[11px] font-semibold text-slate-400">
                          {formatRelativeTime(entry.created_at)}
                        </Text>
                      </View>

                      {/* Transition Pill */}
                      <View className="mt-1 flex-row items-center gap-1.5 flex-wrap">
                        {previousStatus ? (
                          <>
                            <View className="rounded-md bg-slate-100 px-2 py-0.5">
                              <Text className="text-[10px] font-bold text-slate-600">
                                {STATUS_CONFIG[previousStatus]?.label || previousStatus}
                              </Text>
                            </View>
                            <Feather name="arrow-right" size={10} color="#94A3B8" />
                          </>
                        ) : null}
                        <View
                          className="rounded-md px-2 py-0.5"
                          style={{ backgroundColor: statusMeta.background }}
                        >
                          <Text
                            className="text-[10px] font-black"
                            style={{ color: statusMeta.color }}
                          >
                            {statusMeta.label}
                          </Text>
                        </View>
                      </View>

                      {/* Actor & Timestamp */}
                      <View className="mt-1.5 flex-row items-center">
                        <Feather name="user" size={11} color="#94A3B8" />
                        <Text className="ml-1 text-[11px] font-medium text-slate-500">
                          {entry.actor?.name ? `By ${entry.actor.name}` : 'By System / Counter'}
                        </Text>
                        <Text className="mx-1 text-slate-300">•</Text>
                        <Text className="text-[11px] font-medium text-slate-400">
                          {formatFullDate(entry.created_at)}
                        </Text>
                      </View>

                      {/* Attached Notes */}
                      {entry.notes ? (
                        <View className="mt-2 rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                          <Text className="text-xs italic text-slate-600">“{entry.notes}”</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <View className="items-center rounded-2xl bg-slate-50 p-6 border border-dashed border-slate-200">
              <Feather name="calendar" size={24} color="#94A3B8" />
              <Text className="mt-2 text-xs font-bold text-slate-600">
                Created at {formatFullDate(booking.created_at)}
              </Text>
              <Text className="mt-0.5 text-center text-[11px] text-slate-400">
                Subsequent status updates and staff handovers will appear in this timeline.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
