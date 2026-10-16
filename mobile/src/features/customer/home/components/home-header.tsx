import { themeStyle, themeColor, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { customerHomeStyles as styles } from './home-styles';
import { OperationStatusBadge } from '@/features/shared/home/components/operation-status-badge';

interface CustomerHomeHeaderProps {
  notificationsRef?: React.Ref<View>;
  messagesRef?: React.Ref<View>;
  initials: string;
  greeting: string;
  firstName: string;
  attentionCount: number;
  unreadMessageCount: number;
  onProfilePress: () => void;
  onBellPress: () => void;
  onMessagePress: () => void;
}

export const CustomerHomeHeader = React.memo(function CustomerHomeHeader({
  notificationsRef,
  messagesRef,
  initials,
  greeting,
  firstName,
  attentionCount,
  unreadMessageCount,
  onProfilePress,
  onBellPress,
  onMessagePress,
}: CustomerHomeHeaderProps) {
  useTheme();
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center justify-between px-5 pt-3 pb-3">
      <View className="min-w-0 flex-1 flex-row items-center gap-3 pr-2">
        <TouchableOpacity
          accessibilityLabel={t('Open profile')}
          onPress={onProfilePress}
          activeOpacity={0.8}
          style={themeStyle(styles.headerAvatar)}
          className="shrink-0"
        >
          <Text style={themeStyle(styles.headerAvatarText)}>{initials}</Text>
        </TouchableOpacity>

        <View className="min-w-0 flex-1 justify-center">
          <Text style={themeStyle(styles.headerGreetingText)}>{greeting}</Text>
          <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
            <Text
              numberOfLines={1}
              className="max-w-full shrink"
              style={themeStyle(styles.headerNameText)}
            >
              {firstName}
            </Text>
            <OperationStatusBadge />
          </View>
        </View>
      </View>

      <View className="shrink-0 flex-row items-center gap-2">
        <TouchableOpacity
          accessibilityLabel={t('Notifications')}
          ref={notificationsRef}
          onPress={onBellPress}
          activeOpacity={0.8}
          style={themeStyle(styles.headerActionButton)}
        >
          <Feather name="bell" size={21} color={themeColor('#334155')} />
          {attentionCount > 0 ? (
            <View style={themeStyle(styles.notificationBadge)}>
              <Text style={themeStyle(styles.notificationBadgeText)}>
                {attentionCount > 99 ? '99+' : String(attentionCount)}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityLabel={t('Messages inbox')}
          ref={messagesRef}
          onPress={onMessagePress}
          activeOpacity={0.8}
          style={themeStyle(styles.headerActionButton)}
        >
          <Feather name="message-square" size={20} color={themeColor('#334155')} />
          {unreadMessageCount > 0 ? (
            <View style={themeStyle(styles.notificationBadge)}>
              <Text style={themeStyle(styles.notificationBadgeText)}>
                {unreadMessageCount > 99 ? '99+' : String(unreadMessageCount)}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>
    </View>
  );
});
