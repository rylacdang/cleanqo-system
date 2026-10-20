import { themeKeyboardAppearance, themeStyle, themeColor, useTheme } from '@/theme';
import { useRef, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/sonner';
import { shadows } from '@/constants/shadows';
import { useTranslation, localizeSystemError } from '@/localization';
import { reviewService } from '@/services/review';
import { profileService } from '@/services/profile';
import { useAuthStore } from '@/store/use-auth-store';
import type { Booking } from '@/types/booking';
import type { BookingReview } from '@/types/review';
import { ReviewRating } from './review-rating';
import { ReviewPhotos } from './review-photos';
import { useReviewPhotos } from '../hooks/use-review-photos';
import type { ApiError } from '@/types/auth';

const COMMENT_SUGGESTIONS = [
  'Laundry is clean',
  'Smells fresh',
  'Great service',
  'Ready on time',
  'Needs improvement',
] as const;

interface Props {
  booking: Booking;
  editable?: boolean;
  onSaved?: (review: BookingReview) => void;
  embedded?: boolean;
  onSavingChange?: (saving: boolean) => void;
  onDismiss?: () => void;
}

export function BookingReviewCard({
  booking,
  editable = false,
  onSaved,
  embedded = false,
  onSavingChange,
  onDismiss,
}: Props) {
  useTheme();
  const { t } = useTranslation();
  const [savedReview, setSavedReview] = useState(booking.review ?? null);
  const review = savedReview ?? booking.review;
  const [editing, setEditing] = useState(!review);
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [comment, setComment] = useState(review?.comment ?? '');
  const [saving, setSaving] = useState(false);
  const photos = useReviewPhotos(review?.images ?? []);
  const busy = saving || photos.picking;
  const submitting = useRef(false);

  if (!review && (!editable || !booking.can_review)) return null;

  const save = async () => {
    if (submitting.current || photos.picking || rating === 0) return;
    const session = useAuthStore.getState();
    submitting.current = true;
    setSaving(true);
    onSavingChange?.(true);
    try {
      const result = await reviewService.saveReview(
        booking.id,
        {
          rating,
          comment: comment.trim() || null,
          images: photos.uploads,
          remove_image_ids: photos.removedIds,
        },
        Boolean(review),
      );
      const current = useAuthStore.getState();
      if (session.token !== current.token || current.user?.id !== session.user?.id) return;
      setSavedReview(result.review);
      setRating(result.review.rating);
      setComment(result.review.comment ?? '');
      photos.reset();
      setEditing(false);
      if (result.loyalty_points != null && current.user) {
        useAuthStore.getState().setUser({
          ...current.user,
          loyalty_points: result.loyalty_points,
          loyalty_priority_eligible:
            result.loyalty_points >= (current.user.loyalty_priority_threshold ?? 15),
        });
        void profileService.getProfile().catch(() => undefined);
      }
      onSaved?.(result.review);
      toast.success(t(review ? 'Review updated' : 'Review submitted'), {
        description: t('Your review has been saved.'),
      });
    } catch (error) {
      const apiError = error as Partial<ApiError>;
      const fieldError = apiError?.errors && Object.values(apiError.errors).flat()[0];
      const message =
        error && typeof error === 'object' && 'message' in error
          ? String(error.message)
          : t('Please try again.');
      toast.error(t('Could not save review'), {
        description: localizeSystemError(fieldError || message),
      });
    } finally {
      submitting.current = false;
      setSaving(false);
      onSavingChange?.(false);
    }
  };

  return (
    <View
      className={
        embedded
          ? 'w-full min-w-0 pb-2'
          : 'mx-5 mt-4 rounded-[24px] border border-slate-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900'
      }
      style={themeStyle(embedded ? undefined : shadows.card)}
    >
      <View className="flex-row items-center justify-end gap-3">
        {!embedded && (
          <Text className="flex-1 text-base font-black text-slate-900 dark:text-slate-100">
            {t(editable ? 'Your review' : 'Customer review')}
          </Text>
        )}
        {editable && review && !editing && (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => setEditing(true)}
            className="px-2 py-2"
          >
            <Text className="text-xs font-bold text-primary">{t('Edit review')}</Text>
          </TouchableOpacity>
        )}
      </View>
      {!review && (
        <Text className="mt-1 text-xs leading-5 text-slate-400 dark:text-slate-400">
          {t('Share your laundry experience.')}
        </Text>
      )}
      <View className={embedded ? 'mb-5 mt-5' : 'mt-3'}>
        <ReviewRating
          rating={editing ? rating : (review?.rating ?? 0)}
          onChange={editable && editing ? setRating : undefined}
          disabled={busy}
          centered={embedded || !editable}
        />
      </View>
      {editable && editing ? (
        <>
          <Text
            className={`mb-2 text-xs font-semibold text-slate-500  dark:text-slate-400 ${embedded ? '' : 'mt-3'}`}
          >
            {t('Comment (optional)')}
          </Text>
          <View className="mb-3 flex-row flex-wrap gap-2">
            {COMMENT_SUGGESTIONS.map((suggestion) => {
              const label = t(suggestion);
              const selected = comment.split('\n').includes(label);
              const nextComment = comment.trimEnd() ? `${comment.trimEnd()}\n${label}` : label;
              const disabled = busy || (!selected && nextComment.length > 1000);

              return (
                <TouchableOpacity
                  key={suggestion}
                  accessibilityRole="button"
                  accessibilityState={{ selected, disabled }}
                  disabled={disabled}
                  onPress={() => {
                    setComment((current) => {
                      const lines = current.split('\n');

                      if (lines.includes(label)) {
                        return lines.filter((line) => line !== label).join('\n');
                      }

                      const next = current.trimEnd() ? `${current.trimEnd()}\n${label}` : label;

                      return next.length <= 1000 ? next : current;
                    });
                  }}
                  className={`max-w-full shrink rounded-full border px-3 py-2 ${selected ? 'border-primary bg-primary/5' : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'} ${disabled ? 'opacity-50' : ''}`}
                >
                  <Text
                    className={`text-xs font-medium ${selected ? 'text-primary' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <TextInput
            keyboardAppearance={themeKeyboardAppearance()}
            value={comment}
            onChangeText={setComment}
            editable={!busy}
            multiline
            maxLength={1000}
            textAlignVertical="top"
            placeholder={t('How was your laundry experience?')}
            placeholderTextColor={themeColor('#94A3B8')}
            accessibilityLabel={t('Comment (optional)')}
            className="min-h-[108px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-5 text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          />
          <Text className="mt-2 text-right text-[10px] text-slate-400 dark:text-slate-400">
            {comment.length}/1000
          </Text>
          <View className="mb-5 mt-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t('Photos (optional)')}
              </Text>
              <Text className="text-[11px] font-semibold text-slate-400 dark:text-slate-400">
                {photos.count}/5
              </Text>
            </View>
            <ReviewPhotos
              photos={[
                ...photos.retained.map((photo) => ({ id: photo.id, uri: photo.url })),
                ...photos.uploads.map((photo) => ({ id: photo.uri, uri: photo.uri, local: true })),
              ]}
              onRemove={photos.remove}
              disabled={busy}
            />
            <Button
              label={t('Add photos')}
              labelStyle={{ fontSize: 13 }}
              variant="outline"
              size="md"
              className="mt-3"
              loading={photos.picking}
              disabled={busy || photos.count >= 5}
              onPress={photos.pick}
            />
            <Text className="mt-2 text-[11px] leading-4 text-slate-400 dark:text-slate-400">
              {t('Up to 5 photos. JPG, PNG, or WebP, 5 MB each.')}
            </Text>
          </View>
          <View className="flex-row gap-2">
            {(review || onDismiss) && (
              <Button
                label={t(review ? 'Cancel' : 'Not now')}
                variant="outline"
                size="md"
                disabled={busy}
                className="flex-1"
                onPress={() => {
                  if (!review) {
                    onDismiss?.();
                    return;
                  }
                  setRating(review.rating);
                  setComment(review.comment ?? '');
                  photos.reset();
                  setEditing(false);
                }}
              />
            )}
            <Button
              label={t(review ? 'Save changes' : 'Submit review')}
              size="md"
              loading={saving}
              disabled={rating === 0 || photos.picking}
              className="flex-1"
              onPress={save}
            />
          </View>
        </>
      ) : (
        <>
          <Text className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            {(!editable
              ? review?.comment
                  ?.split(/\r?\n/)
                  .map((line) => line.trim())
                  .filter(Boolean)
                  .join(', ')
              : review?.comment) || t('Rating only')}
          </Text>
          <ReviewPhotos
            photos={(review?.images ?? []).map((photo) => ({ id: photo.id, uri: photo.url }))}
          />
          <View className="mt-4 flex-row items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
            <Text className="text-[11px] text-slate-400 dark:text-slate-400">
              {review?.created_at ? new Date(review.created_at).toLocaleDateString() : ''}
            </Text>
          </View>
          {onDismiss && (
            <Button
              label={t('Close')}
              variant="outline"
              size="md"
              className="mt-5"
              onPress={onDismiss}
            />
          )}
        </>
      )}
    </View>
  );
}
