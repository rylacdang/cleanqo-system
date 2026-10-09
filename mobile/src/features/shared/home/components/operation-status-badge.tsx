import { themeColor, useTheme } from '@/theme';
import Feather from '@expo/vector-icons/Feather';
import { Alert, Text, TouchableOpacity } from 'react-native';
import { useTranslation } from '@/localization';
import { useOperationStore } from '@/store/use-operation-store';

export function OperationStatusBadge() {
  useTheme();
  const { t } = useTranslation();
  const status = useOperationStore((state) => state.status);

  if (status?.is_open !== false) return null;

  const handleShowDetails = () => {
    const explanation = t(
      'Booking actions and machine countdowns are paused. Existing bookings and chat remain available.',
    );
    const closedSince = status.closed_at
      ? `\n\n${t('Closed since')} ${new Date(status.closed_at).toLocaleString()}`
      : '';

    Alert.alert(t('Operation temporarily closed'), explanation + closedSince);
  };

  return (
    <TouchableOpacity
      onPress={handleShowDetails}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={t('Operation paused')}
      accessibilityHint={t('Show operation details')}
      hitSlop={8}
      className="max-w-full shrink-0 flex-row items-center gap-1 rounded-full bg-amber-50 px-2 py-1 dark:bg-amber-950"
    >
      <Feather name="pause" size={11} color={themeColor('#92400E')} />
      <Text
        numberOfLines={1}
        className="shrink text-[10px] font-semibold text-amber-800 dark:text-amber-300"
      >
        {t('Paused')}
      </Text>
    </TouchableOpacity>
  );
}
