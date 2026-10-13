import { themeColor, themeStyle, useTheme } from '@/theme';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/localization';
import { shadows } from '@/constants/shadows';
import { useBookingReviews } from '../hooks/use-booking-reviews';
import { ReviewRating } from './review-rating';
import { ReviewPhotos } from './review-photos';

export function BookingReviewsScreen({ role }: { role: 'customer' | 'staff' }) {
  useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reviews = useBookingReviews(role);

  return (
    <SafeAreaView
      className="flex-1 bg-[#F8FAFC] dark:bg-[#020617]"
      edges={['top', 'left', 'right']}
    >
      <View className="flex-row items-center px-5 pb-2 pt-2">
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={t('Back')}
          className="h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
        >
          <Feather name="arrow-left" size={20} color={themeColor('#0F172A')} />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-base font-black text-slate-900 dark:text-slate-100">
          {t('Feedback & Reviews')}
        </Text>
        <View className="h-11 w-11" />
      </View>
      <View className="px-5 pb-3 pt-3">
        <Text className="text-xl font-black text-slate-900 dark:text-slate-100">
          {t(role === 'customer' ? 'Your laundry reviews' : 'Customer reviews')}
        </Text>
        <Text className="mt-1 text-xs leading-5 text-slate-400 dark:text-slate-400">
          {t(
            role === 'customer'
              ? 'Rate your completed laundry from its ticket.'
              : 'See what customers think about their laundry experience.',
          )}
        </Text>
      </View>
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingBottom: 14 }}
        >
          {[undefined, 5, 4, 3, 2, 1].map((rating) => (
            <TouchableOpacity
              key={rating ?? 'all'}
              accessibilityRole="button"
              accessibilityState={{ selected: rating === reviews.rating }}
              onPress={() => reviews.setRating(rating)}
              className={`rounded-full border px-4 py-2 ${rating === reviews.rating ? 'border-primary bg-primary' : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'}`}
            >
              <Text
                className={`text-xs font-bold ${rating === reviews.rating ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`}
              >
                {rating == null ? t('All') : `${rating}/5`}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      {reviews.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={themeColor('#01B5E5')} />
        </View>
      ) : (
        <FlatList
          data={reviews.reviews}
          keyExtractor={(review) => String(review.id)}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 24,
            flexGrow: 1,
          }}
          refreshing={reviews.refreshing}
          onRefresh={reviews.refresh}
          onEndReached={reviews.loadMore}
          onEndReachedThreshold={0.3}
          ListHeaderComponent={
            reviews.reviews.length > 0 ? (
              <Text className="mb-3 text-xs font-semibold text-slate-400 dark:text-slate-400">
                {t('{value1} reviews', { value1: reviews.total })}
              </Text>
            ) : null
          }
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-16">
              <Feather name="message-square" size={32} color={themeColor('#CBD5E1')} />
              <Text className="mt-4 text-base font-bold text-slate-700 dark:text-slate-200">
                {t(reviews.failed ? 'Could not load reviews' : 'No reviews yet')}
              </Text>
              <Text className="mb-5 mt-2 text-center text-xs leading-5 text-slate-400 dark:text-slate-400">
                {t(
                  reviews.failed
                    ? 'Please try again.'
                    : 'Reviews will appear here after a customer rates their laundry.',
                )}
              </Text>
              {reviews.failed && (
                <Button label={t('Retry')} variant="outline" size="md" onPress={reviews.refresh} />
              )}
            </View>
          }
          ListFooterComponent={
            reviews.loadingMore ? (
              <ActivityIndicator className="my-4" color={themeColor('#01B5E5')} />
            ) : reviews.failed && reviews.reviews.length > 0 ? (
              <Button label={t('Retry')} variant="outline" size="md" onPress={reviews.refresh} />
            ) : null
          }
          renderItem={({ item }) => (
            <View
              className="mb-3.5 rounded-[22px] border border-slate-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              style={themeStyle(shadows.card)}
            >
              <View className="flex-row items-center justify-between gap-3">
                <Text className="flex-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                  {role === 'staff' ? item.customer_name : item.booking_code}
                </Text>
                <Text className="text-[10px] text-slate-400 dark:text-slate-400">
                  {item.created_at ? new Date(item.created_at).toLocaleDateString() : ''}
                </Text>
              </View>
              {role === 'staff' && (
                <Text className="mt-1 text-[10px] font-semibold text-slate-400 dark:text-slate-400">
                  {item.booking_code}
                </Text>
              )}
              <View className="mt-3">
                <ReviewRating rating={item.rating} compact />
              </View>
              <Text className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {(role === 'staff'
                  ? item.comment
                      ?.split(/\r?\n/)
                      .map((line) => line.trim())
                      .filter(Boolean)
                      .join(', ')
                  : item.comment) || t('Rating only')}
              </Text>
              <ReviewPhotos
                photos={(item.images ?? []).map((photo) => ({ id: photo.id, uri: photo.url }))}
              />
              {role === 'customer' && (
                <View className="mt-4 flex-row items-center justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({
                        pathname: '/(customer)/laundry/receipt/[id]',
                        params: { id: String(item.booking_id) },
                      })
                    }
                    className="flex-row items-center gap-2 py-1"
                  >
                    <Text className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      {t('View laundry')}
                    </Text>
                    <Feather name="arrow-up-right" size={15} color={themeColor('#64748B')} />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}
