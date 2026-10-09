import { themeStyle, themeColor, useTheme } from '@/theme';
import React from 'react';
import { ActivityIndicator, StyleSheet, View, useColorScheme } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { Toaster as NativeToaster, toast } from 'sonner-native';
import type { ToasterProps } from 'sonner-native';

const createDefaultIcons = () => ({
  success: (
    <View style={themeStyle([styles.badge, styles.badgeSuccess])}>
      <Feather name="check" size={13} color={themeColor('#FFFFFF')} />
    </View>
  ),
  error: (
    <View style={themeStyle([styles.badge, styles.badgeError])}>
      <Feather name="x" size={13} color={themeColor('#FFFFFF')} />
    </View>
  ),
  warning: (
    <View style={themeStyle([styles.badge, styles.badgeWarning])}>
      <Feather name="alert-triangle" size={12} color={themeColor('#FFFFFF')} />
    </View>
  ),
  info: (
    <View style={themeStyle([styles.badge, styles.badgeInfo])}>
      <Feather name="info" size={13} color={themeColor('#FFFFFF')} />
    </View>
  ),
  loading: (
    <View style={themeStyle([styles.badge, styles.badgeLoading])}>
      <ActivityIndicator size="small" color={themeColor('#01B5E5')} />
    </View>
  ),
});

export function Toaster({
  styles: customStyles,
  toastOptions: customToastOptions,
  icons: customIcons,
  richColors = false,
  duration = 3500,
  gap = 8,
  ...props
}: ToasterProps) {
  useTheme();
  const colorScheme = useColorScheme();
  const isDark = props.theme === 'dark' || (props.theme === 'system' && colorScheme === 'dark');

  const defaultStyles: NonNullable<ToasterProps['styles']> = {
    toast: {
      backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
      borderColor: isDark ? '#1E293B' : '#E2E8F0',
      borderWidth: 1,
      borderRadius: 18,
      paddingVertical: 12,
      paddingHorizontal: 16,
      marginHorizontal: 16,
      shadowColor: isDark ? '#000000' : '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.18 : 0.04,
      shadowRadius: 6,
      elevation: 2,
    },
    toastContent: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    textContainer: {
      flex: 1,
      justifyContent: 'center',
    },
    title: {
      color: isDark ? '#F8FAFC' : '#0F172A',
      fontSize: 14,
      fontWeight: '600',
      lineHeight: 18,
      letterSpacing: -0.2,
    },
    description: {
      color: isDark ? '#94A3B8' : '#64748B',
      fontSize: 12.5,
      fontWeight: '400',
      lineHeight: 16,
      marginTop: 2,
    },
  };

  const defaultToastOptions: NonNullable<ToasterProps['toastOptions']> = {
    actionButtonStyle: {
      backgroundColor: isDark ? '#F8FAFC' : '#0F172A',
      borderRadius: 8,
      paddingVertical: 5,
      paddingHorizontal: 10,
      borderWidth: 0,
    },
    actionButtonTextStyle: {
      color: isDark ? '#0F172A' : '#FFFFFF',
      fontSize: 12,
      fontWeight: '600',
    },
    cancelButtonStyle: {
      backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
      borderRadius: 8,
      paddingVertical: 5,
      paddingHorizontal: 10,
      borderWidth: 0,
    },
    cancelButtonTextStyle: {
      color: isDark ? '#94A3B8' : '#475569',
      fontSize: 12,
      fontWeight: '500',
    },
  };

  const defaultIcons = createDefaultIcons();

  return (
    <NativeToaster
      duration={duration}
      gap={gap}
      richColors={richColors}
      icons={{ ...defaultIcons, ...customIcons }}
      styles={{
        ...defaultStyles,
        ...customStyles,
        toast: { ...defaultStyles.toast, ...customStyles?.toast },
        toastContent: { ...defaultStyles.toastContent, ...customStyles?.toastContent },
        textContainer: { ...defaultStyles.textContainer, ...customStyles?.textContainer },
        title: { ...defaultStyles.title, ...customStyles?.title },
        description: { ...defaultStyles.description, ...customStyles?.description },
      }}
      toastOptions={{ ...defaultToastOptions, ...customToastOptions }}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  badge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  badgeSuccess: {
    backgroundColor: '#10B981',
  },
  badgeError: {
    backgroundColor: '#F43F5E',
  },
  badgeWarning: {
    backgroundColor: '#F59E0B',
  },
  badgeInfo: {
    backgroundColor: '#01B5E5',
  },
  badgeLoading: {
    backgroundColor: 'transparent',
  },
});

export { toast };
