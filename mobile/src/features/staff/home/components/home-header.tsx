import { useTranslation } from '@/localization';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { staffHomeStyles as styles } from './home-styles';

interface StaffHomeHeaderProps {
  initials: string;
  greeting: string;
  firstName: string;
  attentionCount: number;
  unreadMessageCount?: number;
  onProfilePress: () => void;
  onBellPress: () => void;
  onMessagePress?: () => void;
}

export const StaffHomeHeader = React.memo(function StaffHomeHeader({
  initials,
  greeting,
  firstName,
  attentionCount,
  unreadMessageCount = 0,
  onProfilePress,
  onBellPress,
  onMessagePress,
}: StaffHomeHeaderProps) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center justify-between px-5 pt-3 pb-3">
      <View className="flex-row items-center gap-3">
        <TouchableOpacity
          accessibilityLabel={t('Open staff profile')}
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

      <View className="flex-row items-center gap-2">
        {onMessagePress ? (
          <TouchableOpacity
            accessibilityLabel={t('Messages inbox')}
            onPress={onMessagePress}
            activeOpacity={0.8}
            style={styles.headerActionButton}
          >
            <Feather name="message-square" size={20} color="#334155" />
            {unreadMessageCount > 0 ? (
              <View style={[styles.notificationBadge, { backgroundColor: '#01B5E5' }]}>
                <Text style={styles.notificationBadgeText}>
                  {unreadMessageCount > 99 ? '99+' : String(unreadMessageCount)}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          accessibilityLabel={t('Station notifications')}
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
    </View>
  );
});
