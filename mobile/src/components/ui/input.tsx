import { themeKeyboardAppearance, themeColor, themeStyle, useTheme } from '@/theme';
import { useTranslation, localizeSystemError } from '@/localization';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';

interface InputProps extends TextInputProps {
  label: string;
  iconName?: keyof typeof Feather.glyphMap;
  isPassword?: boolean;
  error?: string;
  hint?: string;
}

export function Input({
  label,
  iconName,
  isPassword = false,
  error,
  hint,
  style,
  onBlur,
  ...props
}: InputProps) {
  useTheme();
  useTranslation();
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <View className="mb-4 w-full">
      <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </Text>

      <View
        className={`h-[48px] flex-row items-center rounded-2xl border px-4 ${
          error
            ? 'border-rose-400 bg-rose-50/60 dark:bg-rose-950/60'
            : isFocused
              ? 'border-primary bg-white dark:bg-slate-900'
              : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950'
        }`}
      >
        {iconName && (
          <View className="mr-3">
            <Feather
              name={iconName}
              size={18}
              color={themeColor(error ? '#F43F5E' : isFocused ? '#01B5E5' : '#94A3B8')}
            />
          </View>
        )}

        <TextInput
          keyboardAppearance={themeKeyboardAppearance()}
          style={themeStyle([styles.textInput, style])}
          placeholderTextColor={themeColor('#94A3B8')}
          secureTextEntry={isPassword && !showPassword}
          onFocus={() => setIsFocused(true)}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          autoCapitalize="none"
          {...props}
        />

        {isPassword && (
          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            className="p-2 -mr-1"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.7}
          >
            <Feather
              name={showPassword ? 'eye-off' : 'eye'}
              size={18}
              color={themeColor(isFocused ? '#01B5E5' : '#94A3B8')}
            />
          </TouchableOpacity>
        )}
      </View>

      {error ? (
        <Text className="mt-1.5 text-xs font-medium text-rose-500">
          {localizeSystemError(error)}
        </Text>
      ) : hint ? (
        <Text className="mt-1 text-xs text-slate-400 dark:text-slate-400">{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  textInput: {
    flex: 1,
    height: 46,
    fontSize: 14,
    color: '#0F172A',
    paddingHorizontal: 0,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
    // A custom lineHeight adds spans to entered Android text but not its hint.
    // Keep native line metrics so the first character does not shift vertically.
  },
});
