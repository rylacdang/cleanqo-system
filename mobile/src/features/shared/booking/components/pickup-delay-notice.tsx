import { useState } from 'react';
import { Platform, Text, TouchableOpacity, View } from 'react-native';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useTranslation } from '@/localization';
import { usePickupReview } from '@/hooks/use-pickup-review';
import { Booking } from '@/types/booking';
import { Button } from '@/components/ui/button';

export function PickupDelayNotice({ booking }: { booking: Booking }) {
  const { t } = useTranslation();
  if (!booking.pickup_delayed || ['completed', 'cancelled'].includes(booking.status)) return null;
  return (
    <View className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
      <Text className="font-bold text-amber-900">{t('Pickup may be delayed')}</Text>
      <Text className="mt-1 text-xs text-amber-800">
        {t('Staff will review the pickup estimate after reopening.')}
      </Text>
    </View>
  );
}

export function PickupReview({ booking }: { booking: Booking }) {
  const { t } = useTranslation();
  const review = usePickupReview(booking);
  const [picker, setPicker] = useState<'date' | 'time' | null>(null);
  if (!booking.pickup_delayed || ['completed', 'cancelled'].includes(booking.status)) return null;
  return (
    <View className="mb-4">
      <PickupDelayNotice booking={booking} />
      {booking.intake_status === 'confirmed' && (
        <View className="gap-2">
          {review.editing && (
            <View className="gap-2 rounded-xl bg-white p-3">
              <TouchableOpacity
                disabled={!review.enabled || review.isSaving}
                onPress={() => setPicker('date')}
                accessibilityRole="button"
              >
                <Text className="text-sm font-semibold">
                  {t('Revised pickup date')}: {review.date.toLocaleDateString()}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={!review.enabled || review.isSaving}
                onPress={() => setPicker('time')}
                accessibilityRole="button"
              >
                <Text className="text-sm font-semibold">
                  {t('Revised pickup time')}:{' '}
                  {review.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </TouchableOpacity>
              {picker && review.enabled && (
                <DateTimePicker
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
