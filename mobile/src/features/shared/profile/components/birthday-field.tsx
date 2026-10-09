import { themeColor, useTheme } from '@/theme';
import { getLocale } from '@/store/use-language-store';
import { useTranslation, localizeSystemError } from '@/localization';
import React, { useState } from 'react';
import { Keyboard, Platform, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';

interface BirthdayFieldProps {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  error?: string;
}

export function BirthdayField({ value, onChange, disabled, error }: BirthdayFieldProps) {
  const { resolved } = useTheme();
  const { t } = useTranslation();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const today = new Date();
  const selectedDate = value ? new Date(`${value}T12:00:00`) : today;
  const date = Number.isNaN(selectedDate.getTime()) ? today : selectedDate;

  const selectDate = (selected: Date) => {
    const year = selected.getFullYear();
    const month = String(selected.getMonth() + 1).padStart(2, '0');
    const day = String(selected.getDate()).padStart(2, '0');
    onChange(`${year}-${month}-${day}`);
    setIsPickerOpen(false);
  };

  return (
    <View className="mb-4 w-full">
      <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {t('Birthday')}
      </Text>
      <TouchableOpacity
        onPress={() => {
          Keyboard.dismiss();
          setIsPickerOpen((current) => !current);
        }}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={t('Select birthday')}
        className={`h-[54px] flex-row items-center rounded-2xl border px-4 ${
          error
            ? 'border-rose-400 bg-rose-50/60 dark:bg-rose-950/60'
            : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950'
        }`}
      >
        <Text
          className={`flex-1 text-base ${value ? 'text-slate-900 dark:text-slate-100' : 'text-slate-400 dark:text-slate-400'}`}
        >
          {value
            ? date.toLocaleDateString(getLocale(), {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })
            : t('Select your birthday')}
        </Text>
        <Feather name="calendar" size={18} color={themeColor('#94A3B8')} />
      </TouchableOpacity>
      {isPickerOpen && !disabled ? (
        <DateTimePicker
          themeVariant={resolved}
          value={date}
          mode="date"
          maximumDate={today}
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onValueChange={(_, selected) => selectDate(selected)}
          onDismiss={() => setIsPickerOpen(false)}
          accentColor="#01B5E5"
        />
      ) : null}
      {value ? (
        <TouchableOpacity
          onPress={() => {
            setIsPickerOpen(false);
            onChange('');
          }}
          disabled={disabled}
          accessibilityRole="button"
          className="self-start mt-2"
        >
          <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t('Clear birthday')}
          </Text>
        </TouchableOpacity>
      ) : null}
      {error ? (
        <Text className="mt-1.5 text-xs font-medium text-rose-500">
          {localizeSystemError(error)}
        </Text>
      ) : null}
    </View>
  );
}
