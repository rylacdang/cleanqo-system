import React, { useState } from 'react';
import {
  Pressable,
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
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTranslation, localizeSystemError } from '@/localization';
import { useProfile } from '@/features/shared/profile/hooks/use-profile';
import { getLoyaltyMedal } from '@/features/shared/profile/utils/profile';

export default function LoyaltyCardScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const profile = useProfile();
  const [isBack, setIsBack] = useState(false);
  const rotation = useSharedValue(0);
  const reduceMotion = useReducedMotion();
  const points = profile.user?.loyalty_points;
  const threshold = profile.user?.loyalty_priority_threshold ?? 10;
  const medal = getLoyaltyMedal(points);
  const cardWidth = Math.min(width - 40, 420);
  const cardHeight = Math.max(250, cardWidth * 0.7) * Math.max(1, fontScale);
  const priorityCopy =
    points != null && points >= threshold
      ? t('Priority unlocked')
      : t('Priority starts at {value1} points.', { value1: threshold });
  const benefits = [
    { icon: 'droplet', label: t('Priority for available washers') },
    { icon: 'wind', label: t('Priority for available dryers') },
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
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <View className="flex-row items-center justify-between px-5 pt-2 pb-2">
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={t('Go back')}
          className="h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white"
        >
          <Feather name="arrow-left" size={20} color="#0F172A" />
        </Pressable>
        <Text className="flex-1 px-3 text-center text-lg font-black text-slate-900">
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
            tintColor="#01B5E5"
          />
        }
      >
        {profile.refreshError ? (
          <Text className="mb-5 text-sm text-rose-700" accessibilityRole="alert">
            {localizeSystemError(profile.refreshError)}
          </Text>
        ) : null}

        <Text className="mb-6 text-center text-2xl font-black tracking-tight text-slate-900">
          {t('Your laundry, rewarded.')}
        </Text>
        <Pressable
          onPress={flipCard}
          accessibilityRole="button"
          accessibilityLabel={
            isBack
              ? `${t('Card benefits')}. ${benefits.map((benefit) => benefit.label).join('. ')}`
              : `${t('Loyalty card')}. ${t(medal?.name ?? 'Member')}. ${profile.user?.name ?? ''}. ${points == null ? t('Loading profile') : t('{value1} pts', { value1: points })}`
          }
          accessibilityHint={isBack ? t('Tap to see your card') : t('Tap to see benefits')}
          style={[styles.card, { width: cardWidth, height: cardHeight }]}
        >
          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden={isBack}
            importantForAccessibility={isBack ? 'no-hide-descendants' : 'auto'}
            style={[styles.face, frontStyle]}
          >
            <Svg
              width="100%"
              height="100%"
              style={StyleSheet.absoluteFill}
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
            </Svg>
            <Image
              source={require('../../../assets/images/cleanqo.avif')}
              contentFit="contain"
              style={styles.watermark}
            />
            <View style={styles.faceContent}>
              <View className="flex-row items-start justify-between">
                <View>
                  <Text className="text-xl font-black uppercase tracking-[1.5px] text-slate-800">
                    {t(medal?.name ?? 'Member')}
                  </Text>
                </View>
              </View>

              <View>
                <Text style={styles.cardCaption}>{t('Loyalty points')}</Text>
                <Text style={styles.balance} adjustsFontSizeToFit numberOfLines={1}>
                  {points?.toLocaleString() ?? '�'}
                </Text>
              </View>

              <View className="flex-row items-end justify-between gap-4">
                <View className="min-w-0 flex-1">
                  <Text style={styles.cardCaption}>{t('Cardholder')}</Text>
                  <Text className="mt-1 text-sm font-bold text-slate-800" numberOfLines={1}>
                    {profile.user?.name ?? t('Customer')}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <Image
                    source={require('../../../assets/images/cleanqo.avif')}
                    contentFit="contain"
                    style={styles.logo}
                  />
                  <Text className="text-sm font-black text-[#007D9D]">CleanQo</Text>
                </View>
              </View>
            </View>
          </Animated.View>

          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden={!isBack}
            importantForAccessibility={!isBack ? 'no-hide-descendants' : 'auto'}
            style={[styles.face, { backgroundColor: medal?.start ?? '#C3EEF5' }, backStyle]}
          >
            <Svg
              width="100%"
              height="100%"
              style={StyleSheet.absoluteFill}
              viewBox="0 0 420 294"
              preserveAspectRatio="xMidYMid slice"
            >
              <Defs>
                <LinearGradient id="loyalty-benefits" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={medal?.start ?? '#C3EEF5'} />
                  <Stop offset="1" stopColor={medal?.end ?? '#83CFDF'} />
                </LinearGradient>
              </Defs>
              <Rect width="420" height="294" fill="url(#loyalty-benefits)" />
            </Svg>
            <View style={styles.faceContent}>
              <View>
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-lg font-black text-slate-800">{t('Card benefits')}</Text>
                  <Feather name="award" size={22} color={medal?.color ?? '#007D9D'} />
                </View>
                <Text className="mt-2 text-xs font-semibold leading-5 text-slate-600">
                  {priorityCopy}
                </Text>
              </View>

              <View className="flex-1 justify-center gap-4 py-4">
                {benefits.map((benefit) => (
                  <View key={benefit.icon} className="flex-row items-center gap-3">
                    <Feather name={benefit.icon} size={18} color="#007D9D" />
                    <Text className="min-w-0 flex-1 text-sm font-semibold leading-5 text-slate-800">
                      {benefit.label}
                    </Text>
                  </View>
                ))}
              </View>

              <View className="flex-row items-center justify-end border-t border-slate-600/15 pt-3">
                <View className="flex-row items-center gap-1.5">
                  <Image
                    source={require('../../../assets/images/cleanqo.avif')}
                    contentFit="contain"
                    style={styles.logo}
                  />
                  <Text className="text-xs font-black text-[#007D9D]">CleanQo</Text>
                </View>
              </View>
            </View>
          </Animated.View>
        </Pressable>

        <View className="mt-4 mb-7 flex-row items-center justify-center gap-2">
          <Feather name="rotate-cw" size={14} color="#64748B" />
          <Text className="text-xs font-semibold text-slate-500">
            {isBack ? t('Tap to see your card') : t('Tap to see benefits')}
          </Text>
        </View>

        {points == null ? (
          <Text className="mb-5 text-sm leading-5 text-slate-500">
            {profile.isInitialLoading
              ? t('Loading profile')
              : t('Your balance is currently unavailable. Pull down to refresh.')}
          </Text>
        ) : null}

        <View className="mt-8 w-full max-w-[420px] self-center px-3 py-2">
          <Text className="text-sm font-semibold text-slate-500">{t('How to earn points')}</Text>

          <View className="mt-4 border-b border-slate-200/70 pb-4">
            <View className="flex-row items-baseline justify-between gap-4">
              <Text className="min-w-0 flex-1 text-sm font-medium leading-5 text-slate-500">
                {t('Per laundry load')}
              </Text>
              <Text className="shrink-0 text-sm font-semibold leading-5 text-slate-400">
                {t('{value1} pts', { value1: '+5' })}
              </Text>
            </View>
            <Text className="mt-2 text-xs leading-5 text-slate-400">
              {t('Completed and paid bookings only.')}
            </Text>
          </View>

          <View className="border-b border-slate-200/70 py-4">
            <View className="flex-row items-baseline justify-between gap-4">
              <Text className="min-w-0 flex-1 text-sm font-medium leading-5 text-slate-500">
                {t('Paid add-ons')}
              </Text>
              <Text className="shrink-0 text-sm font-semibold leading-5 text-slate-400">
                {t('{value1} pts', { value1: '+2' })}
              </Text>
            </View>
            <Text className="mt-2 text-xs leading-5 text-slate-400">
              {t('One bonus per booking, even with multiple add-ons.')}
            </Text>
          </View>

          <View className="border-b border-slate-200/70 py-4">
            <View className="flex-row items-baseline justify-between gap-4">
              <Text className="min-w-0 flex-1 text-sm font-medium leading-5 text-slate-500">
                {t('Booking review')}
              </Text>
              <Text className="shrink-0 text-sm font-semibold leading-5 text-slate-400">
                {t('{value1} pts', { value1: '+3' })}
              </Text>
            </View>
            <Text className="mt-2 text-xs leading-5 text-slate-400">
              {t('One reward per booking, regardless of rating.')}
            </Text>
          </View>

          <Text className="mt-5 text-xs leading-5 text-slate-400">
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
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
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
  watermark: {
    position: 'absolute',
    left: -50,
    top: '50%',
    width: 320,
    height: 320,
    transform: [{ translateY: -160 }],
    opacity: 0.07,
  },
  cardCaption: { color: '#52616D', fontSize: 11, fontWeight: '600', letterSpacing: 0.7 },
  balance: { color: '#253747', fontSize: 40, fontWeight: '900', letterSpacing: -1.5 },
});
