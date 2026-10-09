import { themeStyle, themeColor, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { customerHomeStyles as styles } from './home-styles';

interface CustomerHomeBubblesHintProps {
  onPress: () => void;
}

export const CustomerHomeBubblesHint = React.memo(function CustomerHomeBubblesHint({
  onPress,
}: CustomerHomeBubblesHintProps) {
  useTheme();
  const { t } = useTranslation();
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.82}
      style={themeStyle([styles.bubblesHint, shadows.card])}
    >
      <View style={themeStyle(styles.bubblesIcon)}>
        <Feather name="message-circle" size={17} color={themeColor('#6D28D9')} />
      </View>
      <View className="flex-1 ml-3">
        <Text className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
          {t('Need a little help?')}
        </Text>
        <Text className="text-xs font-medium text-slate-500 mt-0.5 dark:text-slate-400">
          {t('Ask Bubbles anything about your laundry.')}
        </Text>
      </View>
      <Feather name="chevron-right" size={18} color={themeColor('#94A3B8')} />
    </TouchableOpacity>
  );
});
