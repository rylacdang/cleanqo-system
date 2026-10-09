import { themeColor, themeBarStyle, themeStyle, useTheme } from '@/theme';
import { t, useTranslation } from '@/localization';
import React, { useEffect, useRef } from 'react';
import { languageService } from '@/services/language';
import {
  Animated,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useWelcomeTransition } from '../hooks/use-welcome-transition';

const LANGUAGES = [
  {
    value: 'en',
    label: 'English',
    description: 'Let’s get started.',
  },
  {
    value: 'tl',
    label: 'Tagalog',
    description: 'Tara, simulan na natin.',
  },
] as const;

const WELCOME_PAGES = [
  {
    get title() {
      return t('Fresh laundry.\nMade simple.');
    },
    get description() {
      return t('Welcome to CleanQo, your neighborhood laundry shop.');
    },
  },
  {
    get title() {
      return t('A little help\nfrom Bubbles.');
    },
    get description() {
      return t('Your AI laundry companion. Ask a question or just start talking.');
    },
  },
  {
    get title() {
      return t('Your laundry.\nYour language.');
    },
    get description() {
      return t('Anong wika ang gusto mong gamitin?');
    },
  },
] as const;

function NextButton({ onPress, disabled }: { onPress: () => void; disabled: boolean }) {
  useTheme();
  const { t } = useTranslation();
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={t('Continue')}
      className="h-16 w-16 rounded-full bg-primary-700 items-center justify-center"
    >
      <Feather name="chevrons-right" size={26} color={themeColor('#FFFFFF')} />
    </TouchableOpacity>
  );
}

export function WelcomeScreen() {
  useTheme();
  const { t, language } = useTranslation();
  const router = useRouter();
  const { height, width } = useWindowDimensions();
  const transition = useWelcomeTransition(WELCOME_PAGES.length);
  const { pageIndex, isTransitioning, changePage } = transition;
  const scrollRef = useRef<ScrollView>(null);
  const page = WELCOME_PAGES[pageIndex];
  const isFirstPage = pageIndex === 0;
  const isLastPage = pageIndex === WELCOME_PAGES.length - 1;
  const illustrationHeight = Math.min(380, Math.max(220, height * 0.43));
  const mascotHeight = Math.min(540, Math.max(300, height * 0.58));

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [pageIndex]);

  const continueWelcome = () => {
    if (isTransitioning) return;
    if (isLastPage) router.push('/login');
    else changePage(pageIndex + 1);
  };

  return (
    <View className="flex-1 bg-primary">
      <StatusBar barStyle={themeBarStyle('light-content')} />
      <View className="absolute inset-0" pointerEvents="none" accessibilityElementsHidden>
        <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="welcomeBackground" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#01B5E5" />
              <Stop offset="100%" stopColor="#0284C7" />
            </LinearGradient>
          </Defs>
          <Rect width="390" height="844" fill="url(#welcomeBackground)" />
          <Path
            d="M-80 320 Q80 120 245 70"
            stroke="#BAE6FD"
            strokeWidth="115"
            strokeLinecap="round"
            opacity={0.08}
            fill="none"
          />
          <Path
            d="M-80 640 Q190 700 430 435"
            stroke="#E0F2FE"
            strokeWidth="140"
            strokeLinecap="round"
            opacity={0.1}
            fill="none"
          />
          <Circle cx="370" cy="205" r="140" fill="#38BDF8" opacity={0.12} />
        </Svg>
      </View>

      <SafeAreaView className="flex-1" edges={['top', 'bottom']}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="px-6 pt-3 flex-row items-center justify-between">
            <Text className="text-xl font-black tracking-tight text-white">CleanQo</Text>
            <TouchableOpacity
              onPress={() => router.push('/login')}
              accessibilityRole="button"
              activeOpacity={0.7}
              className="py-3 pl-4"
            >
              <Text className="text-xs font-semibold text-white/90">{t('Skip')}</Text>
            </TouchableOpacity>
          </View>

          <Animated.View
            className="flex-1"
            style={themeStyle(transition.pageStyle)}
            pointerEvents={isTransitioning ? 'none' : 'auto'}
          >
            {!isFirstPage ? (
              <Animated.View
                className="px-6 pt-6"
                style={themeStyle(transition.textStyle)}
                accessibilityLiveRegion="polite"
              >
                <Text className="text-[38px] leading-[44px] font-semibold tracking-tight text-white">
                  {page.title}
                </Text>
                <Text className="mt-3 text-sm leading-5 text-white/90">{page.description}</Text>
                {!isLastPage ? (
                  <View className="mt-5">
                    <NextButton onPress={continueWelcome} disabled={isTransitioning} />
                  </View>
                ) : null}
              </Animated.View>
            ) : null}

            {isLastPage ? (
              <Animated.View
                className="px-6 flex-1 justify-center py-8"
                style={themeStyle(transition.imageStyle)}
              >
                <View accessibilityRole="radiogroup" style={{ gap: 14 }}>
                  {LANGUAGES.map((option) => {
                    const selected = language === option.value;

                    return (
                      <TouchableOpacity
                        key={option.value}
                        onPress={() => languageService.selectWelcome(option.value)}
                        activeOpacity={0.85}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        accessibilityLabel={option.label}
                        className={`rounded-[26px] border p-6 flex-row items-center ${
                          selected
                            ? 'border-white bg-white dark:bg-slate-900'
                            : 'border-white/40 bg-white/10'
                        }`}
                      >
                        <View className="flex-1 pr-4">
                          <Text
                            className={`text-2xl font-bold ${selected ? 'text-primary-700 dark:text-primary-300' : 'text-white'}`}
                          >
                            {option.label}
                          </Text>
                          <Text
                            className={`mt-2 text-sm ${selected ? 'text-slate-500 dark:text-slate-400' : 'text-white/80'}`}
                          >
                            {option.description}
                          </Text>
                        </View>
                        <View
                          className={`h-8 w-8 rounded-full border items-center justify-center ${selected ? 'border-primary bg-primary' : 'border-white/60'}`}
                        >
                          {selected ? (
                            <Feather name="check" size={18} color={themeColor('#FFFFFF')} />
                          ) : null}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </Animated.View>
            ) : (
              <Animated.View
                className="flex-1 items-center justify-center py-6"
                style={themeStyle(transition.imageStyle)}
              >
                {isFirstPage ? (
                  <View
                    className="rounded-full bg-white items-center justify-center dark:bg-slate-900"
                    style={{ width: illustrationHeight * 0.78, height: illustrationHeight * 0.78 }}
                  >
                    <Image
                      source={require('@/assets/images/cleanqo.avif')}
                      style={{ width: '80%', height: '80%' }}
                      contentFit="contain"
                      accessibilityLabel={t('CleanQo shop logo')}
                    />
                  </View>
                ) : (
                  <Image
                    source={require('@/assets/images/mascots/bubbles-voice-companion.avif')}
                    style={{ width: width * 1.18, height: mascotHeight }}
                    contentFit="contain"
                    accessibilityLabel={t('Bubbles, your AI laundry companion')}
                  />
                )}
              </Animated.View>
            )}

            {isFirstPage ? (
              <Animated.View
                className="px-6 pb-6"
                style={themeStyle(transition.textStyle)}
                accessibilityLiveRegion="polite"
              >
                <View className="flex-row items-end justify-between">
                  <Text className="flex-1 pr-3 text-[42px] leading-[48px] tracking-tight font-semibold text-white">
                    {page.title}
                  </Text>
                  <NextButton onPress={continueWelcome} disabled={isTransitioning} />
                </View>
                <Text className="mt-3 text-sm leading-5 text-white/90">{page.description}</Text>
              </Animated.View>
            ) : null}
            {isLastPage ? (
              <Animated.View className="px-6 pb-4" style={themeStyle(transition.textStyle)}>
                <TouchableOpacity
                  onPress={continueWelcome}
                  disabled={isTransitioning}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  className="h-16 rounded-[22px] bg-primary-700 flex-row items-center justify-between px-6"
                >
                  <Text className="text-base font-bold text-white">{t('Get started')}</Text>
                  <View className="h-9 w-9 rounded-full bg-white items-center justify-center dark:bg-slate-900">
                    <Feather name="arrow-right" size={18} color={themeColor('#0369A1')} />
                  </View>
                </TouchableOpacity>
              </Animated.View>
            ) : null}
          </Animated.View>

          <View className="mx-6 flex-row items-center justify-between">
            <TouchableOpacity
              onPress={() => pageIndex > 0 && changePage(pageIndex - 1)}
              disabled={isFirstPage || isTransitioning}
              accessibilityRole="button"
              accessibilityLabel={t('Previous introduction page')}
              className="h-12 w-12 items-center justify-center"
            >
              {!isFirstPage ? (
                <Feather name="arrow-left" size={20} color={themeColor('#FFFFFF')} />
              ) : null}
            </TouchableOpacity>
            <View className="flex-row" style={{ gap: 8 }}>
              {WELCOME_PAGES.map((item, index) => (
                <TouchableOpacity
                  key={item.title}
                  onPress={() => changePage(index)}
                  disabled={isTransitioning}
                  accessibilityRole="button"
                  accessibilityLabel={t('Introduction page {value1} of {value2}', {
                    value1: index + 1,
                    value2: WELCOME_PAGES.length,
                  })}
                  accessibilityState={{ selected: pageIndex === index }}
                  className="py-4 px-1"
                >
                  <View
                    className={`h-1.5 rounded-full ${pageIndex === index ? 'w-6 bg-white' : 'w-1.5 bg-white/40'}`}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <View className="h-12 w-12" />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
