import { themeStyle, themeBarStyle, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React from 'react';
import { StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function MessagesLoadingScreen() {
  useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // Static placeholders keep animation and inbox subscriptions out of the first commit.
  return (
    <View
      style={themeStyle([styles.screen, { paddingTop: insets.top }])}
      accessibilityLabel={t('Messages loading')}
    >
      <StatusBar barStyle={themeBarStyle('dark-content')} />
      <View style={themeStyle(styles.header)}>
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityLabel={t('Go back')}
          style={themeStyle(styles.back)}
        >
          <Text style={themeStyle(styles.arrow)}>‹</Text>
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={themeStyle(styles.eyebrow)}>{t('INBOX')}</Text>
          <Text style={themeStyle(styles.title)}>{t('Messages')}</Text>
        </View>
        <View style={{ width: 44 }} />
      </View>
      <View style={themeStyle(styles.body)}>
        <View style={themeStyle([styles.block, styles.search])} />
        <View style={themeStyle([styles.block, styles.admin])} />
        <View style={themeStyle(styles.avatars)}>
          {Array.from({ length: 5 }, (_, index) => (
            <View key={index} style={{ width: 64, alignItems: 'center' }}>
              <View style={themeStyle([styles.block, styles.avatar])} />
              <View style={themeStyle([styles.block, { width: 44, height: 13, marginTop: 4 }])} />
            </View>
          ))}
        </View>
        {Array.from({ length: 5 }, (_, index) => (
          <View key={index} style={themeStyle(styles.row)}>
            <View style={themeStyle([styles.block, styles.avatar])} />
            <View style={themeStyle(styles.lines)}>
              <View style={themeStyle([styles.block, { width: '45%', height: 15 }])} />
              <View style={themeStyle([styles.block, { width: '80%', height: 13 }])} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8FAFC', overflow: 'hidden' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: { fontSize: 30, color: '#0F172A' },
  eyebrow: { fontSize: 10, fontWeight: '900', letterSpacing: 1.5, color: '#94A3B8' },
  title: { fontSize: 16, fontWeight: '900', color: '#0F172A' },
  body: { paddingHorizontal: 20 },
  block: { backgroundColor: '#E5E7EB', borderRadius: 8 },
  search: { height: 44, borderRadius: 24, marginVertical: 8 },
  admin: { height: 70, borderRadius: 16, marginBottom: 4 },
  avatars: {
    flexDirection: 'row',
    gap: 14,
    paddingVertical: 12,
    minHeight: 96,
    overflow: 'hidden',
  },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  lines: { flex: 1, marginLeft: 12, gap: 7 },
});
