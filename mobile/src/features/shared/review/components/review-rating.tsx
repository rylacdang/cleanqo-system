import { themeStyle, useTheme } from '@/theme';
import { Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from '@/localization';

interface Props {
  rating: number;
  onChange?: (rating: number) => void;
  disabled?: boolean;
  compact?: boolean;
  centered?: boolean;
}

const RATING_LABELS = ['Poor', 'Fair', 'Okay', 'Good', 'Excellent'] as const;

function RatingBubble({ value, rating, onChange, disabled, compact }: Props & { value: number }) {
  useTheme();
  const { t } = useTranslation();
  const scale = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const selected = value <= rating;
  const size = compact ? 18 : 30;

  const bubble = (
    <Animated.View
      style={themeStyle([
        animatedStyle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1.5,
          borderColor: selected ? '#01B5E5' : '#CBD5E1',
          backgroundColor: selected ? '#01B5E5' : '#F8FAFC',
        },
      ])}
    >
      <View
        style={themeStyle({
          position: 'absolute',
          top: size * 0.18,
          left: size * 0.18,
          width: size * 0.32,
          height: size * 0.16,
          borderRadius: size,
          transform: [{ rotate: '-40deg' }],
          backgroundColor: selected ? '#FFFFFF' : '#E2E8F0',
          opacity: 0.8,
        })}
      />
    </Animated.View>
  );

  if (!onChange) return bubble;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={t('{value1} out of 5', { value1: value })}
      accessibilityState={{ selected: value === rating, disabled }}
      disabled={disabled}
      activeOpacity={0.9}
      className="h-11 w-11 items-center justify-center"
      onPress={() => {
        onChange(value);
        if (!reduceMotion) {
          scale.set(withSequence(withTiming(1.14, { duration: 90 }), withSpring(1)));
        }
      }}
    >
      {bubble}
    </TouchableOpacity>
  );
}

export function ReviewRating({
  rating,
  onChange,
  disabled = false,
  compact = false,
  centered = false,
}: Props) {
  useTheme();
  const { t } = useTranslation();

  return (
    <View className={centered ? 'items-center' : ''}>
      <View
        className="flex-row items-center gap-1.5"
        accessibilityLabel={onChange ? undefined : t('{value1} out of 5', { value1: rating })}
      >
        {[1, 2, 3, 4, 5].map((value) => (
          <RatingBubble
            key={value}
            value={value}
            rating={rating}
            onChange={onChange}
            disabled={disabled}
            compact={compact}
          />
        ))}
        {compact && (
          <Text className="ml-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            {rating}/5
          </Text>
        )}
      </View>
      {!compact && (
        <Text
          className={`mt-2 text-xs font-semibold text-slate-500  dark:text-slate-400 ${centered ? 'text-center' : ''}`}
        >
          {rating > 0 ? `${rating}/5 · ${t(RATING_LABELS[rating - 1])}` : t('Tap a bubble to rate')}
        </Text>
      )}
    </View>
  );
}
