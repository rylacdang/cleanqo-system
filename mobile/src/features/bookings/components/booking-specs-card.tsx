import React from 'react';
import { Text, View } from 'react-native';
import { Booking } from '@/types/booking';
import { formatFullDate } from '../constants/booking-detail';

interface BookingSpecsCardProps {
  booking: Booking;
}

export const BookingSpecsCard = React.memo(function BookingSpecsCard({
  booking,
}: BookingSpecsCardProps) {
  return (
    <View className="mx-5 mt-4 rounded-[26px] bg-white p-5 border border-slate-100 shadow-sm">
      <Text className="text-xs font-black uppercase tracking-[1.5px] text-slate-400">
        Booking Specifications
      </Text>

      <View className="mt-3 gap-3">
        <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5">
          <Text className="text-xs font-semibold text-slate-500">Service Mode</Text>
          <Text className="text-xs font-bold text-slate-900">{booking.service_mode_label}</Text>
        </View>

        <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5">
          <Text className="text-xs font-semibold text-slate-500">Service Type</Text>
          <Text className="text-xs font-bold text-slate-900">{booking.service_type_label}</Text>
        </View>

        <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5">
          <Text className="text-xs font-semibold text-slate-500">Weight & Loads</Text>
          <Text className="text-xs font-bold text-slate-900">
            {booking.weight_kg} kg ({booking.loads_count} load{booking.loads_count === 1 ? '' : 's'}
            )
          </Text>
        </View>

        <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5">
          <Text className="text-xs font-semibold text-slate-500">Dropped Off At</Text>
          <Text className="text-xs font-bold text-slate-900">
            {formatFullDate(booking.dropped_off_at || booking.created_at)}
          </Text>
        </View>

        <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5">
          <Text className="text-xs font-semibold text-slate-500">Estimated Pickup</Text>
          <Text className="text-xs font-bold text-primary">
            {formatFullDate(booking.estimated_pickup_at)}
          </Text>
        </View>

        <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5">
          <Text className="text-xs font-semibold text-slate-500">Payment Status</Text>
          <View
            className={`rounded-full px-2.5 py-0.5 ${
              booking.payment_status === 'paid' ? 'bg-emerald-100' : 'bg-amber-100'
            }`}
          >
            <Text
              className={`text-[10px] font-black uppercase tracking-wider ${
                booking.payment_status === 'paid' ? 'text-emerald-800' : 'text-amber-800'
              }`}
            >
              {booking.payment_status} ({booking.payment_method})
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between pt-1">
          <Text className="text-sm font-black text-slate-900">Total Amount</Text>
          <Text className="text-lg font-black text-slate-900">
            ₱{Number(booking.total_amount || 0).toFixed(2)}
          </Text>
        </View>
      </View>

      {booking.special_notes ? (
        <View className="mt-4 rounded-2xl bg-amber-50 p-3.5 border border-amber-200">
          <Text className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
            Special Instructions
          </Text>
          <Text className="mt-1 text-xs font-medium text-amber-900 leading-4">
            {booking.special_notes}
          </Text>
        </View>
      ) : null}
    </View>
  );
});
