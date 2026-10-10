import { themeColor, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BaseModal } from '@/components/ui/modal';
import { languageService } from '@/services/language';
import { useLanguageStore } from '@/store/use-language-store';

export function LanguageSelector({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  useTheme();
  const { t, language } = useTranslation();
  const saving = useLanguageStore((state) => state.saving);
  const syncError = useLanguageStore((state) => state.syncError);
  const storageError = useLanguageStore((state) => state.storageError);

  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      variant="bottom-sheet"
      title={t('Choose your language')}
    >
      <View className="px-5 pb-8 gap-3">
        {(['en', 'tl'] as const).map((option) => (
          <TouchableOpacity
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: language === option, disabled: language === option }}
            disabled={language === option}
            onPress={() => {
              if (useLanguageStore.getState().language === option) return;

              void languageService.selectAccount(option);
            }}
            className="flex-row items-center justify-between rounded-2xl border border-slate-200 p-4 dark:border-slate-700"
          >
            <Text className="text-base font-bold text-slate-900 dark:text-slate-100">
              {option === 'en' ? t('English') : t('Tagalog')}
            </Text>
            {language === option ? (
              <Feather name="check-circle" size={22} color={themeColor('#01B5E5')} />
            ) : null}
          </TouchableOpacity>
        ))}
        {saving ? (
          <View className="flex-row items-center gap-2">
            <ActivityIndicator size="small" color={themeColor('#01B5E5')} />
            <Text className="text-sm text-slate-500 dark:text-slate-400">
              {t('Saving language…')}
            </Text>
          </View>
        ) : null}
        {!saving && (syncError || storageError) ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => void languageService.selectAccount(language)}
          >
            <Text className="text-sm text-rose-600 dark:text-rose-400">
              {storageError
                ? t('We could not save your language on this device. Tap to retry.')
                : t(
                    'Your language changed on this device. We could not save it to your account. Tap to retry.',
                  )}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </BaseModal>
  );
}
