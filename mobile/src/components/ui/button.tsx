import React from 'react';
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  TouchableOpacityProps,
  View,
} from 'react-native';

interface ButtonProps extends TouchableOpacityProps {
  label: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'social';
  size?: 'md' | 'lg';
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function Button({
  label,
  variant = 'primary',
  size = 'lg',
  loading = false,
  leftIcon,
  rightIcon,
  disabled,
  className = '',
  ...props
}: ButtonProps) {
  const isPrimary = variant === 'primary';
  const isOutline = variant === 'outline';
  const isGhost = variant === 'ghost';
  const isSocial = variant === 'social';

  const containerStyles = isPrimary
    ? 'bg-primary'
    : isOutline || isSocial
      ? 'border border-slate-200 bg-white'
      : isGhost
        ? 'bg-transparent'
        : 'bg-slate-100';

  const textStyles = isPrimary
    ? 'text-white font-bold text-base'
    : isSocial || isOutline
      ? 'text-slate-800 font-semibold text-[15px]'
      : isGhost
        ? 'text-primary font-semibold text-sm'
        : 'text-slate-800 font-semibold text-sm';

  const paddingStyles = isSocial
    ? 'py-3.5 px-4 h-13'
    : size === 'lg'
      ? 'py-4 px-6 h-14'
      : 'py-2.5 px-4 h-11';

  return (
    <TouchableOpacity
      disabled={disabled || loading}
      activeOpacity={0.82}
      className={`flex-row items-center justify-center rounded-2xl ${paddingStyles} ${containerStyles} ${className}`}
      style={disabled ? { opacity: 0.5 } : undefined}
      {...props}
    >
      {loading ? (
        <ActivityIndicator size="small" color={isPrimary ? '#FFFFFF' : '#01B5E5'} />
      ) : (
        <>
          {leftIcon && <View className="mr-2.5 shrink-0">{leftIcon}</View>}
          <Text
            className={`${textStyles} text-center leading-none ${isSocial ? 'shrink' : ''}`}
            style={{ textAlignVertical: 'center', includeFontPadding: false }}
            numberOfLines={isSocial ? 1 : undefined}
            adjustsFontSizeToFit={isSocial}
            minimumFontScale={0.85}
          >
            {label}
          </Text>
          {rightIcon && <View className="ml-2.5">{rightIcon}</View>}
        </>
      )}
    </TouchableOpacity>
  );
}
