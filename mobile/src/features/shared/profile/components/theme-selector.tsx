import { themeColor, useTheme } from '@/theme';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BaseModal } from '@/components/ui/modal';
import { useTranslation } from '@/localization';
import { themeService } from '@/services/theme';
import { useThemeStore } from '@/store/use-theme-store';

export function ThemeSelector({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  useTheme();

  const { t } = useTranslation();
  const { preference, saving, syncError, storageError } = useThemeStore();

  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      variant="bottom-sheet"
      title={t('Choose your theme')}
    >
      <View className="px-5 pb-8 gap-3">
        {(['light', 'dark', 'system'] as const).map((option) => (
          <TouchableOpacity
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: preference === option, disabled: preference === option }}
            disabled={preference === option}
            onPress={() => {
              if (useThemeStore.getState().preference === option) return;

              void themeService.selectAccount(option);
            }}
            className="flex-row items-center justify-between rounded-2xl border border-slate-200 p-4 dark:border-slate-700"
          >
            <View className="flex-1">
              <Text className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t(option === 'light' ? 'Light' : option === 'dark' ? 'Dark' : 'System')}
              </Text>

              {option === 'system' ? (
                <Text className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {t("Follow your phone's appearance")}
                </Text>
              ) : null}
            </View>

            {preference === option ? (
              <Feather name="check-circle" size={22} color={themeColor('#01B5E5')} />
            ) : null}
          </TouchableOpacity>
        ))}

        {saving ? (
          <View className="flex-row items-center gap-2">
            <ActivityIndicator size="small" color={themeColor('#01B5E5')} />
            <Text className="text-sm text-slate-500 dark:text-slate-400">{t('Saving theme…')}</Text>
          </View>
        ) : null}

        {!saving && (syncError || storageError) ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => void themeService.selectAccount(preference)}
          >
            <Text className="text-sm text-rose-600 dark:text-rose-400">
              {t(
                storageError
                  ? 'We could not save your theme on this device. Tap to retry.'
                  : 'Your theme changed on this device. We could not save it to your account. Tap to retry.',
              )}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </BaseModal>
  );
}
