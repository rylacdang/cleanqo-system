import { themeColor, useTheme } from '@/theme';
import { useState } from 'react';
import { Platform, Text, TouchableOpacity, View } from 'react-native';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useTranslation } from '@/localization';
import { usePickupReview } from '@/hooks/use-pickup-review';
import { Booking } from '@/types/booking';
import { Button } from '@/components/ui/button';
import Feather from '@expo/vector-icons/Feather';

export function PickupDelayNotice({
  booking,
  className = 'mb-4',
}: {
  booking: Booking;
  className?: string;
}) {
  useTheme();
  const { t } = useTranslation();
  if (!booking.pickup_delayed || ['completed', 'cancelled'].includes(booking.status)) return null;
  return (
    <View
      accessibilityRole="text"
      className={`flex-row items-start gap-3 rounded-2xl border border-amber-100 bg-amber-50/70 p-3.5  dark:border-amber-800 dark:bg-amber-950/70 ${className}`}
    >
      <View className="h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900">
        <Feather name="clock" size={16} color={themeColor('#B45309')} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-[13px] font-bold leading-[18px] text-amber-900 dark:text-amber-300">
          {t('Pickup may be delayed')}
        </Text>
        <Text className="mt-1 text-[11px] leading-4 text-slate-600 dark:text-slate-300">
          {t('Staff will review the pickup estimate after reopening.')}
        </Text>
      </View>
    </View>
  );
}

export function PickupReview({ booking }: { booking: Booking }) {
  const { resolved } = useTheme();
  const { t } = useTranslation();
  const review = usePickupReview(booking);
  const [picker, setPicker] = useState<'date' | 'time' | null>(null);
  if (!booking.pickup_delayed || ['completed', 'cancelled'].includes(booking.status)) return null;
  return (
    <View className="mx-5 mt-3 gap-3">
      <PickupDelayNotice booking={booking} className="" />
      {booking.intake_status === 'confirmed' && (
        <View className="gap-2">
          {review.editing && (
            <View className="gap-2 rounded-xl bg-white p-3 dark:bg-slate-900">
              <TouchableOpacity
                disabled={!review.enabled || review.isSaving}
                onPress={() => setPicker('date')}
                accessibilityRole="button"
              >
                <Text className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t('Revised pickup date')}: {review.date.toLocaleDateString()}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={!review.enabled || review.isSaving}
                onPress={() => setPicker('time')}
                accessibilityRole="button"
              >
                <Text className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t('Revised pickup time')}:{' '}
                  {review.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </TouchableOpacity>
              {picker && review.enabled && (
                <DateTimePicker
                  themeVariant={resolved}
                  value={review.date}
                  mode={picker}
                  minimumDate={picker === 'date' ? new Date() : undefined}
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onDismiss={() => setPicker(null)}
                  onValueChange={(_, selected) => {
                    const next = new Date(review.date);
                    if (picker === 'date')
                      next.setFullYear(
                        selected.getFullYear(),
                        selected.getMonth(),
                        selected.getDate(),
                      );
                    else next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
                    review.setDate(next);
                    setPicker(null);
                  }}
                  accentColor="#01B5E5"
                />
              )}
            </View>
          )}
          <Button
            label={t('Confirm pickup estimate')}
            size="md"
            disabled={!review.enabled}
            loading={review.isSaving}
            onPress={() => void review.save(review.editing)}
          />
          <Button
            label={t(review.editing ? 'Cancel' : 'Revise pickup estimate')}
            variant="outline"
            size="md"
            disabled={review.isSaving}
            onPress={() => review.setEditing(!review.editing)}
          />
        </View>
      )}
    </View>
  );
}
