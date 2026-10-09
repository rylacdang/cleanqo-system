import { themeStyle, themeBarStyle, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React, { useCallback, useState, type ReactNode } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useScreenFocusEffect } from '@/hooks/use-screen-focus-effect';

interface DeferredScreenProps {
  title: string;
  columns?: 1 | 2;
  children: ReactNode;
  fallback?: ReactNode;
  initiallyReady?: boolean;
}

export function DeferredScreen({
  title,
  columns = 1,
  children,
  fallback,
  initiallyReady = false,
}: DeferredScreenProps) {
  useTheme();
  const { t } = useTranslation();
  const [ready, setReady] = useState(initiallyReady);
  const insets = useSafeAreaInsets();

  useScreenFocusEffect(
    useCallback(() => {
      if (ready) return;
      // Leave the frame callback before mounting the screen's interactive content.
      const task = setTimeout(() => setReady(true), 0);
      return () => clearTimeout(task);
    }, [ready]),
  );

  if (ready) return children;
  if (fallback !== undefined) return fallback;

  // Keep the navigation commit free of per-block animation hooks and card/store work.
  return (
    <View
      style={themeStyle([styles.screen, { paddingTop: insets.top }])}
      accessibilityLabel={t('{value1} loading', { value1: title })}
    >
      <StatusBar barStyle={themeBarStyle('dark-content')} />
      <Text style={themeStyle(styles.title)}>{title}</Text>
      <View style={themeStyle([styles.block, styles.search])} />
      <View style={themeStyle(styles.row)}>
        {Array.from({ length: columns === 2 ? 4 : 3 }, (_, index) => (
          <View key={index} style={themeStyle([styles.block, styles.metric])} />
        ))}
      </View>
      <View style={themeStyle([styles.block, styles.filters])} />
      <View style={themeStyle(styles.grid)}>
        {Array.from({ length: columns === 2 ? 4 : 2 }, (_, index) => (
          <View
            key={index}
            style={themeStyle([
              styles.block,
              styles.card,
              { width: columns === 2 ? '48.5%' : '100%' },
            ])}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F6F9', paddingHorizontal: 20, overflow: 'hidden' },
  title: { fontSize: 28, fontWeight: '900', color: '#0F172A', marginTop: 12, marginBottom: 12 },
  block: { backgroundColor: '#E5E7EB', borderRadius: 16 },
  search: { height: 44 },
  row: { flexDirection: 'row', gap: 8, marginTop: 20 },
  metric: { flex: 1, height: 84 },
  filters: { height: 38, marginTop: 20, marginBottom: 48 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  card: { height: 200, borderRadius: 24 },
});
