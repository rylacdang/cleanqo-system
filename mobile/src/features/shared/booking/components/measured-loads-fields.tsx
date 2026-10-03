import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/localization';
import type { useMeasuredLoads } from '../hooks/use-measured-loads';

export function MeasuredLoadsFields({
  measurement,
  disabled = false,
}: {
  measurement: ReturnType<typeof useMeasuredLoads>;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const {
    weight,
    setWeight,
    parsedWeight,
    validWeight,
    suggestedLoads,
    loadsCount,
    setLoadsCount,
  } = measurement;
  return (
    <View className="mb-3 rounded-2xl border border-slate-100 bg-white p-4">
      <Input
        label={t('Measured weight (kg)')}
        value={weight}
        onChangeText={setWeight}
        placeholder="0.5–100"
        keyboardType="decimal-pad"
        editable={!disabled}
      />
      <View className="mt-2 flex-row gap-2">
        {[2, 4, 6, 8].map((preset) => {
          const selected = validWeight && parsedWeight === preset;
          return (
            <TouchableOpacity
              key={preset}
              accessibilityRole="button"
              accessibilityLabel={`${preset} kg`}
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => setWeight(String(preset))}
              className={`h-10 flex-1 items-center justify-center rounded-xl border ${
                selected ? 'border-sky-200 bg-sky-50' : 'border-slate-100 bg-slate-50'
              }`}
              style={{ opacity: disabled ? 0.5 : 1 }}
            >
              <Text className={`text-xs font-bold ${selected ? 'text-sky-600' : 'text-slate-600'}`}>
                {preset} kg
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {weight.length > 0 && !validWeight && (
        <Text className="mt-1 text-xs text-rose-600">
          {t('Weight must be between 0.5 and 100 kg.')}
        </Text>
      )}
      <View className="mt-4 flex-row items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
          className="flex-1 text-xs font-bold text-slate-700"
        >
          {t('Confirmed loads')}
        </Text>
        <View className="shrink-0 flex-row items-center rounded-xl bg-slate-50">
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t('Decrease quantity')}
            disabled={disabled || loadsCount <= suggestedLoads}
            onPress={() => setLoadsCount(loadsCount - 1)}
            className="h-11 w-11 items-center justify-center rounded-xl"
            style={{ opacity: disabled || loadsCount <= suggestedLoads ? 0.35 : 1 }}
          >
            <Text className="text-xl text-slate-700">−</Text>
          </TouchableOpacity>
          <Text
            accessibilityLiveRegion="polite"
            className="min-w-[24px] text-center text-base font-bold text-slate-900"
          >
            {loadsCount}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t('Increase quantity')}
            disabled={disabled || loadsCount >= 20}
            onPress={() => setLoadsCount(loadsCount + 1)}
            className="h-11 w-11 items-center justify-center rounded-xl bg-sky-50"
            style={{ opacity: disabled || loadsCount >= 20 ? 0.35 : 1 }}
          >
            <Text className="text-xl text-sky-600">+</Text>
          </TouchableOpacity>
        </View>
      </View>
      <Text className="mt-2 text-xs text-slate-500">
        {t('Suggested minimum: {value1} loads', { value1: suggestedLoads })}
      </Text>
      <Text className="mt-1 text-xs text-slate-500">{t('Extra loads for separated clothes')}</Text>
    </View>
  );
}
