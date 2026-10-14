import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useTranslation } from '@/localization';
import { themeColor, useTheme } from '@/theme';
import type { BubblesConfirmation } from '../utils/confirmation-intent';

interface BubblesConfirmationActionsProps {
  confirmation: BubblesConfirmation;
  disabled: boolean;
  onReply: (text: string) => void;
  onClose: () => void;
}

export function BubblesConfirmationActions({
  confirmation,
  disabled,
  onReply,
  onClose,
}: BubblesConfirmationActionsProps) {
  useTheme();
  const { t } = useTranslation();
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const timer = setTimeout(
      () => setExpired(true),
      Math.max(0, confirmation.expiresAt - Date.now()),
    );

    return () => clearTimeout(timer);
  }, [confirmation.expiresAt]);

  if (expired) return null;

  const handleReply = (approved: boolean) => {
    if (disabled || Date.now() >= confirmation.expiresAt) return;

    const reply = approved ? t('Yes, confirm') : t('No');

    onReply(reply);
  };

  return (
    <View className="mx-4 mb-2 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-md dark:border-slate-700/90 dark:bg-slate-900">
      <View className="mb-3 flex-row items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
        <Text className="min-w-0 flex-1 pr-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          {t('Confirm this change?')}
        </Text>
        <TouchableOpacity
          onPress={onClose}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={t('Dismiss sheet')}
          className="h-9 w-9 items-center justify-center"
        >
          <Feather name="x" size={16} color={themeColor('#64748B')} />
        </TouchableOpacity>
      </View>
      <View className="flex-row gap-3">
        <TouchableOpacity
          onPress={() => handleReply(true)}
          disabled={disabled}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={t('Yes, confirm')}
          accessibilityState={{ disabled }}
          className="min-h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-[#01B5E5] px-4 py-3"
          style={{ opacity: disabled ? 0.5 : 1 }}
        >
          <Feather name="check" size={16} color="#FFFFFF" />
          <Text className="text-sm font-semibold text-white">{t('Yes')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleReply(false)}
          disabled={disabled}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={t('No, cancel this action')}
          accessibilityState={{ disabled }}
          className="min-h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900"
          style={{ opacity: disabled ? 0.5 : 1 }}
        >
          <Text className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            {t('No')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
