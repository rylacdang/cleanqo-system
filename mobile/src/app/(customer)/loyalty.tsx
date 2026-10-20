import { themeStyle, themeBarStyle, themeColor, useTheme } from '@/theme';
import React, { useState } from 'react';
import {
  Pressable,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useTranslation, localizeSystemError } from '@/localization';
import { useProfile } from '@/features/shared/profile/hooks/use-profile';
import { getLoyaltyMedal } from '@/features/shared/profile/utils/profile';

export default function LoyaltyCardScreen() {
  useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const profile = useProfile();
  const [isBack, setIsBack] = useState(false);
  const rotation = useSharedValue(0);
  const reduceMotion = useReducedMotion();
  const points = profile.user?.loyalty_points;
  const threshold = profile.user?.loyalty_priority_threshold ?? 15;
  const medal = getLoyaltyMedal(points);
  const cardWidth = Math.min(width - 40, 420);
  const cardHeight = Math.max(250, cardWidth * 0.7) * Math.max(1, fontScale);
  const benefitsStatus =
    points != null && points >= threshold
      ? t('Benefits unlocked')
      : t('Unlock at {value1} points', { value1: threshold });
  const benefits = [
    t('Your laundry is queued ahead of regular bookings for available washers and dryers.'),
    t('Within the loyalty queue, customers with more points are served first.'),
  ] as const;

  const frontStyle = useAnimatedStyle(() => ({
    opacity: rotation.value <= 90 ? 1 : 0,
    transform: [{ perspective: 1200 }, { rotateY: `${rotation.value}deg` }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: rotation.value > 90 ? 1 : 0,
    transform: [{ perspective: 1200 }, { rotateY: `${rotation.value + 180}deg` }],
  }));

  const flipCard = () => {
    const nextSide = !isBack;
    setIsBack(nextSide);
    rotation.value = withTiming(nextSide ? 180 : 0, {
      duration: reduceMotion ? 0 : 550,
      easing: Easing.inOut(Easing.cubic),
    });
  };

  return (
    <View style={themeStyle([styles.screen, { paddingTop: insets.top }])}>
      <StatusBar barStyle={themeBarStyle('dark-content')} />
      <View className="flex-row items-center justify-between px-5 pt-2 pb-2">
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={t('Go back')}
          className="h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
        >
          <Feather name="arrow-left" size={20} color={themeColor('#0F172A')} />
        </Pressable>
        <Text className="flex-1 px-3 text-center text-lg font-black text-slate-900 dark:text-slate-100">
          {t('Loyalty card')}
        </Text>
        <View className="h-11 w-11 shrink-0" pointerEvents="none" />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 28,
          paddingBottom: insets.bottom + 32,
        }}
        refreshControl={
          <RefreshControl
            refreshing={profile.isRefreshing}
            onRefresh={profile.refreshProfile}
            colors={['#01B5E5']}
            progressBackgroundColor={themeColor('#FFFFFF', 'background')}
            tintColor={themeColor('#01B5E5')}
          />
        }
      >
        {profile.refreshError ? (
          <Text className="mb-5 text-sm text-rose-700 dark:text-rose-400" accessibilityRole="alert">
            {localizeSystemError(profile.refreshError)}
          </Text>
        ) : null}

        <Text className="mb-6 text-center text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
          {t('Your laundry, rewarded.')}
        </Text>
        <Pressable
          onPress={flipCard}
          accessibilityRole="button"
          accessibilityLabel={
            isBack
              ? `${t('Card benefits')}. ${benefitsStatus}. ${benefits.join(' ')}`
              : `${t('Loyalty card')}. ${t(medal?.name ?? 'Member')}. ${profile.user?.name ?? ''}. ${points == null ? t('Loading profile') : t('{value1} pts', { value1: points })}`
          }
          accessibilityHint={isBack ? t('Tap to see your card') : t('Tap to see benefits')}
          style={themeStyle([styles.card, { width: cardWidth, height: cardHeight }])}
        >
          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden={isBack}
            importantForAccessibility={isBack ? 'no-hide-descendants' : 'auto'}
            style={themeStyle([styles.face, frontStyle])}
          >
            <Svg
              width="100%"
              height="100%"
              style={themeStyle(StyleSheet.absoluteFill)}
              viewBox="0 0 420 294"
              preserveAspectRatio="xMidYMid slice"
            >
              <Defs>
                <LinearGradient id="loyalty-card" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={medal?.start ?? '#C3EEF5'} />
                  <Stop offset="1" stopColor={medal?.end ?? '#83CFDF'} />
                </LinearGradient>
              </Defs>
              <Rect width="420" height="294" fill="url(#loyalty-card)" />
              <Path
                d="M200 0H420V175C356 166 366 85 291 100C226 112 206 62 200 0Z"
                fill="#FFFFFF"
                opacity={0.16}
              />
              <Path
                d="M0 251C83 185 136 290 228 220C306 160 357 231 420 184V294H0Z"
                fill={medal?.color ?? '#007D9D'}
                opacity={0.1}
              />
            </Svg>
            <View style={themeStyle(styles.faceContent)}>
              <View className="flex-row items-center justify-between gap-3">
                <Text style={themeStyle(styles.tier)}>{t(medal?.name ?? 'Member')}</Text>
                <View className="flex-row items-center gap-1.5">
                  <Image
                    source={require('../../../assets/images/cleanqo.avif')}
                    contentFit="contain"
                    style={themeStyle(styles.logo)}
                  />
                  <Text style={themeStyle(styles.wordmark)}>CleanQo</Text>
                </View>
              </View>

              <View>
                <Text style={themeStyle(styles.cardCaption)}>{t('Loyalty points')}</Text>
                <Text style={themeStyle(styles.balance)} adjustsFontSizeToFit numberOfLines={1}>
                  {points?.toLocaleString() ?? '�'}
                </Text>
              </View>

              <View>
                <Text style={themeStyle(styles.cardCaption)}>{t('Cardholder')}</Text>
                <Text style={themeStyle(styles.cardholder)} numberOfLines={1} adjustsFontSizeToFit>
                  {profile.user?.name ?? t('Customer')}
                </Text>
              </View>
            </View>
          </Animated.View>

          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden={!isBack}
            importantForAccessibility={!isBack ? 'no-hide-descendants' : 'auto'}
            style={themeStyle([styles.face, { backgroundColor: '#253747' }, backStyle])}
          >
            <Svg
              width="100%"
              height="100%"
              style={themeStyle(StyleSheet.absoluteFill)}
              viewBox="0 0 420 294"
              preserveAspectRatio="xMidYMid slice"
            >
              <Rect width="420" height="294" fill="#253747" />
              <Path
                d="M300 0H420V294H365C410 200 257 130 300 0Z"
                fill={medal?.start ?? '#C3EEF5'}
                opacity={0.06}
              />
            </Svg>
            <View style={themeStyle(styles.faceContent)}>
              <View>
                <Text style={themeStyle(styles.benefitsTitle)}>{t('Card benefits')}</Text>
                <Text style={themeStyle(styles.benefitsStatus)}>{benefitsStatus}</Text>
              </View>

              <View style={themeStyle(styles.benefitList)}>
                {benefits.map((benefit) => (
                  <Text key={benefit} style={themeStyle(styles.benefitLabel)}>
                    {benefit}
                  </Text>
                ))}
              </View>

              <Text style={themeStyle(styles.benefitsNote)}>
                {t('Machines already reserved or running keep their place.')}
              </Text>
            </View>
          </Animated.View>
        </Pressable>

        <View className="mt-4 mb-7 flex-row items-center justify-center gap-2">
          <Feather name="rotate-cw" size={14} color={themeColor('#64748B')} />
          <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {isBack ? t('Tap to see your card') : t('Tap to see benefits')}
          </Text>
        </View>

        {points == null ? (
          <Text className="mb-5 text-sm leading-5 text-slate-500 dark:text-slate-400">
            {profile.isInitialLoading
              ? t('Loading profile')
              : t('Your balance is currently unavailable. Pull down to refresh.')}
          </Text>
        ) : null}

        <View className="mt-8 w-full max-w-[420px] self-center px-3 py-2">
          <Text className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            {t('How to earn points')}
          </Text>

          <View className="mt-4 border-b border-slate-200/70 pb-4 dark:border-slate-700/70">
            <View className="flex-row items-baseline justify-between gap-4">
              <Text className="min-w-0 flex-1 text-sm font-medium leading-5 text-slate-500 dark:text-slate-400">
                {t('Per completed booking')}
              </Text>
              <Text className="shrink-0 text-sm font-semibold leading-5 text-slate-400 dark:text-slate-400">
                {t('{value1} pts', { value1: '+5' })}
              </Text>
            </View>
            <Text className="mt-2 text-xs leading-5 text-slate-400 dark:text-slate-400">
              {t('Completed and paid bookings only.')}{' '}
              {t('One reward per booking, regardless of loads.')}
            </Text>
          </View>

          <View className="border-b border-slate-200/70 py-4 dark:border-slate-700/70">
            <View className="flex-row items-baseline justify-between gap-4">
              <Text className="min-w-0 flex-1 text-sm font-medium leading-5 text-slate-500 dark:text-slate-400">
                {t('Paid add-ons')}
              </Text>
              <Text className="shrink-0 text-sm font-semibold leading-5 text-slate-400 dark:text-slate-400">
                {t('{value1} pts', { value1: '+2' })}
              </Text>
            </View>
            <Text className="mt-2 text-xs leading-5 text-slate-400 dark:text-slate-400">
              {t('One bonus per booking, even with multiple add-ons.')}
            </Text>
          </View>

          <View className="border-b border-slate-200/70 py-4 dark:border-slate-700/70">
            <View className="flex-row items-baseline justify-between gap-4">
              <Text className="min-w-0 flex-1 text-sm font-medium leading-5 text-slate-500 dark:text-slate-400">
                {t('Booking review')}
              </Text>
              <Text className="shrink-0 text-sm font-semibold leading-5 text-slate-400 dark:text-slate-400">
                {t('{value1} pts', { value1: '+3' })}
              </Text>
            </View>
            <Text className="mt-2 text-xs leading-5 text-slate-400 dark:text-slate-400">
              {t('One reward per booking, regardless of rating.')}
            </Text>
          </View>

          <Text className="mt-5 text-xs leading-5 text-slate-400 dark:text-slate-400">
            {t('Points do not expire or get spent.')}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F6F9' },
  card: {
    alignSelf: 'center',
    backgroundColor: 'transparent',
    borderRadius: 24,
  },
  face: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 24,
    overflow: 'hidden',
    backfaceVisibility: 'hidden',
  },
  faceContent: { flex: 1, justifyContent: 'space-between', padding: 22 },
  logo: { width: 28, height: 28 },
  wordmark: { color: '#253747', fontSize: 14, fontWeight: '700', letterSpacing: -0.4 },
  tier: {
    color: '#253747',
    fontFamily: Platform.select({ android: 'sans-serif-medium', ios: 'System' }),
    fontSize: 17,
    fontWeight: '500',
    letterSpacing: 2.5,
    textTransform: 'uppercase',
  },
  cardCaption: {
    color: '#52616D',
    fontSize: 9,
    fontWeight: '500',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  balance: {
    color: '#253747',
    fontFamily: Platform.select({ android: 'monospace', ios: 'Menlo' }),
    fontSize: 44,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
    letterSpacing: 1,
  },
  cardholder: {
    marginTop: 6,
    color: '#253747',
    fontFamily: Platform.select({ android: 'sans-serif-medium', ios: 'System' }),
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  benefitsTitle: {
    color: '#F3F7FA',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  benefitsStatus: {
    marginTop: 8,
    color: '#BACBD7',
    fontSize: 10,
    fontWeight: '500',
    lineHeight: 16,
    letterSpacing: 0.3,
  },
  benefitList: {
    flex: 1,
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  benefitLabel: {
    color: '#D2DEE7',
    fontSize: 11,
    lineHeight: 18,
    letterSpacing: 0.15,
  },
  benefitsNote: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#BACBD740',
    paddingTop: 10,
    color: '#BACBD7',
    fontSize: 9,
    lineHeight: 15,
  },
});
