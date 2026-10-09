import { themeColor, useTheme } from '@/theme';
import { useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useTranslation } from '@/localization';
import type { BookingServiceMode } from '@/types/booking';

interface DropOffPickupNoteProps {
  visible: boolean;
  serviceMode: BookingServiceMode;
}

export function DropOffPickupNote({ visible, serviceMode }: DropOffPickupNoteProps) {
  useTheme();
  const { t } = useTranslation();
  const [isMorningIntake, setIsMorningIntake] = useState(() => new Date().getHours() < 12);

  useEffect(() => {
    if (!visible) return;
    const refresh = () => setIsMorningIntake(new Date().getHours() < 12);
    refresh();
    const timer = setInterval(refresh, 1000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [visible]);

  if (serviceMode !== 'drop_off') return null;

  return (
    <View className="mt-3 flex-row items-start gap-2 rounded-xl border border-indigo-100 bg-indigo-50 p-3 dark:border-indigo-800 dark:bg-indigo-950">
      <Feather name={isMorningIntake ? 'sun' : 'moon'} size={16} color={themeColor('#6366F1')} />
      <View className="flex-1">
        <Text className="text-xs font-bold text-indigo-900 dark:text-indigo-300">
          {isMorningIntake
            ? t('Same-Day Afternoon Pickup (4:30 PM)')
            : t('Next-Day Morning Pickup (8:00 AM)')}
        </Text>
      </View>
    </View>
  );
}
