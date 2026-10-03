import { useTranslation } from '@/localization';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { customerHomeStyles as styles } from './home-styles';

interface CustomerHomeHeaderProps {
  initials: string;
  greeting: string;
  firstName: string;
  attentionCount: number;
  onProfilePress: () => void;
  onBellPress: () => void;
}

export const CustomerHomeHeader = React.memo(function CustomerHomeHeader({
  initials,
  greeting,
  firstName,
  attentionCount,
  onProfilePress,
  onBellPress,
}: CustomerHomeHeaderProps) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center justify-between px-5 pt-3 pb-3">
      <View className="flex-row items-center gap-3">
        <TouchableOpacity
          accessibilityLabel={t('Open profile')}
          onPress={onProfilePress}
          activeOpacity={0.8}
          style={styles.headerAvatar}
        >
          <Text style={styles.headerAvatarText}>{initials}</Text>
        </TouchableOpacity>

        <View className="justify-center">
          <Text style={styles.headerGreetingText}>{greeting}</Text>
          <Text style={styles.headerNameText}>{firstName}</Text>
        </View>
      </View>

      <TouchableOpacity
        accessibilityLabel={t('Notifications')}
        onPress={onBellPress}
        activeOpacity={0.8}
        style={styles.headerActionButton}
      >
        <Feather name="bell" size={21} color="#334155" />
        {attentionCount > 0 ? (
          <View style={styles.notificationBadge}>
            <Text style={styles.notificationBadgeText}>
              {attentionCount > 99 ? '99+' : String(attentionCount)}
            </Text>
          </View>
        ) : null}
      </TouchableOpacity>
    </View>
  );
});
