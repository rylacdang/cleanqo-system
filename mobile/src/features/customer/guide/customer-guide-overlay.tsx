import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  findNodeHandle,
  ScrollView,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import Feather from '@expo/vector-icons/Feather';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation, TranslationKey } from '@/localization';
import { useTheme } from '@/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const TRANSITION = { duration: 240, easing: Easing.out(Easing.cubic) };

const STEPS: {
  title: TranslationKey;
  description: TranslationKey;
}[] = [
  {
    title: 'Home',
    description: 'See your laundry updates here.',
  },
  {
    title: 'Book now',
    description: 'Start a booking and choose your laundry service.',
  },
  {
    title: 'Book a service',
    description:
      'Wash: washing only.\nDry: drying only.\nWash & Dry: washing and drying.\nWash, Dry & Fold: all three.\nTap a card to book that service.',
  },
  {
    title: 'My Laundry',
    description: 'Track your current bookings until they are ready for pickup.',
  },
  {
    title: 'History',
    description: 'View your past laundry transactions and their details.',
  },
  {
    title: 'Profile',
    description: 'Update your account, language, and app preferences.',
  },
  {
    title: 'Bubbles',
    description: 'Tap to chat. Press and hold to ask by voice.',
  },
  {
    title: 'Notifications',
    description: 'Check for updates about your laundry.',
  },
  {
    title: 'Messages',
    description: 'Message the shop staff here. You are ready to get started!',
  },
];

interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}
interface CustomerGuideOverlayProps {
  step: number;
  count: number;
  target: React.RefObject<View | null>;
  scroll: React.RefObject<ScrollView | null>;
  showServices: boolean;
  onBack: () => void;
  onNext: () => void;
  onDismiss: () => void;
}

export function CustomerGuideOverlay({
  step,
  count,
  target,
  scroll,
  showServices,
  onBack,
  onNext,
  onDismiss,
}: CustomerGuideOverlayProps) {
  const { isDark, colors } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const dimensions = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const root = useRef<View>(null);
  const heading = useRef<Text>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [bounds, setBounds] = useState<(Bounds & { step: number }) | null>(null);
  const [cardHeight, setCardHeight] = useState(0);
  const pulse = useSharedValue(1);
  const spotlight = useSharedValue({ x: 0, y: 0, width: 0, height: 0, radius: 18 });
  const cardPosition = useSharedValue({ x: 0, y: 0 });
  const hasPosition = useRef(false);
  const hasCardPosition = useRef(false);
  const previousServices = useRef<boolean | null>(null);
  const current = STEPS[step];
  const width = viewport.width || dimensions.width;
  const height = viewport.height || dimensions.height;

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onDismiss();
      return true;
    });
    return () => subscription.remove();
  }, [onDismiss]);

  useEffect(() => {
    pulse.value = reducedMotion ? 1 : withRepeat(withTiming(0.55, { duration: 1000 }), -1, true);
    return () => cancelAnimation(pulse);
  }, [pulse, reducedMotion]);
  const backdropProps = useAnimatedProps(() => {
    const { x, y, width: w, height: h, radius } = spotlight.value;
    const r = Math.min(radius, w / 2, h / 2);
    const outer = `M0 0H${width}V${height}H0Z`;
    // An even-odd cutout avoids the full-screen offscreen mask pass.
    const cutout =
      w > 0 && h > 0
        ? `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
        : '';
    return { d: outer + cutout };
  });
  const ringStyle = useAnimatedStyle(() => {
    const { x, y, width, height, radius } = spotlight.value;
    return {
      width,
      height,
      borderRadius: radius,
      opacity: pulse.value,
      transform: [{ translateX: x }, { translateY: y }],
    };
  });
  const glowStyle = useAnimatedStyle(() => ({
    borderRadius: spotlight.value.radius + 4,
  }));
  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: cardPosition.value.x }, { translateY: cardPosition.value.y }],
  }));

  useEffect(() => {
    let cancelled = false;
    let frame = 0;
    let attempts = 0;
    const measure = () => {
      if (cancelled) return;
      if (!root.current || !target.current) {
        if (++attempts < 60) frame = requestAnimationFrame(measure);
        return;
      }
      root.current.measureInWindow((originX, originY) => {
        target.current?.measureInWindow((x, y, width, height) => {
          if (cancelled) return;
          if (width <= 0 || height <= 0) {
            if (++attempts < 60) frame = requestAnimationFrame(measure);
            return;
          }
          // Both views share the app window, including Android's system-bar offsets.
          previousServices.current = showServices;
          setBounds({ x: x - originX, y: y - originY, width, height, step });
        });
      });
    };
    // Only move the home screen when entering/leaving the services step.
    // Other targets can be measured next frame without resetting the scroll position.
    if (previousServices.current === showServices) {
      frame = requestAnimationFrame(measure);
      return () => {
        cancelled = true;
        cancelAnimationFrame(frame);
      };
    }
    scroll.current?.scrollTo({ y: 0, animated: false });
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (cancelled) return;
        const nativeScroll = scroll.current?.getNativeScrollRef();
        if (!showServices || !nativeScroll || !target.current) {
          measure();
          return;
        }
        nativeScroll.measureInWindow((_, scrollY) => {
          target.current?.measureInWindow((_, targetY) => {
            if (cancelled) return;
            scroll.current?.scrollTo({ y: Math.max(0, targetY - scrollY - 12), animated: false });
            frame = requestAnimationFrame(() => {
              frame = requestAnimationFrame(measure);
            });
          });
        });
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [step, target, scroll, showServices, viewport.width, viewport.height, dimensions.fontScale]);

  useEffect(() => {
    if (bounds?.step !== step) return;
    const node = findNodeHandle(heading.current);
    if (node) AccessibilityInfo.setAccessibilityFocus(node);
  }, [step, bounds]);

  const measured = bounds?.step === step ? bounds : null;
  // Keep the last geometry while the next target is being measured. Falling back
  // to an unanchored card here causes an extra resize and position correction.
  const hole = useMemo(
    () =>
      bounds && {
        x: Math.max(4, bounds.x - 6),
        y: Math.max(4, bounds.y - 6),
        width: Math.min(bounds.width + 12, width - Math.max(4, bounds.x - 6) - 4),
        height: bounds.height + 12,
      },
    [bounds, width],
  );
  const topLimit = insets.top + 16;
  const bottomLimit = height - insets.bottom - 16;
  const above = hole ? hole.y - topLimit : 0;
  const below = hole ? bottomLimit - (hole.y + hole.height) : 0;
  const placeAbove = above > below;
  const available = hole ? Math.max(0, (placeAbove ? above : below) - 16) : bottomLimit - topLimit;
  const maxCardHeight = Math.min(bottomLimit - topLimit, available || bottomLimit - topLimit);
  const visibleCardHeight = Math.min(cardHeight, maxCardHeight);
  const proposedTop = hole
    ? placeAbove
      ? hole.y - visibleCardHeight - 16
      : hole.y + hole.height + 16
    : topLimit;
  const cardTop = Math.max(topLimit, Math.min(proposedTop, bottomLimit - visibleCardHeight));
  const tooltipWidth = Math.min(340, width - 40);
  const targetCenter = hole ? hole.x + hole.width / 2 : width / 2;
  const cardLeft = Math.max(
    16,
    Math.min(targetCenter - tooltipWidth / 2, width - tooltipWidth - 16),
  );
  const pointerCenter = Math.max(28, Math.min(targetCenter - cardLeft, tooltipWidth - 28));
  const bubbleHeight = Math.max(32, visibleCardHeight);
  // One outline joins the pointer to the body without a border crossing its base.
  const bubblePath = [
    'M 16 0',
    !placeAbove ? `H ${pointerCenter - 12} L ${pointerCenter} -12 L ${pointerCenter + 12} 0` : '',
    `H ${tooltipWidth - 16} Q ${tooltipWidth} 0 ${tooltipWidth} 16`,
    `V ${bubbleHeight - 16} Q ${tooltipWidth} ${bubbleHeight} ${tooltipWidth - 16} ${bubbleHeight}`,
    placeAbove
      ? `H ${pointerCenter + 12} L ${pointerCenter} ${bubbleHeight + 12} L ${pointerCenter - 12} ${bubbleHeight}`
      : '',
    `H 16 Q 0 ${bubbleHeight} 0 ${bubbleHeight - 16}`,
    'V 16 Q 0 0 16 0 Z',
  ].join(' ');

  useEffect(() => {
    if (!measured || !hole) return;
    const rounded = ['Bubbles', 'Notifications', 'Messages'].includes(current.title);
    const next = { ...hole, radius: rounded ? Math.min(hole.width, hole.height) / 2 : 14 };
    const immediate = !hasPosition.current || reducedMotion;
    spotlight.set(immediate ? next : withTiming(next, TRANSITION));
    hasPosition.current = true;
  }, [hole, current.title, measured, reducedMotion, spotlight]);

  useEffect(() => {
    if (!measured || !cardHeight) return;
    const next = { x: cardLeft, y: cardTop };
    const immediate = !hasCardPosition.current || reducedMotion;
    cardPosition.set(immediate ? next : withTiming(next, TRANSITION));
    hasCardPosition.current = true;
  }, [cardLeft, cardTop, cardHeight, measured, reducedMotion, cardPosition]);

  return (
    <Animated.View
      ref={root}
      collapsable={false}
      entering={reducedMotion ? undefined : FadeIn.duration(220)}
      className="absolute inset-0 z-[100]"
      accessibilityViewIsModal
      importantForAccessibility="yes"
      onStartShouldSetResponder={() => true}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setViewport((previous) =>
          previous.width === width && previous.height === height ? previous : { width, height },
        );
      }}
    >
      <View className="absolute inset-0" pointerEvents="none">
        <Svg width={width} height={height} accessible={false}>
          <AnimatedPath
            animatedProps={backdropProps}
            fill={isDark ? 'rgba(0,0,0,0.64)' : 'rgba(2,6,23,0.56)'}
            fillRule="evenodd"
          />
        </Svg>
        {bounds && (
          <Animated.View
            style={[
              { position: 'absolute', top: 0, left: 0, borderWidth: 2, borderColor: '#38BDF8' },
              ringStyle,
            ]}
          >
            <Animated.View
              style={[
                {
                  position: 'absolute',
                  inset: -5,
                  borderWidth: 6,
                  borderColor: 'rgba(56,189,248,0.16)',
                },
                glowStyle,
              ]}
            />
          </Animated.View>
        )}
      </View>
      <Animated.View
        className="absolute left-0 top-0"
        style={[
          cardStyle,
          {
            width: tooltipWidth,
            maxHeight: maxCardHeight,
            height: cardHeight ? visibleCardHeight : undefined,
            opacity: bounds && cardHeight ? 1 : 0,
          },
        ]}
      >
        <View pointerEvents="none" className="absolute -left-px -right-px -top-[13px]">
          <Svg
            width={tooltipWidth + 2}
            height={bubbleHeight + 26}
            viewBox={`-1 -13 ${tooltipWidth + 2} ${bubbleHeight + 26}`}
            accessible={false}
          >
            <Path
              d={bubblePath}
              fill={colors.surface}
              stroke={colors.border}
              strokeWidth={1}
              strokeLinejoin="round"
            />
          </Svg>
        </View>
        <View className="flex-1 overflow-hidden rounded-2xl">
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator
            contentContainerClassName="p-3"
            onContentSizeChange={(_, height) => setCardHeight(height)}
          >
            <View>
              <View className="flex-row items-center gap-2">
                <Text
                  ref={heading}
                  accessible
                  accessibilityRole="header"
                  className="flex-1 text-[14px] font-bold text-slate-900 dark:text-slate-100"
                >
                  {t(current.title)}
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t('Skip')}
                  onPress={onDismiss}
                  hitSlop={6}
                  className="h-8 w-8 items-center justify-center"
                >
                  <Feather name="x" size={16} color={isDark ? '#94A3B8' : '#64748B'} />
                </TouchableOpacity>
              </View>
              <Text className="mt-1 text-[13px] leading-[18px] text-slate-600 dark:text-slate-300">
                {t(current.description)}
              </Text>
            </View>
            <View className="mt-3 flex-row items-center gap-1.5">
              <Text
                accessibilityLabel={t('Step {current} of {total}', {
                  current: step + 1,
                  total: count,
                })}
                className="flex-1 text-[11px] font-medium text-slate-500 dark:text-slate-400"
              >
                {step + 1}/{count}
              </Text>
              {step > 0 && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t('Back')}
                  onPress={onBack}
                  hitSlop={4}
                  className="h-9 w-8 items-center justify-center rounded-lg"
                >
                  <Feather name="chevron-left" size={18} color={isDark ? '#CBD5E1' : '#475569'} />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                accessibilityRole="button"
                disabled={!measured}
                accessibilityState={{ disabled: !measured }}
                onPress={onNext}
                hitSlop={4}
                className={`min-h-[36px] items-center justify-center rounded-lg bg-primary px-3 py-2 ${measured ? 'opacity-100' : 'opacity-50'}`}
              >
                <Text className="text-[12px] font-bold text-slate-950">
                  {step === count - 1 ? t('Finish') : t('Next')}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Animated.View>
    </Animated.View>
  );
}
