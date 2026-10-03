import { useTranslation, localizeSystemError } from '@/localization';
import React, { useState } from 'react';
import { Text, TextInput, TextInputProps, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';

interface InputProps extends TextInputProps {
  label: string;
  iconName?: keyof typeof Feather.glyphMap;
  isPassword?: boolean;
  error?: string;
  hint?: string;
}

export function Input({ label, iconName, isPassword = false, error, hint, ...props }: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useTranslation();
  return (
    <View className="mb-4 w-full">
      <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </Text>

      <View
        className={`h-13.5 flex-row items-center rounded-2xl border px-4 ${
          error
            ? 'border-rose-400 bg-rose-50/60'
            : isFocused
              ? 'border-primary bg-white'
              : 'border-slate-200 bg-slate-50'
        }`}
      >
        {iconName && (
          <View className="mr-3">
            <Feather
              name={iconName}
              size={18}
              color={error ? '#F43F5E' : isFocused ? '#01B5E5' : '#94A3B8'}
            />
          </View>
        )}

        <TextInput
          className="h-full flex-1 text-base text-slate-900"
          placeholderTextColor="#94A3B8"
          secureTextEntry={isPassword && !showPassword}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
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
              color={isFocused ? '#01B5E5' : '#94A3B8'}
            />
          </TouchableOpacity>
        )}
      </View>

      {error ? (
        <Text className="mt-1.5 text-xs font-medium text-rose-500">
          {localizeSystemError(error)}
        </Text>
      ) : hint ? (
        <Text className="mt-1 text-xs text-slate-400">{hint}</Text>
      ) : null}
    </View>
  );
}
