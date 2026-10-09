import { useTheme } from '@/theme';
import { Text, View } from 'react-native';
import { useTranslation } from '@/localization';
import { useOperationStore } from '@/store/use-operation-store';

export function OperationNotice() {
  useTheme();
  const { t } = useTranslation();
  const { status, error } = useOperationStore();
  if (status?.is_open && !error) return null;
  return (
    <View
      accessibilityRole="alert"
      className="mx-5 my-2 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950"
    >
      <Text className="font-bold text-amber-900 dark:text-amber-300">
        {t(
          status?.is_open === false
            ? 'Operation temporarily closed'
            : 'Checking operation availability',
        )}
      </Text>
      <Text className="mt-1 text-xs text-amber-800 dark:text-amber-300">
        {t(
          status?.is_open === false
            ? 'Booking actions and machine countdowns are paused. Existing bookings and chat remain available.'
            : error
              ? 'Unable to refresh operation availability.'
              : 'Please wait before making booking changes.',
        )}
      </Text>
    </View>
  );
}
