import { themeColor, useTheme } from '@/theme';
import { useState } from 'react';
import { ScrollView, TouchableOpacity, Text, View, useWindowDimensions } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BaseModal } from '@/components/ui/modal';
import { useTranslation } from '@/localization';
import type { Booking } from '@/types/booking';
import { BookingReviewCard } from './booking-review-card';

interface Props {
  booking: Booking;
  onClose: () => void;
  onSaved: () => void;
}

export function BookingReviewSheet({ booking, onClose, onSaved }: Props) {
  useTheme();
  const { t } = useTranslation();
  const [saving, setSaving] = useState(false);
  const { height } = useWindowDimensions();

  return (
    <BaseModal
      visible
      variant="bottom-sheet"
      customHeader={
        <View className="mb-3 flex-row items-center gap-3">
          <View className="min-w-0 flex-1">
            <Text className="text-lg font-black text-slate-900 dark:text-slate-100">
              {t(booking.review ? 'Your review' : 'How was your laundry?')}
            </Text>
            <Text className="mt-1 text-[11px] font-semibold text-slate-400 dark:text-slate-400">
              {booking.booking_code}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t('Close sheet')}
            disabled={saving}
            onPress={onClose}
            className="h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-50 dark:bg-slate-950"
          >
            <Feather name="x" size={19} color={themeColor(saving ? '#CBD5E1' : '#64748B')} />
          </TouchableOpacity>
        </View>
      }
      closeOnBackdropPress={!saving}
      onClose={() => {
        if (!saving) onClose();
      }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={{ width: '100%', maxHeight: height * 0.6, flexShrink: 1 }}
        contentContainerStyle={{ width: '100%', paddingVertical: 4, paddingHorizontal: 2 }}
      >
        <BookingReviewCard
          booking={booking}
          editable
          embedded
          onSavingChange={setSaving}
          onSaved={onSaved}
          onDismiss={onClose}
        />
      </ScrollView>
    </BaseModal>
  );
}
