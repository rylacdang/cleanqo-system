import { Text, View } from 'react-native';
import { useTranslation } from '@/localization';
import { useShopStore } from '@/store/use-shop-store';

export function ShopNotice() {
  const { t } = useTranslation();
  const { status, error } = useShopStore();
  if (status?.is_open && !error) return null;
  return (
    <View
      accessibilityRole="alert"
      className="mx-5 my-2 rounded-xl border border-amber-200 bg-amber-50 p-3"
    >
      <Text className="font-bold text-amber-900">
        {t(status?.is_open === false ? 'Shop temporarily closed' : 'Checking shop availability')}
      </Text>
      <Text className="mt-1 text-xs text-amber-800">
        {t(
          status?.is_open === false
            ? 'Booking actions and machine countdowns are paused. Existing bookings and chat remain available.'
            : error
              ? 'Unable to refresh shop availability.'
              : 'Please wait before making booking changes.',
        )}
      </Text>
    </View>
  );
}
