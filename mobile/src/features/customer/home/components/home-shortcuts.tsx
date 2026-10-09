import { themeColor, themeStyle, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { customerHomeStyles as styles } from './home-styles';

export interface CustomerHomeQuickLink {
  id: string;
  title: string;
  description: string;
  icon: keyof typeof Feather.glyphMap;
  backgroundColor: string;
  iconColor: string;
  onPress: () => void;
}

interface CustomerHomeShortcutsProps {
  links: CustomerHomeQuickLink[];
  onMorePress: () => void;
}

export const CustomerHomeShortcuts = React.memo(function CustomerHomeShortcuts({
  links,
  onMorePress,
}: CustomerHomeShortcutsProps) {
  useTheme();
  const { t } = useTranslation();
  return (
    <View className="px-5 pt-6">
      <View className="flex-row items-end justify-between mb-3">
        <View>
          <Text className="text-xl font-black text-slate-900 tracking-tight dark:text-slate-100">
            {t('Your shortcuts')}
          </Text>
          <Text className="text-xs font-medium text-slate-500 mt-1 dark:text-slate-400">
            {t('The things you use most')}
          </Text>
        </View>
        <TouchableOpacity
          accessibilityLabel={t('Open profile')}
          onPress={onMorePress}
          activeOpacity={0.7}
        >
          <Feather name="more-horizontal" size={21} color={themeColor('#94A3B8')} />
        </TouchableOpacity>
      </View>

      <View className="flex-row gap-3">
        {links.map((link) => (
          <TouchableOpacity
            key={link.id}
            onPress={link.onPress}
            activeOpacity={0.84}
            style={themeStyle([styles.quickLinkCard, shadows.card])}
          >
            <View
              style={themeStyle([styles.quickLinkIcon, { backgroundColor: link.backgroundColor }])}
            >
              <Feather name={link.icon} size={17} color={themeColor(link.iconColor)} />
            </View>
            <Text className="text-sm font-extrabold text-slate-900 mt-3 dark:text-slate-100">
              {link.title}
            </Text>
            <Text className="text-[11px] font-medium text-slate-500 mt-1 leading-4 dark:text-slate-400">
              {link.description}
            </Text>
            <View className="flex-row items-center mt-3">
              <Text className="text-[11px] font-extrabold text-cyan-700 dark:text-cyan-400">
                {t('Open')}
              </Text>
              <Feather
                name="arrow-up-right"
                size={12}
                color={themeColor('#0E7490')}
                style={{ marginLeft: 4 }}
              />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
});
