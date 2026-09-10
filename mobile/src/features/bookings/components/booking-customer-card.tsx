import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { Booking } from '@/types/booking';

interface BookingCustomerCardProps {
  booking: Booking;
  onCallCustomer: () => void;
}

export const BookingCustomerCard = React.memo(function BookingCustomerCard({
  booking,
  onCallCustomer,
}: BookingCustomerCardProps) {
  return (
    <View
      className="mx-5 mt-4 rounded-[26px] bg-white p-5 border border-slate-100"
      style={shadows.card}
    >
      <Text className="text-xs font-black uppercase tracking-[1.5px] text-slate-400">
        Customer Profile
      </Text>
      <View className="mt-3 flex-row items-center justify-between">
        <View className="flex-row items-center flex-1 pr-2">
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary/10">
            <Feather name="user" size={20} color="#01B5E5" />
          </View>
          <View className="ml-3">
            <Text className="text-base font-black text-slate-900">{booking.customer_name}</Text>
            <Text className="text-xs font-semibold text-slate-400">
              {booking.customer_phone || 'No phone number provided'}
            </Text>
          </View>
        </View>

        {booking.customer_phone ? (
          <TouchableOpacity
            onPress={onCallCustomer}
            activeOpacity={0.8}
            className="h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200"
          >
            <Feather name="phone" size={17} color="#059669" />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
});
